const backupModule = require('../modules/backup-module')

module.exports.listBackups = async (req, res) => {
    const [status, data] = await backupModule.listBackups()
    return res.status(status).json(data)
}

module.exports.backupDB = async (req, res) => {
    const [status, data] = await backupModule.backup()
    return res.status(status).json(data)
}

module.exports.restoreDB = async (req, res) => {
    const key = req.body.key
    if (typeof key !== 'string' || !key || key.includes('..') || key.startsWith('/')) {
        return res.status(400).json({ message: 'Invalid backup key.' })
    }

    const [status, data] = await backupModule.restore(key)
    return res.status(status).json(data)
}
