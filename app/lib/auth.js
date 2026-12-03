const AuthModule = require('./modules/auth-module')
const UsersModule = require('./modules/users-module')

const activeUser = (response) =>
    response[0] === 200 && response[1] && response[1].archived !== true

async function userFromRequest(request) {
    const token = request.headers.get('authorization') || ''
    const tokenResponse = AuthModule.verifyToken(token)
    if (!tokenResponse[0]) return null

    const userResponse = await UsersModule.getUserById(tokenResponse[1].id)
    if (!activeUser(userResponse)) return null
    return userResponse[1]
}

async function requireUser(request) {
    const user = await userFromRequest(request)
    if (!user) return Response.json({ message: 'Unauthorized.' }, { status: 401 })
    return user
}

async function requireAdmin(request) {
    const user = await userFromRequest(request)
    if (!user || user.role !== 'admin') {
        return Response.json({ message: 'Unauthorized.' }, { status: 401 })
    }
    return user
}

module.exports = { requireUser, requireAdmin }
