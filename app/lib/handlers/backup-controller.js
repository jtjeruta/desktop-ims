const backupModule = require('../modules/backup-module')

module.exports.listBackups = async (req) => {
    const [status, data] = await backupModule.listBackups()
    return Response.json(data, { status: status })
}

module.exports.backupDB = async (req) => {
    const [status, data] = await backupModule.backup()
    return Response.json(data, { status: status })
}

module.exports.restoreDB = async (req) => {
    const key = req.body.key
    if (typeof key !== 'string' || !key || key.includes('..') || key.startsWith('/')) {
        return Response.json({ message: 'Invalid backup key.' }, { status: 400 })
    }

    const [status, data] = await backupModule.restore(key)
    return Response.json(data, { status: status })
}
