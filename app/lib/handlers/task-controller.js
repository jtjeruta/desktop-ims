const { dbConnect } = require('../db')

module.exports.healthCheck = async () => {
    try {
        await dbConnect()
        return new Response('OK', { status: 200 })
    } catch (error) {
        console.error(error)
        return new Response('DB not connected', { status: 500 })
    }
}
