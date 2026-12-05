const crypto = require('crypto')
const dayjs = require('../clock')
const { and, eq, ne, or, sql } = require('drizzle-orm')
const { db, mapDbError, products, variants } = require('../../db')
const {
    idError,
    parseUuid,
    shape,
    uuidOrNull,
    validationError,
    required,
    minNumber,
} = require('../records')

const productWith = { variants: true }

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

function validateProduct(data, creating) {
    const errors = {}
    if (creating || data.name !== undefined) required(errors, 'name', data.name)
    if (creating || data.published !== undefined) {
        if (typeof data.published !== 'boolean') {
            errors.published = { message: 'Path `published` is required.' }
        }
    }
    if (creating && (data.sellingPrice === undefined || data.sellingPrice === null)) {
        required(errors, 'sellingPrice', data.sellingPrice)
    } else {
        minNumber(
            errors,
            'sellingPrice',
            data.sellingPrice,
            'path selling price can not be less than 0.'
        )
    }
    if (creating && (data.costPrice === undefined || data.costPrice === null)) {
        required(errors, 'costPrice', data.costPrice)
    } else {
        minNumber(
            errors,
            'costPrice',
            data.costPrice,
            'path cost price can not be less than 0.'
        )
    }
    if (creating && (data.reorderPoint === undefined || data.reorderPoint === null)) {
        required(errors, 'reorderPoint', data.reorderPoint)
    } else {
        minNumber(
            errors,
            'reorderPoint',
            data.reorderPoint,
            'path reorder point can not be less than 0.'
        )
    }
    if (creating) {
        required(errors, 'sku', data.sku)
        if (data.stock === undefined || data.stock === null) {
            required(errors, 'stock', data.stock)
        }
    }
    return validationError(errors)
}

function productValues(data) {
    return {
        name: data.name,
        company: data.company ?? null,
        category: data.category ?? null,
        subCategory: data.subCategory ?? null,
        sellingPrice: data.sellingPrice,
        costPrice: data.costPrice,
        published: data.published,
        sku: data.sku,
        stock: Math.round(Number(data.stock)),
        reorderPoint: Math.round(Number(data.reorderPoint)),
        archived: data.archived === true,
        modifiedBy: uuidOrNull(data.modifiedBy),
        createdAt: Number.isFinite(data.createdAt) ? data.createdAt : now(),
        modifiedAt: now(),
    }
}

module.exports.createProduct = async (data, tx) => {
    const invalid = validateProduct(data, true)
    if (invalid) return invalid
    try {
        const [created] = await exec(tx)
            .insert(products)
            .values(productValues(data))
            .returning()
        return [201, { ...shape(created), variants: [] }]
    } catch (error) {
        console.error('Failed to create product: ', error)
        return mapDbError(error)
    }
}

module.exports.listProducts = async ({ archived } = {}, tx) => {
    try {
        const rows = await exec(tx).query.products.findMany({
            where:
                typeof archived === 'boolean'
                    ? eq(products.archived, archived)
                    : undefined,
            with: productWith,
        })
        return [200, rows.map(shapeProduct)]
    } catch (error) {
        console.error('Failed to list products: ', error)
        return mapDbError(error)
    }
}

module.exports.getProductById = async (id, tx) => {
    const parsed = parseUuid(id)
    if (parsed.status !== 'ok') return idError(parsed, 'Product not found.')
    try {
        const product = await exec(tx).query.products.findFirst({
            where: eq(products.id, parsed.id),
            with: productWith,
        })
        if (!product) return [404, { message: 'Product not found.' }]
        return [200, shapeProduct(product)]
    } catch (error) {
        console.error('Failed to find product by id: ', error)
        return mapDbError(error)
    }
}

module.exports.getProductBySku = async (sku, tx) => {
    if (typeof sku !== 'string' || !sku) {
        return [404, { message: 'Product not found.' }]
    }
    try {
        const product = await exec(tx).query.products.findFirst({
            where: and(eq(products.sku, sku), eq(products.archived, false)),
            with: productWith,
        })
        if (!product) return [404, { message: 'Product not found.' }]
        return [200, shapeProduct(product)]
    } catch (error) {
        console.error('Failed to find product: ', error)
        return mapDbError(error)
    }
}

