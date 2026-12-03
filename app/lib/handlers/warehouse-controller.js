const WarehousesModule = require('../modules/warehouses-module')
const { WarehouseView } = require('../views/warehouse-view')

module.exports.listWarehouses = async (req) => {
    const warehousesRes = await WarehousesModule.listWarehouses()

    if (warehousesRes[0] !== 200)
        return Response.json(warehousesRes[1], { status: warehousesRes[0] })

    // remove archived products from each warehouse
    const warehouses = warehousesRes[1].map((warehouse) => {
        warehouse.products = warehouse.products.filter(
            (product) => !product.source.archived
        )
        return warehouse
    })

    return Response.json({ warehouses: warehouses.map(WarehouseView) }, { status: 200 })
}

module.exports.getWarehouse = async (req) => {
    const warehouseRes = await WarehousesModule.getWarehouseById(
        req.params.warehouseId
    )

    if (warehouseRes[0] !== 200)
        return Response.json(warehouseRes[1], { status: warehouseRes[0] })

    return Response.json({ warehouse: WarehouseView(warehouseRes[1]) }, { status: 200 })
}

module.exports.createWarehouse = async (req) => {
    const doc = {
        name: req.body.name,
    }

    const warehouseRes = await WarehousesModule.createWarehouse(doc)
    if (warehouseRes[0] !== 201)
        return Response.json(warehouseRes[1], { status: warehouseRes[0] })

    return Response.json({ warehouse: WarehouseView(warehouseRes[1]) }, { status: 201 })
}

module.exports.updateWarehouse = async (req) => {
    const { warehouseId } = req.params
    const doc = {
        name: req.body.name,
    }

    const warehouseRes = await WarehousesModule.updateWarehouse(
        warehouseId,
        doc
    )

    if (warehouseRes[0] !== 200)
        return Response.json(warehouseRes[1], { status: warehouseRes[0] })

    return Response.json({ warehouse: WarehouseView(warehouseRes[1]) }, { status: 201 })
}

module.exports.deleteWarehouse = async (req) => {
    const { warehouseId } = req.params

    const getWarehouseRes = await WarehousesModule.getWarehouseById(warehouseId)
    if (getWarehouseRes[0] !== 200)
        return Response.json(getWarehouseRes[1], { status: getWarehouseRes[0] })

    const [status, data] = await WarehousesModule.deleteWarehouseById(
        warehouseId
    )
    if (status !== 200) return Response.json(data, { status: status })
    return Response.json({ message: 'Warehouse deleted.' }, { status: 200 })
}
