const mongoose = require('mongoose')
const ProductsModule = require('../modules/products-module')
const VariantsModule = require('../modules/variants-module')
const WarehousesModule = require('../modules/warehouses-module')
const { ProductsView, ProductView } = require('../views/product-view')

module.exports.createProduct = async (req) => {
    const productDoc = {
        sku: ProductsModule.generateSKU(),
        name: req.body.name,
        sellingPrice: req.body.sellingPrice,
        costPrice: req.body.costPrice,
        company: req.body.company,
        category: req.body.category,
        subCategory: req.body.subCategory,
        published: false,
        stock: req.body.stock,
        reorderPoint: req.body.reorderPoint,
        modifiedBy: req.con._id,
    }

    const duplicateProductRes = await ProductsModule.getProduct({
        $or: [{ name: productDoc.name }, { sku: productDoc.sku }],
        archived: false,
    })

    if (duplicateProductRes[0] !== 404)
        return Response.json({ message: 'Product already exists.' }, { status: 409 })

    const createProductRes = await ProductsModule.createProduct(productDoc)
    if (createProductRes[0] !== 201)
        return Response.json(createProductRes[1], { status: createProductRes[0] })

    // create default variant
    const variantDoc = {
        name: 'default',
        quantity: 1,
        product: createProductRes[1]._id,
    }
    const createVariantRes = await VariantsModule.createVariant(variantDoc)
    if (createVariantRes[0] !== 201)
        return Response.json(createVariantRes[1], { status: createVariantRes[0] })

    // Insert variant into product
    const updateProductRes = await ProductsModule.updateProduct(
        createProductRes[1]._id,
        {
            variants: [
                ...createProductRes[1].variants,
                createVariantRes[1]._id,
            ],
        }
    )
    if (updateProductRes[0] !== 200) {
        return Response.json(updateProductRes[1], { status: updateProductRes[0] })
    }

    // fetch product with populated variants
    const getProductRes = await ProductsModule.getProductById(
        createProductRes[1]._id
    )
    if (getProductRes[0] !== 200)
        return Response.json(getProductRes[1], { status: getProductRes[0] })

    return Response.json({ product: ProductView(getProductRes[1]) }, { status: 201 })
}

module.exports.getProduct = async (req) => {
    const [idRes, skuRes] = await Promise.all([
        ProductsModule.getProductById(req.params.productId),
        ProductsModule.getProduct({
            sku: req.params.productId,
            archived: false,
        }),
    ])

    if (idRes[0] !== 200 && skuRes[0] !== 200)
        return Response.json({ message: 'Product not found.' }, { status: 404 })
    if (idRes[0] === 200)
        return Response.json({ product: ProductView(idRes[1]) }, { status: 200 })
    return Response.json({ product: ProductView(skuRes[1]) }, { status: 200 })
}

module.exports.listProducts = async (req) => {
    const [status, data] = await ProductsModule.listProducts({
        archived: false,
    })

    if (status !== 200) return Response.json(data, { status: status })

    const products = ProductsView(data)
    return Response.json({ products }, { status: 200 })
}

module.exports.updateProduct = async (req) => {
    const session = await mongoose.startSession()
    session.startTransaction()

    const { productId } = req.params
    let updateDoc = [
        'name',
        'sellingPrice',
        'costPrice',
        'company',
        'category',
        'subCategory',
        'published',
        'reorderPoint',
    ].reduce((acc, key) => {
        if (req.body[key] !== undefined) acc[key] = req.body[key]
        return acc
    }, {})
    updateDoc.modifiedBy = req.con._id

    const duplicateProductRes = await ProductsModule.getProduct(
        {
            $or: [{ name: updateDoc.name }, { sku: updateDoc.sku }],
            archived: false,
            _id: { $ne: productId },
        },
        session
    )
    const warehousesRes = await WarehousesModule.listWarehouses(
        { 'products.source': productId },
        session
    )

    if (duplicateProductRes[0] !== 404) {
        await session.endSession()
        return Response.json({ message: 'Product already exists.' }, { status: 409 })
    }

    if (warehousesRes[0] !== 200) {
        await session.endSession()
        return Response.json(warehousesRes[1], { status: warehousesRes[0] })
    }

    const orgProductRes = await ProductsModule.getProductById(
        productId,
        session
    )
    if (orgProductRes[0] !== 200) {
        await session.endSession()
        return Response.json(orgProductRes[1], { status: orgProductRes[0] })
    }

    let newProductId = null
    if (
        (updateDoc.sellingPrice || updateDoc.costPrice) &&
        (orgProductRes[1].sellingPrice !== updateDoc.sellingPrice ||
            orgProductRes[1].costPrice !== updateDoc.costPrice)
    ) {
        const doc = { ...orgProductRes[1]._doc, ...updateDoc }
        delete doc._id
        const createProductRes = await ProductsModule.createProduct(
            doc,
            session
        )

        if (createProductRes[0] !== 201) {
            await session.endSession()
            return Response.json(createProductRes[1], { status: createProductRes[0] })
        }

        newProductId = createProductRes[1].id
        updateDoc = { archived: true }

        for (const wh of warehousesRes[1]) {
            const foundProduct = wh.products.find((p) => {
                const sourceId = (p.source?._id ?? p.source)?.toString()
                return sourceId === String(productId)
            })
            if (!foundProduct) continue
            await WarehousesModule.updateWarehouseProduct(
                wh.id,
                newProductId,
                foundProduct.stock,
                session
            )
        }
    }

    const updateProductRes = await ProductsModule.updateProduct(
        productId,
        updateDoc,
        session
    )
    if (updateProductRes[0] !== 200) {
        await session.endSession()
        return Response.json(updateProductRes[1], { status: updateProductRes[0] })
    }

    const getProductRes = await ProductsModule.getProductById(
        newProductId ?? productId,
        session
    )
    if (getProductRes[0] !== 200) {
        await session.endSession()
        return Response.json(getProductRes[1], { status: getProductRes[0] })
    }

    await session.commitTransaction()
    await session.endSession()

    return Response.json({ product: ProductView(getProductRes[1]) }, { status: 200 })
}

