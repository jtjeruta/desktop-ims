/**
 * Fill the local `ims` database with related rows.
 *
 * From the host, in `app/`:
 *   npm run populate
 *   npm run populate -- --reset
 *
 * Inside the app container the compose DATABASE_URL is used:
 *   npm run populate
 *
 * Refuses `ims_test` and NODE_ENV=test. That database belongs to the suite.
 * `--reset` truncates every table before inserting.
 */

if (process.env.NODE_ENV === 'test') {
    console.error('Refusing to populate when NODE_ENV=test.')
    process.exit(1)
}

const databaseUrl =
    process.env.DATABASE_URL || 'postgres://ims:ims@localhost:5432/ims'
const databaseName = new URL(databaseUrl).pathname.replace(/^\//, '')
if (databaseName === 'ims_test') {
    console.error('Refusing to populate ims_test.')
    process.exit(1)
}
if (process.env.NODE_ENV === 'production' && !process.argv.includes('--force')) {
    console.error('Refusing to populate when NODE_ENV=production. Pass --force to override.')
    process.exit(1)
}

const bcrypt = require('bcrypt')
const { count, sql } = require('drizzle-orm')
const dayjs = require('../lib/clock')
const {
    pool,
    db,
    dbConnect,
    truncateAll,
    users,
    customers,
    vendors,
    products,
    variants,
    warehouses,
    warehouseStock,
    salesOrders,
    salesOrderLines,
    purchaseOrders,
    purchaseOrderLines,
    expenses,
    receivables,
} = require('../db')

const reset = process.argv.includes('--reset')
const CHUNK = 400

const COUNTS = {
    extraUsers: 24,
    customers: 400,
    vendors: 200,
    products: 800,
    warehouses: 12,
    salesOrders: 2000,
    purchaseOrders: 1500,
    expenses: 600,
    receivables: 600,
}

function pastUnix(maxDays) {
    return dayjs().subtract(maxDays, 'day').unix()
}

function money(value) {
    return Number(value.toFixed(2))
}

async function insertChunked(table, rows) {
    const inserted = []
    for (let index = 0; index < rows.length; index += CHUNK) {
        const chunk = rows.slice(index, index + CHUNK)
        inserted.push(...(await db.insert(table).values(chunk).returning()))
    }
    return inserted
}

async function writeProductStock(levels) {
    const entries = [...levels.entries()]
    for (let index = 0; index < entries.length; index += CHUNK) {
        const chunk = entries.slice(index, index + CHUNK)
        const values = sql.join(
            chunk.map(([id, stock]) => sql`(${id}::uuid, ${stock}::int)`),
            sql`, `
        )
        await db.execute(sql`
            UPDATE products AS t
            SET stock = v.stock
            FROM (VALUES ${values}) AS v(id, stock)
            WHERE t.id = v.id
        `)
    }
}

async function writeWarehouseStock(levels) {
    const entries = [...levels.entries()]
    for (let index = 0; index < entries.length; index += CHUNK) {
        const chunk = entries.slice(index, index + CHUNK)
        const values = sql.join(
            chunk.map(([key, stock]) => {
                const [warehouseId, productId] = key.split(':')
                return sql`(${warehouseId}::uuid, ${productId}::uuid, ${stock}::int)`
            }),
            sql`, `
        )
        await db.execute(sql`
            UPDATE warehouse_stock AS t
            SET stock = v.stock
            FROM (VALUES ${values}) AS v(warehouse_id, product_id, stock)
            WHERE t.warehouse_id = v.warehouse_id
                AND t.product_id = v.product_id
        `)
    }
}

async function main() {
    const { faker } = await import('@faker-js/faker')
    faker.seed(1869)

    await dbConnect()
    const [{ total }] = await db.select({ total: count() }).from(users)
    if (Number(total) > 0 && !reset) {
        console.error('Database already has users. Re-run with --reset to replace them.')
        process.exit(1)
    }
    if (reset) {
        console.info('Clearing existing rows.')
        await truncateAll()
    }

    const now = dayjs().unix()
    const sharedPassword = await bcrypt.hash('password', 10)

    console.info('Inserting users.')
    const userRows = [
        {
            email: 'admin@gmail.com',
            username: 'admin',
            firstName: 'Admin',
            lastName: 'User',
            password: sharedPassword,
            role: 'admin',
            archived: false,
        },
        {
            email: 'employee@gmail.com',
            username: 'employee',
            firstName: 'Employee',
            lastName: 'User',
            password: sharedPassword,
            role: 'employee',
            archived: false,
        },
        ...Array.from({ length: COUNTS.extraUsers }, (_, index) => {
            const firstName = faker.person.firstName()
            const lastName = faker.person.lastName()
            return {
                email: `user${index + 1}@example.com`,
                username: `user${index + 1}`,
                firstName,
                lastName,
                password: sharedPassword,
                role: index < 3 ? 'admin' : 'employee',
                archived: index > COUNTS.extraUsers - 3,
            }
        }),
    ]
    const createdUsers = await insertChunked(users, userRows)
    const admin = createdUsers[0]

    console.info('Inserting customers and vendors.')
    const createdCustomers = await insertChunked(
        customers,
        Array.from({ length: COUNTS.customers }, (_, index) => ({
            name: `${faker.person.fullName()} ${index + 1}`,
            phone: `+639${faker.string.numeric(9)}`,
            email: `customer${index + 1}@example.com`,
            address: faker.location.streetAddress(),
            createdAt: pastUnix(faker.number.int({ min: 0, max: 400 })),
            modifiedAt: now,
        }))
    )
    const createdVendors = await insertChunked(
        vendors,
        Array.from({ length: COUNTS.vendors }, (_, index) => ({
            name: `${faker.company.name()} ${index + 1}`,
            phone: `+639${faker.string.numeric(9)}`,
            email: `vendor${index + 1}@example.com`,
            address: faker.location.streetAddress(),
            remarks: faker.lorem.sentence(),
            archived: index % 25 === 0,
            createdAt: pastUnix(faker.number.int({ min: 0, max: 400 })),
            modifiedAt: now,
        }))
    )

    console.info('Inserting products, variants, and warehouses.')
    const createdProducts = await insertChunked(
        products,
        Array.from({ length: COUNTS.products }, (_, index) => {
            const costPrice = faker.number.float({ min: 8, max: 240, fractionDigits: 2 })
            return {
                name: faker.commerce.productName(),
                company: faker.company.name(),
                category: faker.commerce.department(),
                subCategory: faker.commerce.productAdjective(),
                sellingPrice: money(costPrice * faker.number.float({ min: 1.2, max: 1.8, fractionDigits: 2 })),
                costPrice,
                published: index % 8 !== 0,
                sku: `SKU-${String(index + 1).padStart(5, '0')}`,
                stock: 0,
                reorderPoint: faker.number.int({ min: 5, max: 40 }),
                archived: index % 30 === 0,
                modifiedBy: admin.id,
                createdAt: pastUnix(faker.number.int({ min: 30, max: 500 })),
                modifiedAt: now,
            }
        })
    )

    const catalog = createdProducts.map((product) => ({
        id: product.id,
        sellingPrice: product.sellingPrice,
        costPrice: product.costPrice,
        variants: [{ name: 'default', quantity: 1 }],
        warehouses: [],
    }))
    for (const product of catalog) {
        if (faker.number.int({ min: 1, max: 10 }) > 4) {
            product.variants.push({
                name: 'box',
                quantity: faker.helpers.arrayElement([6, 12, 24]),
            })
        }
    }
    await insertChunked(
        variants,
        catalog.flatMap((product) =>
            product.variants.map((variant) => ({
                name: variant.name,
                quantity: variant.quantity,
                productId: product.id,
                createdAt: now,
                modifiedAt: now,
            }))
        )
    )

    const createdWarehouses = await insertChunked(
        warehouses,
        Array.from({ length: COUNTS.warehouses }, (_, index) => ({
            name: `Warehouse ${index + 1} ${faker.location.city()}`,
            createdAt: now,
            modifiedAt: now,
        }))
    )
    const warehouseIds = createdWarehouses.map((warehouse) => warehouse.id)
    const stockRows = []
    const storeStock = new Map()
    const warehouseLevels = new Map()
    for (const product of catalog) {
        storeStock.set(product.id, faker.number.int({ min: 40, max: 180 }))
        const chosen = faker.helpers.arrayElements(warehouseIds, {
            min: 1,
            max: 3,
        })
        product.warehouses = chosen
        for (const warehouseId of chosen) {
            const level = faker.number.int({ min: 10, max: 80 })
            warehouseLevels.set(`${warehouseId}:${product.id}`, level)
            stockRows.push({ warehouseId, productId: product.id, stock: 0 })
        }
    }
    await insertChunked(warehouseStock, stockRows)

    function applyDelta(product, warehouseId, quantity, direction) {
        const amount = quantity * direction
        if (warehouseId) {
            const key = `${warehouseId}:${product.id}`
            warehouseLevels.set(key, (warehouseLevels.get(key) || 0) + amount)
            return
        }
        storeStock.set(product.id, (storeStock.get(product.id) || 0) + amount)
    }

    function buildOrders(count, people, priceKey, direction) {
        return Array.from({ length: count }, (_, index) => {
            const person = faker.helpers.arrayElement(people)
            const lineCount = faker.number.int({ min: 1, max: 4 })
            const lines = []
            let total = 0
            for (let position = 0; position < lineCount; position += 1) {
                const product = faker.helpers.arrayElement(catalog)
                const variant = faker.helpers.arrayElement(product.variants)
                const quantity = faker.number.int({ min: 1, max: 12 })
                const itemPrice = money(
                    product[priceKey] *
                        faker.number.float({ min: 0.9, max: 1.1, fractionDigits: 2 })
                )
                const totalPrice = money(quantity * variant.quantity * itemPrice)
                total += totalPrice
                const warehouseId =
                    product.warehouses.length === 0 || faker.number.int({ min: 1, max: 100 }) <= 45
                        ? null
                        : faker.helpers.arrayElement(product.warehouses)
                applyDelta(product, warehouseId, quantity * variant.quantity, direction)
                lines.push({
                    clientId: `line-${index + 1}-${position + 1}`,
                    productId: product.id,
                    quantity,
                    itemPrice,
                    totalPrice,
                    warehouseId,
                    variantName: variant.name,
                    variantQuantity: variant.quantity,
                    position,
                })
            }
            return {
                personId: person.id,
                total: money(total),
                remarks: index % 4 === 0 ? faker.lorem.sentence() : null,
                orderDate: pastUnix(faker.number.int({ min: 0, max: 364 })),
                invoiceNumber: `${priceKey === 'costPrice' ? 'PO' : 'SO'}-${String(index + 1).padStart(6, '0')}`,
                lines,
            }
        })
    }

    console.info('Inserting purchase orders.')
    const purchases = buildOrders(COUNTS.purchaseOrders, createdVendors, 'costPrice', 1)
    const purchaseHeaders = await insertChunked(
        purchaseOrders,
        purchases.map((order) => ({
            vendorId: order.personId,
            total: order.total,
            remarks: order.remarks,
            orderDate: order.orderDate,
            invoiceNumber: order.invoiceNumber,
            createdAt: order.orderDate,
            modifiedAt: now,
        }))
    )
    await insertChunked(
        purchaseOrderLines,
        purchases.flatMap((order, index) =>
            order.lines.map((line) => ({ ...line, orderId: purchaseHeaders[index].id }))
        )
    )

    console.info('Inserting sales orders.')
    const sales = buildOrders(COUNTS.salesOrders, createdCustomers, 'sellingPrice', -1)
    const salesHeaders = await insertChunked(
        salesOrders,
        sales.map((order) => ({
            customerId: order.personId,
            total: order.total,
            remarks: order.remarks,
            orderDate: order.orderDate,
            invoiceNumber: order.invoiceNumber,
            createdAt: order.orderDate,
            modifiedAt: now,
        }))
    )
    await insertChunked(
        salesOrderLines,
        sales.flatMap((order, index) =>
            order.lines.map((line) => ({ ...line, orderId: salesHeaders[index].id }))
        )
    )

    console.info('Writing stock levels from purchases and sales.')
    await writeProductStock(storeStock)
    await writeWarehouseStock(warehouseLevels)

    console.info('Inserting expenses and receivables.')
    const activeUsers = createdUsers.filter((user) => !user.archived)
    await insertChunked(
        expenses,
        Array.from({ length: COUNTS.expenses }, (_, index) => ({
            name: `${faker.commerce.productAdjective()} expense ${index + 1}`,
            amount: money(faker.number.float({ min: 20, max: 5000, fractionDigits: 2 })),
            date: pastUnix(faker.number.int({ min: 0, max: 364 })),
            description: faker.lorem.sentence(),
            userId: faker.helpers.arrayElement(activeUsers).id,
            createdAt: now,
            modifiedAt: now,
        }))
    )
    await insertChunked(
        receivables,
        Array.from({ length: COUNTS.receivables }, (_, index) => ({
            name: `${faker.person.lastName()} receivable ${index + 1}`,
            amount: money(faker.number.float({ min: 20, max: 8000, fractionDigits: 2 })),
            date: pastUnix(faker.number.int({ min: 0, max: 364 })),
            description: faker.lorem.sentence(),
            userId: faker.helpers.arrayElement(activeUsers).id,
            createdAt: now,
            modifiedAt: now,
        }))
    )

    console.info('Populated %s.', databaseName)
    console.info('Admin     admin@gmail.com       password')
    console.info('Employee  employee@gmail.com    password')
    console.info('Other users use the password "password".')
    console.info(
        '%d users, %d customers, %d vendors, %d products, %d warehouses, %d purchase orders, %d sales orders, %d expenses, %d receivables.',
        createdUsers.length,
        createdCustomers.length,
        createdVendors.length,
        createdProducts.length,
        createdWarehouses.length,
        purchases.length,
        sales.length,
        COUNTS.expenses,
        COUNTS.receivables
    )
}

main()
    .catch((error) => {
        console.error(error)
        process.exitCode = 1
    })
    .finally(() => pool.end())
