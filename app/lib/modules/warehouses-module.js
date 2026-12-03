const dayjs = require('../clock')
const { and, eq, inArray, sql } = require('drizzle-orm')
const { db, mapDbError, warehouses, warehouseStock } = require('../../db')
const {
    idError,
    parseUuid,
    shape,
    validationError,
    required,
} = require('../records')

const warehouseWith = {
    stock: { with: { product: { with: { variants: true } } } },
}

function exec(tx) {
    return tx ?? db
}

function now() {
    return dayjs().unix()
}

function shapeProduct(row) {
    if (!row) return row
    return {
        ...shape(row),
        variants: (row.variants || []).map((variant) => ({
            ...shape(variant),
            product: variant.productId,
        })),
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

module.exports.createWarehouse = async (data, tx) => {
    const errors = {}
    required(errors, 'name', data.name)
    const invalid = validationError(errors)
    if (invalid) return invalid

    try {
        const [created] = await exec(tx)
            .insert(warehouses)
            .values({
                name: data.name,
                createdAt: now(),
                modifiedAt: now(),
            })
            .returning()

        const stockRows = Array.isArray(data.products) ? data.products : []
        const values = stockRows
            .map((entry) => {
                const productId = parseUuid(entry.source ?? entry.product)
                if (productId.status !== 'ok') return null
                return {
                    warehouseId: created.id,
                    productId: productId.id,
                    stock: Math.round(Number(entry.stock ?? 0)),
                }
            })
            .filter(Boolean)
        if (values.length > 0) {
            await exec(tx).insert(warehouseStock).values(values)
        }
        return this.getWarehouseById(created.id, tx).then((result) => {
            if (result[0] !== 200) return result
            return [201, result[1]]
        })
    } catch (error) {
        console.error('Failed to create warehouse: ', error)
        return mapDbError(error)
    }
}

module.exports.updateWarehouse = async (id, data, tx) => {
    const parsed = parseUuid(id)
    if (parsed.status !== 'ok') return idError(parsed, 'Warehouse not found.')
    const errors = {}
    if (data.name !== undefined) required(errors, 'name', data.name)
    const invalid = validationError(errors)
    if (invalid) return invalid

    try {
        const [updated] = await exec(tx)
            .update(warehouses)
            .set({
                ...(data.name !== undefined ? { name: data.name } : {}),
                modifiedAt: now(),
            })
            .where(eq(warehouses.id, parsed.id))
            .returning()
        if (!updated) return [404, { message: 'Warehouse not found.' }]
        return this.getWarehouseById(parsed.id, tx)
    } catch (error) {
        console.error('Failed to update warehouse: ', error)
        return mapDbError(error)
    }
}

module.exports.updateWarehouseProduct = async (
    warehouseId,
    productId,
    stock,
    tx
) => {
    const warehouse = parseUuid(warehouseId)
    const product = parseUuid(productId)
    if (warehouse.status !== 'ok') return idError(warehouse, 'Warehouse not found.')
    if (product.status !== 'ok') return idError(product, 'Product not found.')
    const amount = Math.round(Number(stock))
    if (!Number.isFinite(amount)) {
        return [400, { message: 'Invalid stock change.' }]
    }

    try {
        await exec(tx)
            .insert(warehouseStock)
            .values({
                warehouseId: warehouse.id,
                productId: product.id,
                stock: amount,
            })
            .onConflictDoUpdate({
                target: [warehouseStock.warehouseId, warehouseStock.productId],
                set: { stock: amount },
            })
        return this.getWarehouseById(warehouse.id, tx)
    } catch (error) {
        console.error('Failed to update warehouse product: ', error)
        return mapDbError(error)
    }
}

module.exports.adjustWarehouseStock = async (warehouseId, productId, delta, tx) => {
    const warehouse = parseUuid(warehouseId)
    const product = parseUuid(productId)
    if (warehouse.status !== 'ok') return idError(warehouse, 'Warehouse not found.')
    if (product.status !== 'ok') return idError(product, 'Product not found.')
    const amount = Math.round(Number(delta))
    if (!Number.isFinite(amount)) {
        return [400, { message: 'Invalid stock change.' }]
    }

    try {
        const existing = await exec(tx)
            .select()
            .from(warehouseStock)
            .where(
                and(
                    eq(warehouseStock.warehouseId, warehouse.id),
                    eq(warehouseStock.productId, product.id)
                )
            )
            .for('update')

        if (existing.length === 0) {
            await exec(tx).insert(warehouseStock).values({
                warehouseId: warehouse.id,
                productId: product.id,
                stock: amount,
            })
        } else {
            await exec(tx)
                .update(warehouseStock)
                .set({ stock: sql`${warehouseStock.stock} + ${amount}` })
                .where(
                    and(
                        eq(warehouseStock.warehouseId, warehouse.id),
                        eq(warehouseStock.productId, product.id)
                    )
                )
        }
        return this.getWarehouseById(warehouse.id, tx)
    } catch (error) {
        console.error('Failed to update warehouse product: ', error)
        return mapDbError(error)
    }
}

module.exports.getWarehouseById = async (id, tx) => {
    const parsed = parseUuid(id)
    if (parsed.status !== 'ok') return idError(parsed, 'Warehouse not found.')
    try {
        const warehouse = await exec(tx).query.warehouses.findFirst({
            where: eq(warehouses.id, parsed.id),
            with: warehouseWith,
        })
        if (!warehouse) return [404, { message: 'Warehouse not found.' }]
        return [200, shapeWarehouse(warehouse)]
    } catch (error) {
        console.error('Failed to get warehouse by id: ', error)
        return mapDbError(error)
    }
}

module.exports.listWarehouses = async ({ productId } = {}, tx) => {
    try {
        const parsed = parseUuid(productId)
        let where
        if (parsed.status === 'ok') {
            const matches = await exec(tx)
                .select({ warehouseId: warehouseStock.warehouseId })
                .from(warehouseStock)
                .where(eq(warehouseStock.productId, parsed.id))
            const ids = matches.map((match) => match.warehouseId)
            if (ids.length === 0) return [200, []]
            where = inArray(warehouses.id, ids)
        }
        const rows = await exec(tx).query.warehouses.findMany({
            where,
            with: warehouseWith,
        })
        return [200, rows.map(shapeWarehouse)]
    } catch (error) {
        console.error('Failed to get warehouses: ', error)
        return mapDbError(error)
    }
}

module.exports.deleteWarehouseById = async (id, tx) => {
    const parsed = parseUuid(id)
    if (parsed.status !== 'ok') return [404, { message: 'Not found.' }]
    try {
        await exec(tx).delete(warehouses).where(eq(warehouses.id, parsed.id))
        return [200]
    } catch (error) {
        console.error('Failed to delete warehouse by id: ', error)
        return mapDbError(error)
    }
}
