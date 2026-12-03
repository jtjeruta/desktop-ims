const dayjs = require('../clock')
const { uploadJSONToS3, getObject, listBucketObjects } = require('../s3')
const { transaction } = require('../transaction')
const { parseUuid, uuidOrNull } = require('../records')
const { listCustomers } = require('./customers-module')
const { listExpenses } = require('./expenses-module')
const { listProducts } = require('./products-module')
const { listPurchaseOrders } = require('./purchase-orders-module')
const { listReceivables } = require('./receivables-module')
const { listSalesOrders } = require('./sales-orders-module')
const { listUsers } = require('./users-module')
const { listVariants } = require('./variants-module')
const { listVendors } = require('./vendors-module')
const { listWarehouses } = require('./warehouses-module')
const {
    users,
    customers,
    vendors,
    products,
    variants,
    warehouses,
    warehouseStock,
    expenses,
    receivables,
    salesOrders,
    salesOrderLines,
    purchaseOrders,
    purchaseOrderLines,
} = require('../../db')

const NODE_ENV = process.env.NODE_ENV || 'development'
const BUCKET = process.env.BACKUPS_BUCKET || 'ims-backups'

function idOf(value) {
    const parsed = parseUuid(value)
    return parsed.status === 'ok' ? parsed.id : null
}

module.exports.backup = async () => {
    const data = await Promise.all([
        listCustomers(),
        listExpenses(),
        listProducts(),
        listPurchaseOrders(),
        listReceivables(),
        listSalesOrders(),
        listUsers(),
        listVariants(),
        listVendors(),
        listWarehouses(),
    ])

    const fetchError = data.find(([status]) => status !== 200)
    if (fetchError) return fetchError

    const date = dayjs().format('YYYY-MM-DD-HH:mm:ss')
    const backupData = data.map(([, rows]) => rows)
    return uploadJSONToS3(BUCKET, `${NODE_ENV}/backup-${date}.json`, backupData)
}

async function insertRows(tx, table, rows) {
    if (!rows.length) return
    await tx.insert(table).values(rows)
}

