const VariantsModule = require('../modules/variants-module')
const ProductsModule = require('../modules/products-module')
const { VariantView } = require('../views/variant-view')

module.exports.createVariant = async (req) => {
    const doc = {
        name: req.body.name,
        quantity: req.body.quantity,
        product: req.params.productId,
    }

    const productRes = await ProductsModule.getProductById(doc.product)

    if (!productRes[0] === 200) {
        return Response.json(productRes[1], { status: productRes[0] })
    }

    const variantRes = await VariantsModule.createVariant(doc)
    if (variantRes[0] !== 201)
        return Response.json(variantRes[1], { status: variantRes[0] })

    const updateProductRes = await ProductsModule.updateProduct(doc.product, {
        variants: [...productRes[1].variants, variantRes[1]._id],
    })

    if (!updateProductRes[0] === 200) {
        return Response.json(updateProductRes[1], { status: updateProductRes[0] })
    }

    return Response.json({ variant: VariantView(variantRes[1]) }, { status: 201 })
}

module.exports.deleteVariant = async (req) => {
    const { variantId } = req.params

    const getVariantRes = await VariantsModule.getVariantById(variantId)
    if (getVariantRes[0] !== 200)
        return Response.json(getVariantRes[1], { status: getVariantRes[0] })

    // Check if product has more than one variants
    const getProductRes = await ProductsModule.getProduct({
        archived: false,
        variants: getVariantRes[1]._id,
    })
    if (getProductRes[0] !== 200)
        return Response.json(getProductRes[1], { status: getProductRes[0] })

    if (getProductRes[1].variants.length <= 1) {
        return Response.json({ message: 'Product must contain atleast 1 unit/variant.' }, { status: 403 })
    }

    const [status, data] = await VariantsModule.deleteVariantById(variantId)
    if (status !== 200) return Response.json(data, { status: status })
    return Response.json({ message: 'Variant deleted.' }, { status: 200 })
}