module.exports.deleteProduct = async (req) => {
    const { productId } = req.params
    const [status, data] = await ProductsModule.deleteProductById(productId)

    if (status !== 200) return Response.json(data, { status: status })
    return Response.json({ message: 'Product deleted.' }, { status: 200 })
}

module.exports.transferStock = async (req) => {
    const session = await mongoose.startSession()
    session.startTransaction()

    if (req.body.transferFrom === req.body.transferTo) {
        await session.endSession()
        return Response.json(
            {
                errors: {
                    transferTo: {
                        message: 'Source is same as destination.',
                    },
                },
            },
            { status: 400 }
        )
    }

    if ((req.body.amount ?? 0) <= 0) {
        await session.endSession()
        return Response.json(
            {
                errors: { amount: { message: 'Must be greater than 0.' } },
            },
            { status: 400 }
        )
    }

    const getTransferFromRes =
        req.body.transferFrom === 'store'
            ? await ProductsModule.getProductById(req.params.productId, session)
            : await WarehousesModule.getWarehouseById(
                  req.body.transferFrom,
                  session
              )
    const getTransferToRes =
        req.body.transferTo === 'store'
            ? await ProductsModule.getProductById(req.params.productId, session)
            : await WarehousesModule.getWarehouseById(
                  req.body.transferTo,
                  session
              )

    if (getTransferFromRes[0] !== 200) {
        await session.endSession()
        return Response.json(
            {
                errors: { transferFrom: { message: 'Source not found.' } },
            },
            { status: getTransferFromRes[0] }
        )
    }

    if (getTransferToRes[0] !== 200) {
        await session.endSession()
        return Response.json(
            {
                errors: { transferTo: { message: 'Destination not found.' } },
            },
            { status: getTransferToRes[0] }
        )
    }

    const transferFrom =
        req.body.transferFrom === 'store'
            ? getTransferFromRes[1]
            : getTransferFromRes[1].products?.find(
                  (product) =>
                      product.source._id.toString() === req.params.productId
              )

    const transferTo =
        req.body.transferTo === 'store'
            ? getTransferToRes[1]
            : getTransferToRes[1].products?.find(
                  (product) =>
                      product.source._id.toString() === req.params.productId
              )

    // transferFrom is nullish if warehouse -> warehouse and product id is bad
    if (!transferFrom) {
        await session.endSession()
        return Response.json(
            {
                message: 'No product found in Warehouse.',
            },
            { status: 404 }
        )
    }

    if (transferFrom.stock < req.body.amount) {
        await session.endSession()
        return Response.json(
            {
                message: 'Transfer amount is greater than stored quantity.',
                errors: {
                    amount: { message: 'Must be less than stored quantity.' },
                },
            },
            { status: 400 }
        )
    }

    const newTransferFromStock = (transferFrom.stock ?? 0) - req.body.amount
    const newTransferToStock = (transferTo?.stock ?? 0) + req.body.amount

    const updateFromRes =
        req.body.transferFrom === 'store'
            ? await ProductsModule.updateProduct(
                  req.params.productId,
                  { stock: newTransferFromStock },
                  session
              )
            : await WarehousesModule.updateWarehouseProduct(
                  req.body.transferFrom,
                  req.params.productId,
                  newTransferFromStock,
                  session
              )
    const updateToRes =
        req.body.transferTo === 'store'
            ? await ProductsModule.updateProduct(
                  req.params.productId,
                  { stock: newTransferToStock },
                  session
              )
            : await WarehousesModule.updateWarehouseProduct(
                  req.body.transferTo,
                  req.params.productId,
                  newTransferToStock,
                  session
              )
    const updateStockRes = [updateFromRes, updateToRes]

    const failedUpdateStockRes = updateStockRes.find(
        (result) => result[0] !== 200
    )

    if (failedUpdateStockRes) {
        await session.endSession()
        return Response.json(failedUpdateStockRes[1], { status: failedUpdateStockRes[0] })
    }

    const updatedProduct = await ProductsModule.getProductById(
        req.params.productId,
        session
    )

    if (updatedProduct[0] !== 200) {
        await session.endSession()
        return Response.json(updatedProduct[1], { status: updatedProduct[0] })
    }

    await session.commitTransaction()
    await session.endSession()
    return Response.json({ product: ProductView(updatedProduct[1]) }, { status: 200 })
}
