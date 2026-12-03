const ExpensesModule = require('../modules/expenses-module')
const { ExpensesView, ExpenseView } = require('../views/expense-view')

module.exports.listExpenses = async (req) => {
    const expensesRes = await ExpensesModule.listExpenses()

    if (expensesRes[0] !== 200) {
        return Response.json(expensesRes[1], { status: expensesRes[0] })
    }

    return Response.json({ expenses: ExpensesView(expensesRes[1]) }, { status: 200 })
}

module.exports.createExpense = async (req) => {
    const userId = req.con._id
    const response = await ExpensesModule.createExpense({
        ...req.body,
        user: userId,
    })

    if (response[0] !== 201) {
        return Response.json(response[1], { status: response[0] })
    }

    return Response.json({ expense: ExpenseView(response[1]) }, { status: 201 })
}

module.exports.updateExpense = async (req) => {
    const { expenseId } = req.params
    const response = await ExpensesModule.updateExpense(expenseId, req.body)

    if (response[0] !== 200) {
        return Response.json(response[1], { status: response[0] })
    }

    return Response.json({ expense: ExpenseView(response[1]) }, { status: 200 })
}

module.exports.deleteExpense = async (req) => {
    const { expenseId } = req.params
    const response = await ExpensesModule.deleteExpense(expenseId)
    if (response[1] === undefined) {
        return new Response(null, { status: response[0] })
    }
    return Response.json(response[1], { status: response[0] })
}
