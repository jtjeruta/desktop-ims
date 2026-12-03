const { dbConnect } = require('./db')
const startCrons = require('./crons')

module.exports = async function registerServer() {
    await dbConnect()
    startCrons()
}
