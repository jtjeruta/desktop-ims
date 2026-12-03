const jwt = require('jsonwebtoken')

const getSecret = () => {
    const secret = process.env.JWT_SECRET
    if (!secret) {
        throw new Error('JWT_SECRET is required')
    }
    return secret
}

module.exports.generateAccessToken = (user) => {
    return jwt.sign({ id: String(user.id || user._id) }, getSecret(), {
        expiresIn: '2 days',
        algorithm: 'HS256',
    })
}

module.exports.verifyToken = (token) => {
    try {
        if (typeof token !== 'string' || !token) return [false]
        const data = jwt.verify(token, getSecret(), { algorithms: ['HS256'] })
        return [true, data]
    } catch (error) {
        console.error('Failed to verify token: ', error)
        return [false]
    }
}
