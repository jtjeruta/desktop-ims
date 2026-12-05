const { parseUuid } = require('./records')

function calculateProductTotals(products = []) {
    const [total, newProducts] = products.reduce(
        (acc, product) => {
            const totalPrice =
                (product.quantity || 0) *
                (Number(product.variant?.quantity ?? 1)) *
                (product.itemPrice || 0)
            acc[0] = acc[0] + totalPrice
            acc[1] = [...acc[1], { ...product, totalPrice }]
            return acc
        },
        [0, []]
    )
    return { total, products: newProducts }
}

function lineValues(line, index) {
    const product = parseUuid(line.product)
    const warehouse = parseUuid(line.warehouse)
    return {
        clientId: String(line.id ?? ''),
        productId: product.status === 'ok' ? product.id : null,
        quantity: Math.round(Number(line.quantity || 0)),
        itemPrice: Number(line.itemPrice || 0),
        totalPrice: Number(line.totalPrice || 0),
        warehouseId: warehouse.status === 'ok' ? warehouse.id : null,
        variantName: line.variant?.name ?? null,
        variantQuantity:
            line.variant?.quantity == null
                ? null
                : Number(line.variant.quantity),
        position: index,
    }
}

function validateLines(products) {
    if (!Array.isArray(products) || products.length === 0) {
        return [
            400,
            {
                message: 'Validation failed',
                errors: {
                    products: {
                        message: 'Path `products` must contain atleast 1.',
                    },
                },
            },
        ]
    }
    return null
}

module.exports = { calculateProductTotals, lineValues, validateLines }
