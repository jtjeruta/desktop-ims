const dayjs = require('../clock')
const { eq } = require('drizzle-orm')
const { db, mapDbError, variants } = require('../../db')
const {
    idError,
    parseUuid,
    shape,
    validationError,
    required,
    minNumber,
} = require('../records')

function exec(tx) {
    return tx ?? db
}

function now() {
    return dayjs().unix()
}

function validateVariant(data) {
    const errors = {}
    required(errors, 'name', data.name)
    if (data.quantity === undefined || data.quantity === null || data.quantity === '') {
        required(errors, 'quantity', data.quantity)
    } else {
        minNumber(errors, 'quantity', data.quantity, 'Path `quantity` can not be less than 0.')
    }
    const product = parseUuid(data.product)
    if (product.status !== 'ok') required(errors, 'product', null)
    return validationError(errors)
}

module.exports.listVariants = async (tx) => {
    try {
        const rows = await exec(tx).query.variants.findMany()
        return [200, rows.map((row) => ({ ...shape(row), product: row.productId }))]
    } catch (error) {
        console.error('Failed to get variants: ', error)
        return mapDbError(error)
    }
}

module.exports.createVariant = async (data, tx) => {
    const invalid = validateVariant(data)
    if (invalid) return invalid
    const product = parseUuid(data.product)
    try {
        const [created] = await exec(tx)
            .insert(variants)
            .values({
                name: data.name,
                quantity: data.quantity,
                productId: product.id,
                createdAt: now(),
                modifiedAt: now(),
            })
            .returning()
        return [201, { ...shape(created), product: created.productId }]
    } catch (error) {
        console.error('Failed to create variant: ', error)
        return mapDbError(error)
    }
}

module.exports.getVariantById = async (id, tx) => {
    const parsed = parseUuid(id)
    if (parsed.status !== 'ok') return idError(parsed, 'Variant not found.')
    try {
        const variant = await exec(tx).query.variants.findFirst({
            where: eq(variants.id, parsed.id),
        })
        if (!variant) return [404, { message: 'Variant not found.' }]
        return [200, { ...shape(variant), product: variant.productId }]
    } catch (error) {
        console.error('Failed to get variant by id: ', error)
        return mapDbError(error)
    }
}

module.exports.deleteVariantById = async (id, tx) => {
    const parsed = parseUuid(id)
    if (parsed.status !== 'ok') return [404, { message: 'Not found.' }]
    try {
        await exec(tx).delete(variants).where(eq(variants.id, parsed.id))
        return [200]
    } catch (error) {
        console.error('Failed to delete variant by id: ', error)
        return mapDbError(error)
    }
}
