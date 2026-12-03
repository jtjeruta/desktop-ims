const dayjs = require('../clock')
const { and, eq, gte, lte } = require('drizzle-orm')
const {
    db,
    mapDbError,
    purchaseOrders,
    purchaseOrderLines,
} = require('../../db')
const { idError, parseUuid, shape } = require('../records')
const {
    calculateProductTotals,
    lineValues,
    validateLines,
} = require('../order-lines')
const ProductsModule = require('./products-module')
const WarehousesModule = require('./warehouses-module')

const orderWith = {
    vendor: true,
    lines: {
        with: {
            product: { with: { variants: true } },
            warehouse: true,
        },
    },
}

function exec(tx) {
    return tx ?? db
}

function now() {
    return dayjs().unix()
}

function shapeVariantRow(variant) {
    return { ...shape(variant), product: variant.productId }
}

function shapeProduct(row) {
    if (!row) return row
    return {
        ...shape(row),
        variants: (row.variants || []).map(shapeVariantRow),
    }
}

function shapeWarehouse(row) {
    if (!row) return row
    return {
        ...shape(row),
        products: (row.stock || []).map((entry) => ({
            source: shapeProduct(entry.product),
            stock: entry.stock,
        })),
    }
}

function shapePurchaseOrder(row) {
    const lines = [...(row.lines || [])].sort((a, b) => a.position - b.position)
    return {
        id: row.id,
        _id: row.id,
        vendor: row.vendor ? shape(row.vendor) : null,
        products: lines.map((line) => ({
            id: line.clientId,
            product: shapeProduct(line.product),
            itemPrice: line.itemPrice,
            quantity: line.quantity,
            totalPrice: line.totalPrice,
            warehouse: line.warehouse ? shapeWarehouse(line.warehouse) : null,
            variant: {
                name: line.variantName,
                quantity: line.variantQuantity,
            },
        })),
        total: row.total,
        remarks: row.remarks,
        orderDate: row.orderDate,
        invoiceNumber: row.invoiceNumber,
        createdAt: row.createdAt,
        modifiedAt: row.modifiedAt,
    }
}

async function insertLines(orderId, products, tx) {
    const values = products.map((line, index) => ({
        ...lineValues(line, index),
        orderId,
    }))
    if (values.some((line) => !line.productId)) {
        return [404, { message: 'Product not found.' }]
    }
    await exec(tx).insert(purchaseOrderLines).values(values)
    return [201]
}

module.exports.createPurchaseOrder = async (data = {}, tx) => {
    const invalid = validateLines(data.products)
    if (invalid) return invalid
    const { total, products } = calculateProductTotals(data.products)
    const vendor = parseUuid(data.vendor)

    try {
        const [created] = await exec(tx)
            .insert(purchaseOrders)
            .values({
                vendorId: vendor.status === 'ok' ? vendor.id : null,
                total,
                remarks: data.remarks ?? null,
                orderDate:
                    data.orderDate == null ? null : Math.round(Number(data.orderDate)),
                invoiceNumber: data.invoiceNumber ?? null,
                createdAt: now(),
                modifiedAt: now(),
            })
            .returning()
        const lines = await insertLines(created.id, products, tx)
        if (lines[0] !== 201) return lines
        return this.getPurchaseOrderById(created.id, tx).then((result) => {
            if (result[0] !== 200) return result
            return [201, result[1]]
        })
    } catch (error) {
        console.error('Failed to create purchase order: ', error)
        return mapDbError(error)
    }
}

