const crypto = require('crypto')
const bcrypt = require('bcrypt')
const AuthModule = require('../modules/auth-module')
const UsersModule = require('../modules/users-module')
const { UserView } = require('../views/user-view')

const safeEqual = (left, right) => {
    const leftBuffer = Buffer.from(String(left))
    const rightBuffer = Buffer.from(String(right))
    if (leftBuffer.length !== rightBuffer.length) return false
    return crypto.timingSafeEqual(leftBuffer, rightBuffer)
}

const activeUser = (response) =>
    response[0] === 200 && response[1] && response[1].archived !== true

module.exports.login = async (req) => {
    const { email, password } = req.body

    if (typeof email !== 'string' || typeof password !== 'string') {
        return Response.json({ message: 'Wrong username or password.' }, { status: 400 })
    }

    const getUserResponse = await UsersModule.getUser({
        $or: [{ email }, { username: email }],
    })

    if (!activeUser(getUserResponse)) {
        return Response.json({ message: 'Wrong username or password.' }, { status: 400 })
    }

    const validatePassword = await bcrypt.compare(
        password,
        getUserResponse[1].password
    )

    if (!validatePassword) {
        return Response.json({ message: 'Wrong username or password.' }, { status: 400 })
    }

    const token = AuthModule.generateAccessToken(getUserResponse[1])
    return Response.json({ token, user: UserView(getUserResponse[1]) }, { status: 200 })
}

module.exports.verifyToken = async (req) => {
    const { token } = req.body

    if (typeof token !== 'string') {
        return Response.json({ message: 'Token failed to be verified.' }, { status: 403 })
    }

    const verifyTokenResponse = AuthModule.verifyToken(token)

    if (!verifyTokenResponse[0]) {
        return Response.json({ message: 'Token failed to be verified.' }, { status: 403 })
    }

    const getUserResponse = await UsersModule.getUserById(
        verifyTokenResponse[1].id
    )

    if (getUserResponse[0] !== 200) {
        return Response.json(getUserResponse[1], { status: getUserResponse[0] })
    }

    if (getUserResponse[1].archived === true) {
        return Response.json({ message: 'Token failed to be verified.' }, { status: 403 })
    }

    return Response.json({ user: UserView(getUserResponse[1]) }, { status: 200 })
}

module.exports.setup = async (req) => {
    const userRes = await UsersModule.getUser({})
    if (userRes[0] !== 404)
        return Response.json({ message: 'User already exists.' }, { status: 400 })

    const [status, data] = await UsersModule.createUser({
        ...req.body,
        role: 'admin',
    })
    if (status !== 201) return Response.json(data, { status: status })

    const token = AuthModule.generateAccessToken(data)
    return Response.json({ user: UserView(data), token }, { status: 201 })
}

module.exports.needsSetup = async (req) => {
    const userRes = await UsersModule.getUser({})
    if (![404, 200].includes(userRes[0]))
        return Response.json(userRes[1], { status: userRes[0] })
    return Response.json({ needsSetup: userRes[0] === 404 }, { status: 200 })
}

module.exports.forgotPassword = async (req) => {
    const { email, code } = req.body
    const currentCode = process.env.FORGOT_PASSWORD_CODE

    if (!currentCode) {
        return Response.json({ message: 'Password reset is not configured.' }, { status: 500 })
    }

    if (
        typeof email !== 'string' ||
        typeof code !== 'string' ||
        !safeEqual(code, currentCode)
    ) {
        return Response.json({ message: 'Invalid code.' }, { status: 400 })
    }

    const getUserResponse = await UsersModule.getUser({
        $or: [{ email }, { username: email }],
    })

    if (!activeUser(getUserResponse)) {
        return Response.json({ message: 'Invalid code.' }, { status: 400 })
    }

    const token = AuthModule.generateAccessToken(getUserResponse[1])
    return Response.json({ token, user: UserView(getUserResponse[1]) }, { status: 200 })
}
