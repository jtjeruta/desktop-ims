const dayjs = require('../clock')
const ProductsModule = require('../modules/products-module')
const VariantsModule = require('../modules/variants-module')
const WarehousesModule = require('../modules/warehouses-module')
const { ProductsView, ProductView } = require('../views/product-view')
const { transaction } = require('../transaction')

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
        modifiedBy: req.con.id,
    }

    const duplicateProductRes = await ProductsModule.findActiveByNameOrSku({
        name: productDoc.name,
        sku: productDoc.sku,
    })

    if (duplicateProductRes[0] !== 404)
        return Response.json({ message: 'Product already exists.' }, { status: 409 })

    const result = await transaction(async (tx) => {
        const createProductRes = await ProductsModule.createProduct(productDoc, tx)
        if (createProductRes[0] !== 201) return createProductRes

        const createVariantRes = await VariantsModule.createVariant(
            {
                name: 'default',
                quantity: 1,
                product: createProductRes[1].id,
            },
            tx
        )
        if (createVariantRes[0] !== 201) return createVariantRes
        return ProductsModule.getProductById(createProductRes[1].id, tx)
    })

    if (result[0] !== 200) return Response.json(result[1], { status: result[0] })
    return Response.json({ product: ProductView(result[1]) }, { status: 201 })
}