module.exports.updatePurchaseOrder = async (id, data, tx) => {
    const parsed = parseUuid(id)
    if (parsed.status !== 'ok') return idError(parsed, 'Purchase order not found.')
    if (data.products) {
        const invalid = validateLines(data.products)
        if (invalid) return invalid
    }

    const patch = { modifiedAt: now() }
    if (data.remarks !== undefined) patch.remarks = data.remarks
    if (data.orderDate !== undefined) {
        patch.orderDate =
            data.orderDate == null ? null : Math.round(Number(data.orderDate))
    }
    if (data.invoiceNumber !== undefined) patch.invoiceNumber = data.invoiceNumber
    if (data.vendor !== undefined) {
        const vendor = parseUuid(data.vendor)
        patch.vendorId = vendor.status === 'ok' ? vendor.id : null
    }

    let products = null
    if (data.products) {
        const totals = calculateProductTotals(data.products)
        products = totals.products
        patch.total = totals.total
    }

    try {
        const [updated] = await exec(tx)
            .update(purchaseOrders)
            .set(patch)
            .where(eq(purchaseOrders.id, parsed.id))
            .returning()
        if (!updated) return [404, { message: 'Purchase order not found.' }]
        if (products) {
            await exec(tx)
                .delete(purchaseOrderLines)
                .where(eq(purchaseOrderLines.orderId, parsed.id))
            const lines = await insertLines(parsed.id, products, tx)
            if (lines[0] !== 201) return lines
        }
        return this.getPurchaseOrderById(parsed.id, tx)
    } catch (error) {
        console.error('Failed to update purchase order: ', error)
        return mapDbError(error)
    }
}

module.exports.getPurchaseOrderById = async (id, tx) => {
    const parsed = parseUuid(id)
    if (parsed.status !== 'ok') {
        return idError(parsed, 'Purchase order not found.')
    }
    try {
        const order = await exec(tx).query.purchaseOrders.findFirst({
            where: eq(purchaseOrders.id, parsed.id),
            with: orderWith,
        })
        if (!order) return [404, { message: 'Purchase order not found.' }]
        return [200, shapePurchaseOrder(order)]
    } catch (error) {
        console.error('Failed to get purchase order by id: ', error)
        return mapDbError(error)
    }
}

module.exports.listPurchaseOrders = async ({ startDate, endDate } = {}, tx) => {
    const filters = []
    if (startDate != null) filters.push(gte(purchaseOrders.orderDate, startDate))
    if (endDate != null) filters.push(lte(purchaseOrders.orderDate, endDate))
    try {
        const rows = await exec(tx).query.purchaseOrders.findMany({
            where: filters.length ? and(...filters) : undefined,
            with: orderWith,
        })
        return [200, rows.map(shapePurchaseOrder)]
    } catch (error) {
        console.error('Failed to list purchase orders: ', error)
        return mapDbError(error)
    }
}

function shapePurchaseOrderSummary(row) {
    return {
        id: row.id,
        _id: row.id,
        vendor: row.vendor ? shape(row.vendor) : null,
        total: row.total,
        remarks: row.remarks,
        orderDate: row.orderDate,
        invoiceNumber: row.invoiceNumber,
        createdAt: row.createdAt,
        modifiedAt: row.modifiedAt,
    }
}

module.exports.listPurchaseOrderSummaries = async (tx) => {
    try {
        const rows = await exec(tx).query.purchaseOrders.findMany({
            with: { vendor: true },
        })
        return [200, rows.map(shapePurchaseOrderSummary)]
    } catch (error) {
        console.error('Failed to list purchase order summaries: ', error)
        return mapDbError(error)
    }
}

module.exports.applyProductStockChanges = async (
    type = 'add',
    purchaseOrder,
    tx
) => {
    let response = [200]
    for (const product of purchaseOrder.products || []) {
        const total =
            Number(product.quantity || 0) *
            Number(product.variant?.quantity ?? 1)
        const delta = Math.round(total) * (type === 'add' ? 1 : -1)
        const productId = parseUuid(product.product)
        if (productId.status !== 'ok') {
            response = [404, { message: 'Product not found.' }]
            break
        }
        const warehouseId = parseUuid(product.warehouse)
        if (warehouseId.status === 'ok') {
            response = await WarehousesModule.adjustWarehouseStock(
                warehouseId.id,
                productId.id,
                delta,
                tx
            )
        } else if (product.warehouse) {
            response = [404, { message: 'Warehouse not found.' }]
        } else {
            response = await ProductsModule.adjustProductStock(
                productId.id,
                delta,
                tx
            )
        }
        if (response[0] !== 200) break
    }
    return response
}

module.exports.deletePurchaseOrderById = async (orderId, tx) => {
    const parsed = parseUuid(orderId)
    if (parsed.status !== 'ok') return [404, { message: 'Not found.' }]
    try {
        await exec(tx)
            .delete(purchaseOrders)
            .where(eq(purchaseOrders.id, parsed.id))
        return [200, { deleted: true }]
    } catch (error) {
        console.error('Failed to delete purchase order by id: ', error)
        return mapDbError(error)
    }
}
