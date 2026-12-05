const bcrypt = require('bcrypt')
const validator = require('validator')
const { and, eq, ne, or } = require('drizzle-orm')
const { db, mapDbError, users } = require('../../db')
const {
    idError,
    parseUuid,
    shape,
    validationError,
    required,
} = require('../records')

const ROLES = ['admin', 'employee']

function exec(tx) {
    return tx ?? db
}

function validateUser(data, { creating }) {
    const errors = {}
    if (creating || data.email !== undefined) {
        if (!data.email) required(errors, 'email', data.email)
        else if (!validator.isEmail(String(data.email))) {
            errors.email = {
                message: `Validator failed for path \`email\` with value \`${data.email}\``,
            }
        }
    }
    if (creating || data.role !== undefined) {
        if (!data.role) required(errors, 'role', data.role)
        else if (!ROLES.includes(data.role)) {
            errors.role = {
                message: `\`${data.role}\` is not a valid enum value for path \`role\`.`,
            }
        }
    }
    if (creating) {
        required(errors, 'username', data.username)
        required(errors, 'password', data.password)
    }
    if (creating || data.firstName !== undefined) {
        required(errors, 'firstName', data.firstName)
    }
    if (creating || data.lastName !== undefined) {
        required(errors, 'lastName', data.lastName)
    }
    return validationError(errors)
}

module.exports.createUser = async ({ password, ...rawUser }, tx) => {
    const invalid = validateUser({ ...rawUser, password }, { creating: true })
    if (invalid) return invalid

    try {
        const encryptedPassword = await bcrypt.hash(password || '', 10)
        const [created] = await exec(tx)
            .insert(users)
            .values({
                email: rawUser.email,
                username: rawUser.username,
                firstName: rawUser.firstName,
                lastName: rawUser.lastName,
                password: encryptedPassword,
                role: rawUser.role,
                archived: rawUser.archived === true,
            })
            .returning()
        return [201, shape(created)]
    } catch (error) {
        console.error('Failed to create user: ', error)
        return mapDbError(error)
    }
}

module.exports.listUsers = async ({ includeArchived = true } = {}, tx) => {
    try {
        const rows = await exec(tx).query.users.findMany({
            where: includeArchived ? undefined : eq(users.archived, false),
        })
        return [200, rows.map(shape)]
    } catch (error) {
        console.error('Failed to list users: ', error)
        return mapDbError(error)
    }
}

module.exports.getUserById = async (id, tx) => {
    const parsed = parseUuid(id)
    if (parsed.status !== 'ok') return idError(parsed, 'Not found.')
    try {
        const user = await exec(tx).query.users.findFirst({
            where: eq(users.id, parsed.id),
        })
        if (!user) return [404, { message: 'Not found.' }]
        return [200, shape(user)]
    } catch (error) {
        console.error('Failed to find user by id: ', error)
        return mapDbError(error)
    }
}

module.exports.findUserByEmailOrUsername = async (value, tx) => {
    if (typeof value !== 'string' || !value) {
        return [404, { message: 'Not found.' }]
    }
    try {
        const user = await exec(tx).query.users.findFirst({
            where: or(eq(users.email, value), eq(users.username, value)),
        })
        if (!user) return [404, { message: 'Not found.' }]
        return [200, shape(user)]
    } catch (error) {
        console.error('Failed to find user by email: ', error)
        return mapDbError(error)
    }
}

module.exports.findOtherUser = async ({ excludeId, email, username }, tx) => {
    const parts = []
    if (typeof email === 'string' && email) parts.push(eq(users.email, email))
    if (typeof username === 'string' && username) {
        parts.push(eq(users.username, username))
    }
    if (parts.length === 0) return [404, { message: 'Not found.' }]

    const filters = [or(...parts)]
    const parsed = parseUuid(excludeId)
    if (parsed.status === 'ok') filters.push(ne(users.id, parsed.id))

    try {
        const user = await exec(tx).query.users.findFirst({
            where: and(...filters),
        })
        if (!user) return [404, { message: 'Not found.' }]
        return [200, shape(user)]
    } catch (error) {
        console.error('Failed to find user by email: ', error)
        return mapDbError(error)
    }
}

module.exports.anyUser = async (tx) => {
    try {
        const user = await exec(tx).query.users.findFirst()
        if (!user) return [404, { message: 'Not found.' }]
        return [200, shape(user)]
    } catch (error) {
        console.error('Failed to find user by email: ', error)
        return mapDbError(error)
    }
}

module.exports.deleteUser = async (query, tx) => {
    const id =
        typeof query === 'string' ? query : (query?._id ?? query?.id ?? query)
    const parsed = parseUuid(id)
    if (parsed.status !== 'ok') return [404, { message: 'Not found.' }]
    try {
        await exec(tx).delete(users).where(eq(users.id, parsed.id))
        return [200]
    } catch (error) {
        console.error('Failed to delete user: ', error)
        return mapDbError(error)
    }
}

const USER_FIELDS = ['email', 'username', 'firstName', 'lastName', 'role', 'archived', 'password']

module.exports.updateUser = async (id, data, tx) => {
    const parsed = parseUuid(id)
    if (parsed.status !== 'ok') return idError(parsed, 'Not found.')
    const invalid = validateUser(data, { creating: false })
    if (invalid) return invalid

    const patch = {}
    for (const key of USER_FIELDS) {
        if (data[key] !== undefined) patch[key] = data[key]
    }
    if (Object.keys(patch).length === 0) return this.getUserById(parsed.id, tx)

    try {
        const [updated] = await exec(tx)
            .update(users)
            .set(patch)
            .where(eq(users.id, parsed.id))
            .returning()
        if (!updated) return [404, { message: 'Not found.' }]
        return [200, shape(updated)]
    } catch (error) {
        console.error('Failed to update user: ', error)
        return mapDbError(error)
    }
}
