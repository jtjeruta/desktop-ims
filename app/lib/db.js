const mongoose = require('mongoose')

const MONGO_CONNECTION_STRING =
    process.env.MONGO_CONNECTION_STRING || 'mongodb://mongo1:30001/ims'

let connecting

async function dbConnect() {
    if (mongoose.connection.readyState === 1) return mongoose.connection

    if (!connecting) {
        connecting = mongoose.connect(MONGO_CONNECTION_STRING).catch((error) => {
            connecting = null
            throw error
        })
    }

    await connecting
    return mongoose.connection
}

module.exports = { dbConnect }
