const dayjs = require('../clock')
const { and, desc, eq, gte, lte } = require('drizzle-orm')
const { db, mapDbError, receivables } = require('../../db')
const {
    idError,
    parseUuid,
    shape,
    uuidOrNull,
    validationError,
    required,
} = require('../records')

function exec(tx) {
    return tx ?? db
}

function now() {
    return dayjs().unix()
}

function validateMoney(data, creating) {
    const errors = {}
    if (creating || data.name !== undefined) required(errors, 'name', data.name)
    if (creating || data.amount !== undefined) required(errors, 'amount', data.amount)
    if (creating || data.date !== undefined) required(errors, 'date', data.date)
    return validationError(errors)
}

function shapeReceivable(row) {
    if (!row) return row
    return { ...shape(row), user: row.userId }
}

module.exports.createReceivable = async (data, tx) => {
    const invalid = validateMoney(data, true)
    if (invalid) return invalid
    try {
        const [created] = await exec(tx)
            .insert(receivables)
            .values({
                name: data.name,
                amount: data.amount,
                date: data.date,
                description: data.description ?? null,
                userId: uuidOrNull(data.user),
                createdAt: now(),
                modifiedAt: now(),
            })
            .returning()
        return [201, shapeReceivable(created)]
    } catch (error) {
        console.error('Failed to create receivable: ', error)
        return mapDbError(error)
    }
}

module.exports.listReceivables = async ({ startDate, endDate } = {}, tx) => {
    const filters = []
    if (startDate != null) filters.push(gte(receivables.date, startDate))
    if (endDate != null) filters.push(lte(receivables.date, endDate))
    try {
        const rows = await exec(tx).query.receivables.findMany({
            where: filters.length ? and(...filters) : undefined,
            orderBy: desc(receivables.date),
            with: { user: true },
        })
        return [
            200,
            rows.map((row) => ({
                ...shapeReceivable(row),
                user: row.user ? shape(row.user) : row.userId,
            })),
        ]
    } catch (error) {
        console.error('Failed to list receivables: ', error)
        return mapDbError(error)
    }
}

module.exports.updateReceivable = async (id, data, tx) => {
    const parsed = parseUuid(id)
    if (parsed.status !== 'ok') return idError(parsed, 'Receivable not found.')
    const invalid = validateMoney(data, false)
    if (invalid) return invalid
    const patch = { modifiedAt: now() }
    for (const key of ['name', 'amount', 'date', 'description']) {
        if (data[key] !== undefined) patch[key] = data[key]
    }
    if (data.user !== undefined) patch.userId = uuidOrNull(data.user)
    try {
        const [updated] = await exec(tx)
            .update(receivables)
            .set(patch)
            .where(eq(receivables.id, parsed.id))
            .returning()
        if (!updated) return [404, { message: 'Receivable not found.' }]
        return [200, shapeReceivable(updated)]
    } catch (error) {
        console.error('Failed to update receivable: ', error)
        return mapDbError(error)
    }
}

module.exports.getReceivableById = async (id, tx) => {
    const parsed = parseUuid(id)
    if (parsed.status !== 'ok') return idError(parsed, 'Receivable not found.')
    try {
        const receivable = await exec(tx).query.receivables.findFirst({
            where: eq(receivables.id, parsed.id),
            with: { user: true },
        })
        if (!receivable) return [404, { message: 'Receivable not found.' }]
        return [
            200,
            {
                ...shapeReceivable(receivable),
                user: receivable.user ? shape(receivable.user) : null,
            },
        ]
    } catch (error) {
        console.error('Failed to get receivable by id: ', error)
        return mapDbError(error)
    }
}

module.exports.deleteReceivable = async (id, tx) => {
    const parsed = parseUuid(id)
    if (parsed.status !== 'ok') return [404, { message: 'Not found.' }]
    try {
        await exec(tx).delete(receivables).where(eq(receivables.id, parsed.id))
        return [200]
    } catch (error) {
        console.error('Failed to delete receivable: ', error)
        return mapDbError(error)
    }
}
