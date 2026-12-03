const cron = require('node-cron')
const { backup } = require('./modules/backup-module')

let started = false

module.exports = () => {
    if (started) return
    started = true

    cron.schedule('0 */2 * * *', async () => {
        console.info('Backing up database')
        await backup()
        console.info('Database backup completed')
    })
}