module.exports.findActiveByNameOrSku = async ({ name, sku, excludeId }, tx) => {
    const parts = []
    if (typeof name === 'string' && name) parts.push(eq(products.name, name))
    if (typeof sku === 'string' && sku) parts.push(eq(products.sku, sku))
    if (parts.length === 0) return [404, { message: 'Product not found.' }]

    const filters = [eq(products.archived, false), or(...parts)]
    const parsed = parseUuid(excludeId)
    if (parsed.status === 'ok') filters.push(ne(products.id, parsed.id))

    try {
        const product = await exec(tx).query.products.findFirst({
            where: and(...filters),
            with: productWith,
        })
        if (!product) return [404, { message: 'Product not found.' }]
        return [200, shapeProduct(product)]
    } catch (error) {
        console.error('Failed to find product: ', error)
        return mapDbError(error)
    }
}

const UPDATE_FIELDS = [
    'name',
    'company',
    'category',
    'subCategory',
    'sellingPrice',
    'costPrice',
    'published',
    'reorderPoint',
    'stock',
    'archived',
    'sku',
]

module.exports.updateProduct = async (id, data, tx) => {
    const parsed = parseUuid(id)
    if (parsed.status !== 'ok') return idError(parsed, 'Product not found.')
    const invalid = validateProduct(data, false)
    if (invalid) return invalid

    const patch = { modifiedAt: now() }
    for (const key of UPDATE_FIELDS) {
        if (data[key] !== undefined) patch[key] = data[key]
    }
    if (data.stock !== undefined) patch.stock = Math.round(Number(data.stock))
    if (data.reorderPoint !== undefined) {
        patch.reorderPoint = Math.round(Number(data.reorderPoint))
    }
    if (data.modifiedBy !== undefined) patch.modifiedBy = uuidOrNull(data.modifiedBy)

    try {
        const [updated] = await exec(tx)
            .update(products)
            .set(patch)
            .where(eq(products.id, parsed.id))
            .returning()
        if (!updated) return [404, { message: 'Product not found.' }]
        return this.getProductById(parsed.id, tx)
    } catch (error) {
        console.error('Failed to update product: ', error)
        return mapDbError(error)
    }
}

module.exports.adjustProductStock = async (id, delta, tx) => {
    const parsed = parseUuid(id)
    if (parsed.status !== 'ok') return idError(parsed, 'Product not found.')
    const amount = Math.round(Number(delta))
    if (!Number.isFinite(amount)) {
        return [400, { message: 'Invalid stock change.' }]
    }
    try {
        const [updated] = await exec(tx)
            .update(products)
            .set({
                stock: sql`${products.stock} + ${amount}`,
                modifiedAt: now(),
            })
            .where(eq(products.id, parsed.id))
            .returning()
        if (!updated) return [404, { message: 'Product not found.' }]
        return [200, shape(updated)]
    } catch (error) {
        console.error('Failed to update product: ', error)
        return mapDbError(error)
    }
}

module.exports.copyVariants = async (fromId, toId, tx) => {
    const source = parseUuid(fromId)
    const target = parseUuid(toId)
    if (source.status !== 'ok' || target.status !== 'ok') return [200]
    const rows = await exec(tx)
        .select()
        .from(variants)
        .where(eq(variants.productId, source.id))
    if (rows.length === 0) return [200]
    await exec(tx)
        .insert(variants)
        .values(
            rows.map((row) => ({
                name: row.name,
                quantity: row.quantity,
                productId: target.id,
                createdAt: row.createdAt,
                modifiedAt: now(),
            }))
        )
    return [200]
}

module.exports.generateSKU = () => {
    return crypto.randomBytes(4).toString('hex').toUpperCase()
}

module.exports.deleteProductById = async (id, tx) => {
    const parsed = parseUuid(id)
    if (parsed.status !== 'ok') return [404, { message: 'Not found.' }]
    try {
        await exec(tx).delete(products).where(eq(products.id, parsed.id))
        return [200]
    } catch (error) {
        console.error('Failed to delete product: ', error)
        return mapDbError(error)
    }
}
