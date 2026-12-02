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

module.exports.login = async (req, res) => {
    const { email, password } = req.body

    if (typeof email !== 'string' || typeof password !== 'string') {
        return res.status(400).json({ message: 'Wrong username or password.' })
    }

    const getUserResponse = await UsersModule.getUser({
        $or: [{ email }, { username: email }],
    })

    if (!activeUser(getUserResponse)) {
        return res.status(400).json({ message: 'Wrong username or password.' })
    }

    const validatePassword = await bcrypt.compare(
        password,
        getUserResponse[1].password
    )

    if (!validatePassword) {
        return res.status(400).json({ message: 'Wrong username or password.' })
    }

    const token = AuthModule.generateAccessToken(getUserResponse[1])
    return res.status(200).json({ token, user: UserView(getUserResponse[1]) })
}

module.exports.verifyToken = async (req, res) => {
    const { token } = req.body

    if (typeof token !== 'string') {
        return res.status(403).json({ message: 'Token failed to be verified.' })
    }

    const verifyTokenResponse = AuthModule.verifyToken(token)

    if (!verifyTokenResponse[0]) {
        return res.status(403).json({ message: 'Token failed to be verified.' })
    }

    const getUserResponse = await UsersModule.getUserById(
        verifyTokenResponse[1].id
    )

    if (getUserResponse[0] !== 200) {
        return res.status(getUserResponse[0]).json(getUserResponse[1])
    }

    if (getUserResponse[1].archived === true) {
        return res.status(403).json({ message: 'Token failed to be verified.' })
    }

    return res.status(200).json({ user: UserView(getUserResponse[1]) })
}

module.exports.isAuthenticated = async (req, res, next) => {
    const token = req.headers.authorization || ''
    const tokenResponse = AuthModule.verifyToken(token)

    if (!tokenResponse[0]) {
        return res.status(401).json({ message: 'Unauthorized.' })
    }

    const userResponse = await UsersModule.getUserById(tokenResponse[1].id)

    if (!activeUser(userResponse)) {
        return res.status(401).json({ message: 'Unauthorized.' })
    }

    req.con = userResponse[1]
    return next()
}

module.exports.isAdmin = async (req, res, next) => {
    const token = req.headers.authorization || ''
    const tokenResponse = AuthModule.verifyToken(token)

    if (!tokenResponse[0]) {
        return res.status(401).json({ message: 'Unauthorized.' })
    }

    const userResponse = await UsersModule.getUserById(tokenResponse[1].id)

    if (!activeUser(userResponse) || userResponse[1].role !== 'admin') {
        return res.status(401).json({ message: 'Unauthorized.' })
    }

    req.con = userResponse[1]
    return next()
}

module.exports.setup = async (req, res) => {
    const userRes = await UsersModule.getUser({})
    if (userRes[0] !== 404)
        return res.status(400).json({ message: 'User already exists.' })

    const [status, data] = await UsersModule.createUser({
        ...req.body,
        role: 'admin',
    })
    if (status !== 201) return res.status(status).json(data)

    const token = AuthModule.generateAccessToken(data)
    return res.status(201).json({ user: UserView(data), token })
}

module.exports.needsSetup = async (req, res) => {
    const userRes = await UsersModule.getUser({})
    if (![404, 200].includes(userRes[0]))
        return res.status(userRes[0]).json(userRes[1])
    return res.status(200).json({ needsSetup: userRes[0] === 404 })
}

module.exports.forgotPassword = async (req, res) => {
    const { email, code } = req.body
    const currentCode = process.env.FORGOT_PASSWORD_CODE

    if (!currentCode) {
        return res
            .status(500)
            .json({ message: 'Password reset is not configured.' })
    }

    if (
        typeof email !== 'string' ||
        typeof code !== 'string' ||
        !safeEqual(code, currentCode)
    ) {
        return res.status(400).json({ message: 'Invalid code.' })
    }

    const getUserResponse = await UsersModule.getUser({
        $or: [{ email }, { username: email }],
    })

    if (!activeUser(getUserResponse)) {
        return res.status(400).json({ message: 'Invalid code.' })
    }

    const token = AuthModule.generateAccessToken(getUserResponse[1])
    return res.status(200).json({ token, user: UserView(getUserResponse[1]) })
}
