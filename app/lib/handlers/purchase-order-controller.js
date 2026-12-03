const { default: mongoose } = require('mongoose')
const PurchaseOrdersModule = require('../modules/purchase-orders-module')
const ProductsModule = require('../modules/products-module')
const VendorsModule = require('../modules/vendors-module')
const {
    PurchaseOrdersView,
    PurchaseOrderView,
} = require('../views/purchase-order-view')

module.exports.createPurchaseOrder = async (req) => {
    const session = await mongoose.startSession()
    session.startTransaction()

    const vendorRes = await VendorsModule.getVendorById(
        req.body.vendor,
        session
    )

    if (vendorRes[0] !== 200) {
        await session.endSession()
        return Response.json(vendorRes[1], { status: vendorRes[0] })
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

    // Create purchase order
    const createdPurchaseOrderRes =
        await PurchaseOrdersModule.createPurchaseOrder(
            {
                ...req.body,
                vendor: vendorRes[1]._id,
            },
            session
        )

    if (createdPurchaseOrderRes[0] !== 201) {
        await session.endSession()
        return Response.json(createdPurchaseOrderRes[1], { status: createdPurchaseOrderRes[0] })
    }

    // Get populated purchase order
    const populatedPurchaseOrderRes =
        await PurchaseOrdersModule.getPurchaseOrderById(
            createdPurchaseOrderRes[1]._id,
            session
        )

    if (populatedPurchaseOrderRes[0] !== 200) {
        await session.endSession()
        return Response.json(populatedPurchaseOrderRes[1], { status: populatedPurchaseOrderRes[0] })
    }

    const stockUpdateResponse =
        await PurchaseOrdersModule.applyProductStockChanges(
            'add',
            populatedPurchaseOrderRes[1],
            session
        )

    if (stockUpdateResponse[0] !== 200) {
        await session.endSession()
        return Response.json(stockUpdateResponse[1], { status: stockUpdateResponse[0] })
    }

    await session.commitTransaction()
    await session.endSession()
    return Response.json(
        { order: PurchaseOrderView(populatedPurchaseOrderRes[1]) },
        { status: 201 }
    )
}

module.exports.listPurchaseOrders = async (req) => {
    const [status, data] = await PurchaseOrdersModule.listPurchaseOrders()
    if (status !== 200) return Response.json(data, { status: status })
    return Response.json({ orders: PurchaseOrdersView(data) }, { status: 200 })
}

module.exports.getPurchaseOrder = async (req) => {
    const [status, data] = await PurchaseOrdersModule.getPurchaseOrderById(
        req.params.purchaseOrderId
    )
    if (status !== 200) return Response.json(data, { status: status })
    return Response.json({ order: PurchaseOrderView(data) }, { status: 200 })
}

module.exports.updatePurchaseOrder = async (req) => {
    const { purchaseOrderId } = req.params
    const session = await mongoose.startSession()
    session.startTransaction()

    if (req.body.vendor) {
        const vendorRes = await VendorsModule.getVendorById(
            req.body.vendor,
            session
        )

        if (vendorRes[0] !== 200) {
            await session.endSession()
            return Response.json(vendorRes[1], { status: vendorRes[0] })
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

    const foundPurchaseOrderRes =
        await PurchaseOrdersModule.getPurchaseOrderById(
            purchaseOrderId,
            session
        )

    if (foundPurchaseOrderRes[0] !== 200) {
        await session.endSession()
        return Response.json(foundPurchaseOrderRes[1], { status: foundPurchaseOrderRes[0] })
    }

    // Update purchase order
    const updatedPurchaseOrderRes =
        await PurchaseOrdersModule.updatePurchaseOrder(
            purchaseOrderId,
            req.body,
            session
        )

    if (updatedPurchaseOrderRes[0] !== 200) {
        await session.endSession()
        return Response.json(updatedPurchaseOrderRes[1], { status: updatedPurchaseOrderRes[0] })
    }

    // Get populated purchase order
    const populatedPurchaseOrderRes =
        await PurchaseOrdersModule.getPurchaseOrderById(
            updatedPurchaseOrderRes[1]._id,
            session
        )

    if (populatedPurchaseOrderRes[0] !== 200) {
        await session.endSession()
        return Response.json(populatedPurchaseOrderRes[1], { status: populatedPurchaseOrderRes[0] })
    }

    const undoStockUpdateResponse =
        await PurchaseOrdersModule.applyProductStockChanges(
            'subtract',
            foundPurchaseOrderRes[1],
            session
        )

    if (undoStockUpdateResponse[0] !== 200) {
        await session.endSession()
        return Response.json(undoStockUpdateResponse[1], { status: undoStockUpdateResponse[0] })
    }

    const stockUpdateResponse =
        await PurchaseOrdersModule.applyProductStockChanges(
            'add',
            populatedPurchaseOrderRes[1],
            session
        )

    if (stockUpdateResponse[0] !== 200) {
        await session.endSession()
        return Response.json(stockUpdateResponse[1], { status: stockUpdateResponse[0] })
    }

    await session.commitTransaction()
    await session.endSession()
    return Response.json(
        { order: PurchaseOrderView(populatedPurchaseOrderRes[1]) },
        { status: 200 }
    )
}

module.exports.deletePurchaseOrder = async (req) => {
    const { orderId } = req.params
    const [status, data] = await PurchaseOrdersModule.deletePurchaseOrderById(
        orderId
    )
    if (status !== 200) return Response.json(data, { status: status })
    return Response.json({ message: 'Purchase order deleted successfully' }, { status: 200 })
}
