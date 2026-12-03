const path = require('path')
const { drizzle } = require('drizzle-orm/node-postgres')
const { migrate } = require('drizzle-orm/node-postgres/migrator')
const { Pool } = require('pg')
const schema = require('./db/schema.js')

const connectionString =
    process.env.DATABASE_URL ||
    (process.env.NODE_ENV === 'test'
        ? 'postgres://ims:ims@localhost:5432/ims_test'
        : 'postgres://ims:ims@localhost:5432/ims')

const globalForDb = globalThis
const pool = globalForDb.imsPool ?? new Pool({ connectionString })
globalForDb.imsPool = pool

const db = drizzle(pool, { schema })

function mapDbError(error) {
    const code = error?.code || error?.cause?.code
    if (code === '23505') return [409, { message: 'Duplicate found.' }]
    if (code === '23514') {
        return [400, { message: 'Validation failed', errors: {} }]
    }
    if (code === '23503' || code === '22P02') {
        return [404, { message: 'Not found.' }]
    }
    console.error(error)
    return [500, { message: 'Something went wrong.' }]
}

let migrating = null

async function dbConnect() {
    if (!migrating) {
        migrating = migrate(db, {
            migrationsFolder: path.join(process.cwd(), 'drizzle'),
        }).catch((error) => {
            migrating = null
            throw error
        })
    }
    await migrating
    await pool.query('select 1')
    return pool
}

async function truncateAll() {
    await pool.query(`
        TRUNCATE TABLE
            sales_order_lines,
            purchase_order_lines,
            sales_orders,
            purchase_orders,
            warehouse_stock,
            variants,
            expenses,
            receivables,
            products,
            warehouses,
            customers,
            vendors,
            users
        RESTART IDENTITY CASCADE
    `)
}

module.exports = {
    pool,
    db,
    mapDbError,
    dbConnect,
    truncateAll,
    ...schema,
}
