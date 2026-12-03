const dayjs = require('../clock')
const { and, desc, eq, gte, lte } = require('drizzle-orm')
const { db, mapDbError, expenses } = require('../../db')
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

function shapeExpense(row) {
    if (!row) return row
    return { ...shape(row), user: row.userId }
}

module.exports.createExpense = async (data, tx) => {
    const invalid = validateMoney(data, true)
    if (invalid) return invalid
    try {
        const [created] = await exec(tx)
            .insert(expenses)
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
        return [201, shapeExpense(created)]
    } catch (error) {
        console.error('Failed to create expense: ', error)
        return mapDbError(error)
    }
}

module.exports.listExpenses = async ({ startDate, endDate } = {}, tx) => {
    const filters = []
    if (startDate != null) filters.push(gte(expenses.date, startDate))
    if (endDate != null) filters.push(lte(expenses.date, endDate))
    try {
        const rows = await exec(tx).query.expenses.findMany({
            where: filters.length ? and(...filters) : undefined,
            orderBy: desc(expenses.date),
            with: { user: true },
        })
        return [200, rows.map((row) => ({ ...shapeExpense(row), user: row.user ? shape(row.user) : row.userId }))]
    } catch (error) {
        console.error('Failed to list expenses: ', error)
        return mapDbError(error)
    }
}

module.exports.updateExpense = async (id, data, tx) => {
    const parsed = parseUuid(id)
    if (parsed.status !== 'ok') return idError(parsed, 'Expense not found.')
    const invalid = validateMoney(data, false)
    if (invalid) return invalid
    const patch = { modifiedAt: now() }
    for (const key of ['name', 'amount', 'date', 'description']) {
        if (data[key] !== undefined) patch[key] = data[key]
    }
    if (data.user !== undefined) patch.userId = uuidOrNull(data.user)
    try {
        const [updated] = await exec(tx)
            .update(expenses)
            .set(patch)
            .where(eq(expenses.id, parsed.id))
            .returning()
        if (!updated) return [404, { message: 'Expense not found.' }]
        return [200, shapeExpense(updated)]
    } catch (error) {
        console.error('Failed to update expense: ', error)
        return mapDbError(error)
    }
}

module.exports.getExpenseById = async (id, tx) => {
    const parsed = parseUuid(id)
    if (parsed.status !== 'ok') return idError(parsed, 'Expense not found.')
    try {
        const expense = await exec(tx).query.expenses.findFirst({
            where: eq(expenses.id, parsed.id),
            with: { user: true },
        })
        if (!expense) return [404, { message: 'Expense not found.' }]
        return [200, { ...shapeExpense(expense), user: expense.user ? shape(expense.user) : null }]
    } catch (error) {
        console.error('Failed to get expense by id: ', error)
        return mapDbError(error)
    }
}

module.exports.deleteExpense = async (id, tx) => {
    const parsed = parseUuid(id)
    if (parsed.status !== 'ok') return [404, { message: 'Not found.' }]
    try {
        await exec(tx).delete(expenses).where(eq(expenses.id, parsed.id))
        return [200]
    } catch (error) {
        console.error('Failed to delete expense: ', error)
        return mapDbError(error)
    }
}
