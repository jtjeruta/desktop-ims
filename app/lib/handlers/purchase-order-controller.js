const PurchaseOrdersModule = require('../modules/purchase-orders-module')
const ProductsModule = require('../modules/products-module')
const VendorsModule = require('../modules/vendors-module')
const {
    PurchaseOrderSummariesView,
    PurchaseOrderView,
} = require('../views/purchase-order-view')
const { transaction } = require('../transaction')

module.exports.createPurchaseOrder = async (req) => {
    const result = await transaction(async (tx) => {
        const vendorRes = await VendorsModule.getVendorById(req.body.vendor, tx)
        if (vendorRes[0] !== 200) return vendorRes

        for (const product of req.body.products || []) {
            const found = await ProductsModule.getProductById(product.product, tx)
            if (found[0] !== 200) return [404, { message: 'Product not found.' }]
        }

        const createdPurchaseOrderRes =
            await PurchaseOrdersModule.createPurchaseOrder(
                { ...req.body, vendor: vendorRes[1].id },
                tx
            )
        if (createdPurchaseOrderRes[0] !== 201) return createdPurchaseOrderRes

        const stockUpdateResponse =
            await PurchaseOrdersModule.applyProductStockChanges(
                'add',
                createdPurchaseOrderRes[1],
                tx
            )
        if (stockUpdateResponse[0] !== 200) return stockUpdateResponse
        return [201, createdPurchaseOrderRes[1]]
    })

    if (result[0] !== 201) return Response.json(result[1], { status: result[0] })
    return Response.json({ order: PurchaseOrderView(result[1]) }, { status: 201 })
}

module.exports.listPurchaseOrders = async (req) => {
    const [status, data] = await PurchaseOrdersModule.listPurchaseOrderSummaries()
    if (status !== 200) return Response.json(data, { status: status })
    return Response.json(
        { orders: PurchaseOrderSummariesView(data) },
        { status: 200 }
    )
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
    const result = await transaction(async (tx) => {
        if (req.body.vendor) {
            const vendorRes = await VendorsModule.getVendorById(req.body.vendor, tx)
            if (vendorRes[0] !== 200) return vendorRes
        }

        if (req.body.products) {
            for (const product of req.body.products) {
                const found = await ProductsModule.getProductById(product.product, tx)
                if (found[0] !== 200) return [404, { message: 'Product not found.' }]
            }
        }

        const foundPurchaseOrderRes =
            await PurchaseOrdersModule.getPurchaseOrderById(purchaseOrderId, tx)
        if (foundPurchaseOrderRes[0] !== 200) return foundPurchaseOrderRes

        const updatedPurchaseOrderRes =
            await PurchaseOrdersModule.updatePurchaseOrder(
                purchaseOrderId,
                req.body,
                tx
            )
        if (updatedPurchaseOrderRes[0] !== 200) return updatedPurchaseOrderRes

        const undoStockUpdateResponse =
            await PurchaseOrdersModule.applyProductStockChanges(
                'subtract',
                foundPurchaseOrderRes[1],
                tx
            )
        if (undoStockUpdateResponse[0] !== 200) return undoStockUpdateResponse

        const stockUpdateResponse =
            await PurchaseOrdersModule.applyProductStockChanges(
                'add',
                updatedPurchaseOrderRes[1],
                tx
            )
        if (stockUpdateResponse[0] !== 200) return stockUpdateResponse
        return [200, updatedPurchaseOrderRes[1]]
    })

    if (result[0] !== 200) return Response.json(result[1], { status: result[0] })
    return Response.json({ order: PurchaseOrderView(result[1]) }, { status: 200 })
}

module.exports.deletePurchaseOrder = async (req) => {
    const { orderId } = req.params
    const [status, data] = await PurchaseOrdersModule.deletePurchaseOrderById(
        orderId
    )
    if (status !== 200) return Response.json(data, { status: status })
    return Response.json({ message: 'Purchase order deleted successfully' }, { status: 200 })
}