module.exports.restore = async (key) => {
    const backupRes = await getObject(BUCKET, key)
    if (backupRes[0] !== 200) return backupRes
    const snapshot = backupRes[1]
    if (!Array.isArray(snapshot)) {
        return [400, { message: 'Invalid backup.' }]
    }

    const [
        customerRows = [],
        expenseRows = [],
        productRows = [],
        purchaseRows = [],
        receivableRows = [],
        salesRows = [],
        userRows = [],
        variantRows = [],
        vendorRows = [],
        warehouseRows = [],
    ] = snapshot

    const result = await transaction(async (tx) => {
        await insertRows(
            tx,
            users,
            userRows.map((user) => ({
                id: user.id,
                email: user.email,
                username: user.username,
                firstName: user.firstName,
                lastName: user.lastName,
                password: user.password,
                role: user.role,
                archived: user.archived === true,
            }))
        )
        await insertRows(
            tx,
            customers,
            customerRows.map((row) => ({
                id: row.id,
                name: row.name,
                phone: row.phone ?? null,
                email: row.email ?? null,
                address: row.address ?? null,
                createdAt: row.createdAt,
                modifiedAt: row.modifiedAt,
            }))
        )
        await insertRows(
            tx,
            vendors,
            vendorRows.map((row) => ({
                id: row.id,
                name: row.name,
                phone: row.phone ?? null,
                email: row.email ?? null,
                address: row.address ?? null,
                remarks: row.remarks ?? null,
                archived: row.archived === true,
                createdAt: row.createdAt,
                modifiedAt: row.modifiedAt,
            }))
        )
        await insertRows(
            tx,
            products,
            productRows.map((row) => ({
                id: row.id,
                name: row.name,
                company: row.company ?? null,
                category: row.category ?? null,
                subCategory: row.subCategory ?? null,
                sellingPrice: row.sellingPrice,
                costPrice: row.costPrice,
                published: row.published,
                sku: row.sku,
                stock: row.stock,
                reorderPoint: row.reorderPoint,
                archived: row.archived === true,
                modifiedBy: uuidOrNull(row.modifiedBy),
                createdAt: row.createdAt,
                modifiedAt: row.modifiedAt,
            }))
        )
        const variantSource = variantRows.length
            ? variantRows
            : productRows.flatMap((product) => product.variants || [])
        await insertRows(
            tx,
            variants,
            variantSource.map((row) => ({
                id: row.id,
                name: row.name,
                quantity: row.quantity,
                productId: idOf(row.product) || idOf(row.productId),
                createdAt: row.createdAt,
                modifiedAt: row.modifiedAt,
            }))
        )
        await insertRows(
            tx,
            warehouses,
            warehouseRows.map((row) => ({
                id: row.id,
                name: row.name,
                createdAt: row.createdAt,
                modifiedAt: row.modifiedAt,
            }))
        )
        const stock = warehouseRows.flatMap((warehouse) =>
            (warehouse.products || []).map((entry) => ({
                warehouseId: warehouse.id,
                productId: idOf(entry.source),
                stock: entry.stock,
            }))
        )
        await insertRows(
            tx,
            warehouseStock,
            stock.filter((entry) => entry.productId)
        )
        await insertRows(
            tx,
            expenses,
            expenseRows.map((row) => ({
                id: row.id,
                name: row.name,
                amount: row.amount,
                date: row.date,
                description: row.description ?? null,
                userId: idOf(row.user),
                createdAt: row.createdAt,
                modifiedAt: row.modifiedAt,
            }))
        )
        await insertRows(
            tx,
            receivables,
            receivableRows.map((row) => ({
                id: row.id,
                name: row.name,
                amount: row.amount,
                date: row.date,
                description: row.description ?? null,
                userId: idOf(row.user),
                createdAt: row.createdAt,
                modifiedAt: row.modifiedAt,
            }))
        )

        await insertRows(
            tx,
            salesOrders,
            salesRows.map((row) => ({
                id: row.id,
                customerId: idOf(row.customer),
                total: row.total,
                remarks: row.remarks ?? null,
                orderDate: row.orderDate ?? null,
                invoiceNumber: row.invoiceNumber ?? null,
                createdAt: row.createdAt,
                modifiedAt: row.modifiedAt,
            }))
        )
        await insertRows(
            tx,
            salesOrderLines,
            salesRows.flatMap((row) =>
                (row.products || []).map((line, index) => ({
                    orderId: row.id,
                    clientId: String(line.id ?? index),
                    productId: idOf(line.product),
                    quantity: line.quantity,
                    itemPrice: line.itemPrice,
                    totalPrice: line.totalPrice,
                    warehouseId: idOf(line.warehouse),
                    variantName: line.variant?.name ?? null,
                    variantQuantity:
                        line.variant?.quantity == null
                            ? null
                            : Number(line.variant.quantity),
                    position: index,
                }))
            ).filter((line) => line.productId)
        )
        await insertRows(
            tx,
            purchaseOrders,
            purchaseRows.map((row) => ({
                id: row.id,
                vendorId: idOf(row.vendor),
                total: row.total,
                remarks: row.remarks ?? null,
                orderDate: row.orderDate ?? null,
                invoiceNumber: row.invoiceNumber ?? null,
                createdAt: row.createdAt,
                modifiedAt: row.modifiedAt,
            }))
        )
        await insertRows(
            tx,
            purchaseOrderLines,
            purchaseRows.flatMap((row) =>
                (row.products || []).map((line, index) => ({
                    orderId: row.id,
                    clientId: String(line.id ?? index),
                    productId: idOf(line.product),
                    quantity: line.quantity,
                    itemPrice: line.itemPrice,
                    totalPrice: line.totalPrice,
                    warehouseId: idOf(line.warehouse),
                    variantName: line.variant?.name ?? null,
                    variantQuantity:
                        line.variant?.quantity == null
                            ? null
                            : Number(line.variant.quantity),
                    position: index,
                }))
            ).filter((line) => line.productId)
        )
        return [200]
    })

    if (result[0] !== 200) return result
    const restored =
        customerRows.length +
        expenseRows.length +
        productRows.length +
        purchaseRows.length +
        receivableRows.length +
        salesRows.length +
        userRows.length +
        variantRows.length +
        vendorRows.length +
        warehouseRows.length
    return [200, { succeeded: restored, failed: 0 }]
}

module.exports.listBackups = async () => {
    return listBucketObjects(BUCKET, NODE_ENV)
}
