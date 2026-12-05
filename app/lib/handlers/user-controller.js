const bcrypt = require('bcrypt')
const UsersModule = require('../modules/users-module')
const { UsersView, UserView } = require('../views/user-view')

module.exports.createUser = async (req) => {
    const rawUser = req.body
    const validateResponse = await UsersModule.findOtherUser({
        email: rawUser.email,
        username: rawUser.username,
    })
    if (validateResponse[0] === 200) {
        const errors = {}
        if (validateResponse[1].email === rawUser.email) {
            errors.email = { message: 'Email already exists.' }
        }
        if (validateResponse[1].username === rawUser.username) {
            errors.username = { message: 'Username already exists.' }
        }
        return Response.json({ errors }, { status: 400 })
    }

    const [status, data] = await UsersModule.createUser(rawUser)
    if (status !== 201) return Response.json(data, { status: status })
    return Response.json({ user: UserView(data) }, { status: 201 })
}

module.exports.listUsers = async (req) => {
    const [status, data] = await UsersModule.listUsers({ includeArchived: false })
    if (status !== 200) return Response.json(data, { status: status })
    return Response.json({ users: UsersView(data) }, { status: 200 })
}

const USER_FIELDS = ['email', 'username', 'firstName', 'lastName', 'role']

module.exports.updateUser = async (req) => {
    const { userId } = req.params
    const updateDoc = USER_FIELDS.reduce((acc, key) => {
        if (req.body[key] !== undefined) acc[key] = req.body[key]
        return acc
    }, {})

    const validateResponse = await UsersModule.findOtherUser({
        excludeId: userId,
        email: updateDoc.email,
        username: updateDoc.username,
    })
    if (validateResponse[0] === 200) {
        const errors = {}
        if (validateResponse[1].email === updateDoc.email) {
            errors.email = { message: 'Email already exists.' }
        }
        if (validateResponse[1].username === updateDoc.username) {
            errors.username = { message: 'Username already exists.' }
        }
        return Response.json({ errors, message: 'Duplicate found.' }, { status: 400 })
    }

    const [status, data] = await UsersModule.updateUser(userId, updateDoc)
    if (status !== 200) return Response.json(data, { status: status })
    return Response.json({ user: UserView(data) }, { status: 200 })
}

module.exports.changePassword = async (req) => {
    const { userId } = req.params
    const { password } = req.body
    if (!password || password.length < 8)
        return Response.json(
            {
                errors: {
                    password: 'Password must be at least 8 characters long.',
                },
            },
            { status: 400 }
        )
    const encryptedPassword = await bcrypt.hash(password, 10)
    const [status, data] = await UsersModule.updateUser(userId, {
        password: encryptedPassword,
    })
    if (status !== 200) return Response.json(data, { status: status })
    return Response.json({ user: UserView(data) }, { status: 200 })
}

module.exports.archiveUser = async (req) => {
    const { userId } = req.params
    if (String(req.con.id) === String(userId)) {
        return Response.json({ message: 'Not allowed.' }, { status: 405 })
    }

    const [status, data] = await UsersModule.updateUser(userId, {
        archived: true,
    })
    if (status !== 200) return Response.json(data, { status: status })
    return Response.json({ message: 'User deleted.' }, { status: 200 })
}
