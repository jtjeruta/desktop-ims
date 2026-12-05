const dayjs = require('../clock')
const { and, eq, gte, lte } = require('drizzle-orm')
const { db, mapDbError, salesOrders, salesOrderLines } = require('../../db')
const { idError, parseUuid, shape } = require('../records')
const {
    calculateProductTotals,
    lineValues,
    validateLines,
} = require('../order-lines')
const ProductsModule = require('./products-module')
const WarehousesModule = require('./warehouses-module')

const orderWith = {
    customer: true,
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

function shapeSalesOrder(row) {
    const lines = [...(row.lines || [])].sort((a, b) => a.position - b.position)
    return {
        id: row.id,
        _id: row.id,
        customer: row.customer ? shape(row.customer) : null,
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
    await exec(tx).insert(salesOrderLines).values(values)
    return [201]
}

module.exports.createSalesOrder = async (data = {}, tx) => {
    const invalid = validateLines(data.products)
    if (invalid) return invalid
    const { total, products } = calculateProductTotals(data.products)
    const customer = parseUuid(data.customer)

    try {
        const [created] = await exec(tx)
            .insert(salesOrders)
            .values({
                customerId: customer.status === 'ok' ? customer.id : null,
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
        return this.getSalesOrderById(created.id, tx).then((result) => {
            if (result[0] !== 200) return result
            return [201, result[1]]
        })
    } catch (error) {
        console.error('Failed to create sales order: ', error)
        return mapDbError(error)
    }
}

module.exports.updateSalesOrder = async (id, data, tx) => {
    const parsed = parseUuid(id)
    if (parsed.status !== 'ok') return idError(parsed, 'Sales order not found.')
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
    if (data.customer !== undefined) {
        const customer = parseUuid(data.customer)
        patch.customerId = customer.status === 'ok' ? customer.id : null
    }

    let products = null
    if (data.products) {
        const totals = calculateProductTotals(data.products)
        products = totals.products
        patch.total = totals.total
    }

    try {
        const [updated] = await exec(tx)
            .update(salesOrders)
            .set(patch)
            .where(eq(salesOrders.id, parsed.id))
            .returning()
        if (!updated) return [404, { message: 'Sales order not found.' }]
        if (products) {
            await exec(tx)
                .delete(salesOrderLines)
                .where(eq(salesOrderLines.orderId, parsed.id))
            const lines = await insertLines(parsed.id, products, tx)
            if (lines[0] !== 201) return lines
        }
        return this.getSalesOrderById(parsed.id, tx)
    } catch (error) {
        console.error('Failed to update sales order: ', error)
        return mapDbError(error)
    }
}

module.exports.getSalesOrderById = async (id, tx) => {
    const parsed = parseUuid(id)
    if (parsed.status !== 'ok') return idError(parsed, 'Sales order not found.')
    try {
        const order = await exec(tx).query.salesOrders.findFirst({
            where: eq(salesOrders.id, parsed.id),
            with: orderWith,
        })
        if (!order) return [404, { message: 'Sales order not found.' }]
        return [200, shapeSalesOrder(order)]
    } catch (error) {
        console.error('Failed to get sales order by id: ', error)
        return mapDbError(error)
    }
}

module.exports.listSalesOrders = async ({ startDate, endDate } = {}, tx) => {
    const filters = []
    if (startDate != null) filters.push(gte(salesOrders.orderDate, startDate))
    if (endDate != null) filters.push(lte(salesOrders.orderDate, endDate))
    try {
        const rows = await exec(tx).query.salesOrders.findMany({
            where: filters.length ? and(...filters) : undefined,
            with: orderWith,
        })
        return [200, rows.map(shapeSalesOrder)]
    } catch (error) {
        console.error('Failed to list sales orders: ', error)
        return mapDbError(error)
    }
}

function shapeSalesOrderSummary(row) {
    return {
        id: row.id,
        _id: row.id,
        customer: row.customer ? shape(row.customer) : null,
        total: row.total,
        remarks: row.remarks,
        orderDate: row.orderDate,
        invoiceNumber: row.invoiceNumber,
        createdAt: row.createdAt,
        modifiedAt: row.modifiedAt,
    }
}

module.exports.listSalesOrderSummaries = async (tx) => {
    try {
        const rows = await exec(tx).query.salesOrders.findMany({
            with: { customer: true },
        })
        return [200, rows.map(shapeSalesOrderSummary)]
    } catch (error) {
        console.error('Failed to list sales order summaries: ', error)
        return mapDbError(error)
    }
}

module.exports.applyProductStockChanges = async (type = 'add', salesOrder, tx) => {
    let response = [200]
    for (const product of salesOrder.products || []) {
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

module.exports.deleteSalesOrderById = async (orderId, tx) => {
    const parsed = parseUuid(orderId)
    if (parsed.status !== 'ok') return [404, { message: 'Not found.' }]
    try {
        await exec(tx).delete(salesOrders).where(eq(salesOrders.id, parsed.id))
        return [200, { deleted: true }]
    } catch (error) {
        console.error('Failed to delete sales order by id: ', error)
        return mapDbError(error)
    }
}
