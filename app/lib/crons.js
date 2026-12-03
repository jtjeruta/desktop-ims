const cron = require('node-cron')
const { backup } = require('./modules/backup-module')

let started = false

module.exports = () => {
    if (started) return
    started = true

    cron.schedule('0 */2 * * *', async () => {
        console.info('Backing up database')
        const result = await backup()
        if (result[0] !== 200) {
            console.error('Database backup failed')
            return
        }
        console.info('Database backup completed')
    })
}
