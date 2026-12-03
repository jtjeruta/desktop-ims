const mongoose = require('mongoose')

const db = mongoose.connection

module.exports.healthCheck = async (req) => {
    if (db.readyState !== 1) return new Response('DB not connected', { status: 500 })
    return new Response('OK', { status: 200 })
}
