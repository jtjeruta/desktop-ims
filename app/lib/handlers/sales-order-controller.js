const { default: mongoose } = require('mongoose')
const SalesOrdersModule = require('../modules/sales-orders-module')
const ProductsModule = require('../modules/products-module')
const CustomersModule = require('../modules/customers-module')
const { SalesOrdersView, SalesOrderView } = require('../views/sales-order-view')

module.exports.createSalesOrder = async (req) => {
    let customer = null
    const session = await mongoose.startSession()
    session.startTransaction()

    if (req.body.customer) {
        const customerRes = await CustomersModule.getCustomerById(
            req.body.customer,
            session
        )

        if (customerRes[0] !== 200) {
            await session.endSession()
            return Response.json(customerRes[1], { status: customerRes[0] })
        }

        customer = customerRes[1]
    }

    // Validate products
    const validatedProducts = []
    for (const product of req.body.products || []) {
        validatedProducts.push(
            await ProductsModule.getProductById(product.product, session)
        )
    }

    const invalidProduct = validatedProducts.find((p) => p[0] !== 200)

    if (invalidProduct) {
        await session.endSession()
        return Response.json({ message: 'Product not found.' }, { status: 404 })
    }

    // Create sales order
    const createdSalesOrderRes = await SalesOrdersModule.createSalesOrder(
        {
            ...req.body,
            customer: customer?._id ?? null,
        },
        session
    )

    if (createdSalesOrderRes[0] !== 201) {
        await session.endSession()
        return Response.json(createdSalesOrderRes[1], { status: createdSalesOrderRes[0] })
    }

    // Get populated sales order
    const populatedSalesOrderRes = await SalesOrdersModule.getSalesOrderById(
        createdSalesOrderRes[1]._id,
        session
    )

    if (populatedSalesOrderRes[0] !== 200) {
        await session.endSession()
        return Response.json(populatedSalesOrderRes[1], { status: populatedSalesOrderRes[0] })
    }

    const stockUpdateResponse =
        await SalesOrdersModule.applyProductStockChanges(
            'subtract',
            populatedSalesOrderRes[1],
            session
        )

    if (stockUpdateResponse[0] !== 200) {
        await session.endSession()
        return Response.json(stockUpdateResponse[1], { status: stockUpdateResponse[0] })
    }

    await session.commitTransaction()
    await session.endSession()
    return Response.json(
        { order: SalesOrderView(populatedSalesOrderRes[1]) },
        { status: 201 }
    )
}

module.exports.listSalesOrders = async (req) => {
    const [status, data] = await SalesOrdersModule.listSalesOrders()
    if (status !== 200) return Response.json(data, { status: status })
    return Response.json({ orders: SalesOrdersView(data) }, { status: 200 })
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
    const session = await mongoose.startSession()
    session.startTransaction()

    if (req.body.customer) {
        const customerRes = await CustomersModule.getCustomerById(
            req.body.customer,
            session
        )

        if (customerRes[0] !== 200) {
            await session.endSession()
            return Response.json(customerRes[1], { status: customerRes[0] })
        }
    }

    if (req.body.products) {
        const validatedProducts = []
        for (const product of req.body.products || []) {
            validatedProducts.push(
                await ProductsModule.getProductById(product.product, session)
            )
        }

        const invalidProduct = validatedProducts.find((p) => p[0] !== 200)

        if (invalidProduct) {
            await session.endSession()
            return Response.json({ message: 'Product not found.' }, { status: 404 })
        }
    }

    const foundSalesOrderRes = await SalesOrdersModule.getSalesOrderById(
        salesOrderId,
        session
    )

    if (foundSalesOrderRes[0] !== 200) {
        await session.endSession()
        return Response.json(foundSalesOrderRes[1], { status: foundSalesOrderRes[0] })
    }

    // Update sales order
    const updatedSalesOrderRes = await SalesOrdersModule.updateSalesOrder(
        salesOrderId,
        req.body,
        session
    )

    if (updatedSalesOrderRes[0] !== 200) {
        await session.endSession()
        return Response.json(updatedSalesOrderRes[1], { status: updatedSalesOrderRes[0] })
    }

    // Get populated sales order
    const populatedSalesOrderRes = await SalesOrdersModule.getSalesOrderById(
        updatedSalesOrderRes[1]._id,
        session
    )

    if (populatedSalesOrderRes[0] !== 200) {
        await session.endSession()
        return Response.json(populatedSalesOrderRes[1], { status: populatedSalesOrderRes[0] })
    }

    const undoStockUpdateResponse =
        await SalesOrdersModule.applyProductStockChanges(
            'add',
            foundSalesOrderRes[1],
            session
        )

    if (undoStockUpdateResponse[0] !== 200) {
        await session.endSession()
        return Response.json(undoStockUpdateResponse[1], { status: undoStockUpdateResponse[0] })
    }

    const stockUpdateResponse =
        await SalesOrdersModule.applyProductStockChanges(
            'subtract',
            populatedSalesOrderRes[1],
            session
        )

    if (stockUpdateResponse[0] !== 200) {
        await session.endSession()
        return Response.json(stockUpdateResponse[1], { status: stockUpdateResponse[0] })
    }

    await session.commitTransaction()
    await session.endSession()
    return Response.json(
        { order: SalesOrderView(populatedSalesOrderRes[1]) },
        { status: 200 }
    )
}

module.exports.deleteSalesOrder = async (req) => {
    const { orderId } = req.params
    const [status, data] = await SalesOrdersModule.deleteSalesOrderById(orderId)
    if (status !== 200) return Response.json(data, { status: status })
    return Response.json({ message: 'Sales order deleted successfully' }, { status: 200 })
}
