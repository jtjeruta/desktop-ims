const dayjs = require('../clock')
const { eq } = require('drizzle-orm')
const { db, mapDbError, customers } = require('../../db')
const {
    idError,
    parseUuid,
    shape,
    validationError,
    required,
} = require('../records')

function exec(tx) {
    return tx ?? db
}

function now() {
    return dayjs().unix()
}

function validateCustomer(data, creating) {
    const errors = {}
    if (creating || data.name !== undefined) required(errors, 'name', data.name)
    return validationError(errors)
}

module.exports.createCustomer = async (data, tx) => {
    const invalid = validateCustomer(data, true)
    if (invalid) return invalid
    try {
        const [created] = await exec(tx)
            .insert(customers)
            .values({
                name: data.name,
                phone: data.phone ?? null,
                email: data.email ?? null,
                address: data.address ?? null,
                createdAt: now(),
                modifiedAt: now(),
            })
            .returning()
        return [201, shape(created)]
    } catch (error) {
        console.error('Failed to create customer: ', error)
        return mapDbError(error)
    }
}

module.exports.listCustomers = async (tx) => {
    try {
        const rows = await exec(tx).query.customers.findMany()
        return [200, rows.map(shape)]
    } catch (error) {
        console.error('Failed to list customers: ', error)
        return mapDbError(error)
    }
}

module.exports.updateCustomer = async (id, data, tx) => {
    const parsed = parseUuid(id)
    if (parsed.status !== 'ok') return idError(parsed, 'Customer not found.')
    const invalid = validateCustomer(data, false)
    if (invalid) return invalid
    const patch = { modifiedAt: now() }
    for (const key of ['name', 'phone', 'email', 'address']) {
        if (data[key] !== undefined) patch[key] = data[key]
    }
    try {
        const [updated] = await exec(tx)
            .update(customers)
            .set(patch)
            .where(eq(customers.id, parsed.id))
            .returning()
        if (!updated) return [404, { message: 'Customer not found.' }]
        return [200, shape(updated)]
    } catch (error) {
        console.error('Failed to update customer: ', error)
        return mapDbError(error)
    }
}

module.exports.getCustomerById = async (id, tx) => {
    const parsed = parseUuid(id)
    if (parsed.status !== 'ok') return idError(parsed, 'Customer not found.')
    try {
        const customer = await exec(tx).query.customers.findFirst({
            where: eq(customers.id, parsed.id),
        })
        if (!customer) return [404, { message: 'Customer not found.' }]
        return [200, shape(customer)]
    } catch (error) {
        console.error('Failed to get customer by id: ', error)
        return mapDbError(error)
    }
}
