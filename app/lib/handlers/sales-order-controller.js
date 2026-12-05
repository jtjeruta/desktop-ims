const SalesOrdersModule = require('../modules/sales-orders-module')
const ProductsModule = require('../modules/products-module')
const CustomersModule = require('../modules/customers-module')
const {
    SalesOrderSummariesView,
    SalesOrderView,
} = require('../views/sales-order-view')
const { transaction } = require('../transaction')

module.exports.createSalesOrder = async (req) => {
    const result = await transaction(async (tx) => {
        let customer = null
        if (req.body.customer) {
            const customerRes = await CustomersModule.getCustomerById(
                req.body.customer,
                tx
            )
            if (customerRes[0] !== 200) return customerRes
            customer = customerRes[1]
        }

        for (const product of req.body.products || []) {
            const found = await ProductsModule.getProductById(product.product, tx)
            if (found[0] !== 200) return [404, { message: 'Product not found.' }]
        }

        const createdSalesOrderRes = await SalesOrdersModule.createSalesOrder(
            { ...req.body, customer: customer?.id ?? null },
            tx
        )
        if (createdSalesOrderRes[0] !== 201) return createdSalesOrderRes

        const stockUpdateResponse =
            await SalesOrdersModule.applyProductStockChanges(
                'subtract',
                createdSalesOrderRes[1],
                tx
            )
        if (stockUpdateResponse[0] !== 200) return stockUpdateResponse
        return [201, createdSalesOrderRes[1]]
    })

    if (result[0] !== 201) return Response.json(result[1], { status: result[0] })
    return Response.json({ order: SalesOrderView(result[1]) }, { status: 201 })
}

module.exports.listSalesOrders = async (req) => {
    const [status, data] = await SalesOrdersModule.listSalesOrderSummaries()
    if (status !== 200) return Response.json(data, { status: status })
    return Response.json({ orders: SalesOrderSummariesView(data) }, { status: 200 })
}

module.exports.getSalesOrder = async (req) => {
    const [status, data] = await SalesOrdersModule.getSalesOrderById(
        req.params.salesOrderId
    )
    if (status !== 200) return Response.json(data, { status: status })
    return Response.json({ order: SalesOrderView(data) }, { status: 200 })
}

module.exports.updateSalesOrder = async (req) => {
    const { salesOrderId } = req.params
    const result = await transaction(async (tx) => {
        if (req.body.customer) {
            const customerRes = await CustomersModule.getCustomerById(
                req.body.customer,
                tx
            )
            if (customerRes[0] !== 200) return customerRes
        }

        if (req.body.products) {
            for (const product of req.body.products) {
                const found = await ProductsModule.getProductById(product.product, tx)
                if (found[0] !== 200) return [404, { message: 'Product not found.' }]
            }
        }

        const foundSalesOrderRes = await SalesOrdersModule.getSalesOrderById(
            salesOrderId,
            tx
        )
        if (foundSalesOrderRes[0] !== 200) return foundSalesOrderRes

        const updatedSalesOrderRes = await SalesOrdersModule.updateSalesOrder(
            salesOrderId,
            req.body,
            tx
        )
        if (updatedSalesOrderRes[0] !== 200) return updatedSalesOrderRes

        const undoStockUpdateResponse =
            await SalesOrdersModule.applyProductStockChanges(
                'add',
                foundSalesOrderRes[1],
                tx
            )
        if (undoStockUpdateResponse[0] !== 200) return undoStockUpdateResponse

        const stockUpdateResponse =
            await SalesOrdersModule.applyProductStockChanges(
                'subtract',
                updatedSalesOrderRes[1],
                tx
            )
        if (stockUpdateResponse[0] !== 200) return stockUpdateResponse
        return [200, updatedSalesOrderRes[1]]
    })

    if (result[0] !== 200) return Response.json(result[1], { status: result[0] })
    return Response.json({ order: SalesOrderView(result[1]) }, { status: 200 })
}

module.exports.deleteSalesOrder = async (req) => {
    const { orderId } = req.params
    const [status, data] = await SalesOrdersModule.deleteSalesOrderById(orderId)
    if (status !== 200) return Response.json(data, { status: status })
    return Response.json({ message: 'Sales order deleted successfully' }, { status: 200 })
}
