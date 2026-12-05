module.exports.VariantView = (variantDocument) => {
    return {
        id: variantDocument.id,
        name: variantDocument.name,
        quantity: variantDocument.quantity,
    }
}
