const { db } = require('../db')

async function transaction(work) {
    try {
        return await db.transaction(async (tx) => {
            const result = await work(tx)
            if (Array.isArray(result) && result[0] >= 400) {
                const error = new Error('rollback')
                error.rollback = true
                error.result = result
                throw error
            }
            return result
        })
    } catch (error) {
        if (error.rollback) return error.result
        console.error(error)
        return [500, { message: 'Something went wrong.' }]
    }
}

module.exports = { transaction }