module.exports.getProduct = async (req) => {
    const [idRes, skuRes] = await Promise.all([
        ProductsModule.getProductById(req.params.productId),
        ProductsModule.getProductBySku(req.params.productId),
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
    updateDoc.modifiedBy = req.con.id

    const result = await transaction(async (tx) => {
        const duplicateProductRes = await ProductsModule.findActiveByNameOrSku(
            {
                name: updateDoc.name,
                sku: updateDoc.sku,
                excludeId: productId,
            },
            tx
        )
        if (duplicateProductRes[0] === 200) {
            return [409, { message: 'Product already exists.' }]
        }
        if (duplicateProductRes[0] !== 404) return duplicateProductRes

        const orgProductRes = await ProductsModule.getProductById(productId, tx)
        if (orgProductRes[0] !== 200) return orgProductRes
        const original = orgProductRes[1]

        const priceChanged =
            (updateDoc.sellingPrice || updateDoc.costPrice) &&
            (original.sellingPrice !== updateDoc.sellingPrice ||
                original.costPrice !== updateDoc.costPrice)

        let targetId = productId
        if (priceChanged) {
            const created = await ProductsModule.createProduct(
                {
                    name: updateDoc.name ?? original.name,
                    company: updateDoc.company ?? original.company,
                    category: updateDoc.category ?? original.category,
                    subCategory: updateDoc.subCategory ?? original.subCategory,
                    sellingPrice: updateDoc.sellingPrice ?? original.sellingPrice,
                    costPrice: updateDoc.costPrice ?? original.costPrice,
                    published:
                        updateDoc.published === undefined
                            ? original.published
                            : updateDoc.published,
                    sku: original.sku,
                    stock: original.stock,
                    createdAt: Math.max(dayjs().unix(), (original.createdAt || 0) + 1),
                    reorderPoint: updateDoc.reorderPoint ?? original.reorderPoint,
                    archived: false,
                    modifiedBy: req.con.id,
                },
                tx
            )
            if (created[0] !== 201) return created
            targetId = created[1].id
            const copied = await ProductsModule.copyVariants(
                productId,
                targetId,
                tx
            )
            if (copied[0] !== 200) return copied

            const warehousesRes = await WarehousesModule.listWarehouses(
                { productId },
                tx
            )
            if (warehousesRes[0] !== 200) return warehousesRes
            for (const warehouse of warehousesRes[1]) {
                const foundProduct = warehouse.products.find(
                    (entry) => String(entry.source?.id) === String(productId)
                )
                if (!foundProduct) continue
                const stockRes = await WarehousesModule.updateWarehouseProduct(
                    warehouse.id,
                    targetId,
                    foundProduct.stock,
                    tx
                )
                if (stockRes[0] !== 200) return stockRes
            }

            const archived = await ProductsModule.updateProduct(
                productId,
                { archived: true },
                tx
            )
            if (archived[0] !== 200) return archived
        } else {
            const updateProductRes = await ProductsModule.updateProduct(
                productId,
                updateDoc,
                tx
            )
            if (updateProductRes[0] !== 200) return updateProductRes
        }

        return ProductsModule.getProductById(targetId, tx)
    })

    if (result[0] !== 200) return Response.json(result[1], { status: result[0] })
    return Response.json({ product: ProductView(result[1]) }, { status: 200 })
}

module.exports.deleteProduct = async (req) => {
    const { productId } = req.params
    const [status, data] = await ProductsModule.deleteProductById(productId)

    if (status !== 200) return Response.json(data, { status: status })
    return Response.json({ message: 'Product deleted.' }, { status: 200 })
}

module.exports.transferStock = async (req) => {
    const result = await transaction(async (tx) => {
        if (req.body.transferFrom === req.body.transferTo) {
            return [
                400,
                {
                    errors: {
                        transferTo: { message: 'Source is same as destination.' },
                    },
                },
            ]
        }

        if ((req.body.amount ?? 0) <= 0) {
            return [
                400,
                { errors: { amount: { message: 'Must be greater than 0.' } } },
            ]
        }

        const getTransferFromRes =
            req.body.transferFrom === 'store'
                ? await ProductsModule.getProductById(req.params.productId, tx)
                : await WarehousesModule.getWarehouseById(req.body.transferFrom, tx)
        const getTransferToRes =
            req.body.transferTo === 'store'
                ? await ProductsModule.getProductById(req.params.productId, tx)
                : await WarehousesModule.getWarehouseById(req.body.transferTo, tx)

        if (getTransferFromRes[0] !== 200) {
            return [
                getTransferFromRes[0],
                { errors: { transferFrom: { message: 'Source not found.' } } },
            ]
        }

        if (getTransferToRes[0] !== 200) {
            return [
                getTransferToRes[0],
                { errors: { transferTo: { message: 'Destination not found.' } } },
            ]
        }

        const transferFrom =
            req.body.transferFrom === 'store'
                ? getTransferFromRes[1]
                : getTransferFromRes[1].products?.find(
                      (product) =>
                          String(product.source.id) === String(req.params.productId)
                  )

        const transferTo =
            req.body.transferTo === 'store'
                ? getTransferToRes[1]
                : getTransferToRes[1].products?.find(
                      (product) =>
                          String(product.source.id) === String(req.params.productId)
                  )

        if (!transferFrom) {
            return [404, { message: 'No product found in Warehouse.' }]
        }

        if (transferFrom.stock < req.body.amount) {
            return [
                400,
                {
                    message: 'Transfer amount is greater than stored quantity.',
                    errors: {
                        amount: { message: 'Must be less than stored quantity.' },
                    },
                },
            ]
        }

        const newTransferFromStock = (transferFrom.stock ?? 0) - req.body.amount
        const newTransferToStock = (transferTo?.stock ?? 0) + req.body.amount

        const updateFromRes =
            req.body.transferFrom === 'store'
                ? await ProductsModule.updateProduct(
                      req.params.productId,
                      { stock: newTransferFromStock },
                      tx
                  )
                : await WarehousesModule.updateWarehouseProduct(
                      req.body.transferFrom,
                      req.params.productId,
                      newTransferFromStock,
                      tx
                  )
        const updateToRes =
            req.body.transferTo === 'store'
                ? await ProductsModule.updateProduct(
                      req.params.productId,
                      { stock: newTransferToStock },
                      tx
                  )
                : await WarehousesModule.updateWarehouseProduct(
                      req.body.transferTo,
                      req.params.productId,
                      newTransferToStock,
                      tx
                  )

        const failedUpdateStockRes = [updateFromRes, updateToRes].find(
            (entry) => entry[0] !== 200
        )
        if (failedUpdateStockRes) return failedUpdateStockRes

        return ProductsModule.getProductById(req.params.productId, tx)
    })

    if (result[0] !== 200) return Response.json(result[1], { status: result[0] })
    return Response.json({ product: ProductView(result[1]) }, { status: 200 })
}
