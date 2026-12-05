const dayjs = require('../clock')
const SalesOrderModule = require('../modules/sales-orders-module')
const PurchaseOrderModule = require('../modules/purchase-orders-module')
const ProductModule = require('../modules/products-module')
const WarehouseModule = require('../modules/warehouses-module')
const ExpenseModule = require('../modules/expenses-module')
const ReceivableModule = require('../modules/receivables-module')

module.exports.getTotalProductSales = async (req) => {
    const range = dateRangeOrError(req.query)
    if (range instanceof Response) return range
    const { startDate, endDate } = range

    const salesOrdersRes = await SalesOrderModule.listSalesOrders({
        startDate,
        endDate,
    })

    if (salesOrdersRes[0] !== 200) {
        return Response.json(salesOrdersRes[1], { status: salesOrdersRes[0] })
    }

    const total = salesOrdersRes[1].reduce((acc, order) => acc + order.total, 0)
    return Response.json({ totalSales: total }, { status: 200 })
}

module.exports.getTotalProductPurchases = async (req) => {
    const range = dateRangeOrError(req.query)
    if (range instanceof Response) return range
    const { startDate, endDate } = range

    const purchaseOrdersRes = await PurchaseOrderModule.listPurchaseOrders({
        startDate,
        endDate,
    })

    if (purchaseOrdersRes[0] !== 200) {
        return Response.json(purchaseOrdersRes[1], { status: purchaseOrdersRes[0] })
    }

    const total = purchaseOrdersRes[1].reduce(
        (acc, order) => acc + order.total,
        0
    )
    return Response.json({ totalPurchases: total }, { status: 200 })
}

module.exports.getTotalExpenses = async (req) => {
    const range = dateRangeOrError(req.query)
    if (range instanceof Response) return range
    const { startDate, endDate } = range

    const expensesRes = await ExpenseModule.listExpenses({
        startDate,
        endDate,
    })

    if (expensesRes[0] !== 200) {
        return Response.json(expensesRes[1], { status: expensesRes[0] })
    }

    const total = expensesRes[1].reduce(
        (acc, expense) => acc + expense.amount,
        0
    )
    return Response.json({ totalExpenses: total }, { status: 200 })
}

const getDateRangeFromQuery = (query) => {
    const startDate =
        query.startDate == null
            ? dayjs().startOf('month').unix()
            : Number(query.startDate)
    const endDate =
        query.endDate == null ? dayjs().endOf('day').unix() : Number(query.endDate)
    if (!Number.isFinite(startDate) || !Number.isFinite(endDate)) return null
    return { startDate, endDate }
}

const dateRangeOrError = (query) => {
    const range = getDateRangeFromQuery(query)
    if (!range) {
        return Response.json({ message: 'Invalid date range.' }, { status: 400 })
    }
    return range
}

module.exports.listProductPurchaseReports = async (req) => {
    try {
        const range = dateRangeOrError(req.query)
        if (range instanceof Response) return range
        const { startDate, endDate } = range

        const [purchaseOrdersRes, productsRes, warehousesRes] =
            await Promise.all([
                PurchaseOrderModule.listPurchaseOrders({
                    startDate,
                    endDate,
                }),
                ProductModule.listProducts(),
                WarehouseModule.listWarehouses(),
            ])

        if (purchaseOrdersRes[0] !== 200) {
            return Response.json(purchaseOrdersRes[1], { status: purchaseOrdersRes[0] })
        }

        if (productsRes[0] !== 200) {
            return Response.json(productsRes[1], { status: productsRes[0] })
        }

        if (warehousesRes[0] !== 200) {
            return Response.json(warehousesRes[1], { status: warehousesRes[0] })
        }

        const purchaseReports = purchaseOrdersRes[1]
            .reduce((acc, order) => {
                order.products.forEach((product) => {
                    const warehouseStocks = warehousesRes[1].reduce(
                        (acc, wh) => {
                            wh.products.forEach((whp) => {
                                if (String(whp.source?.id) !== String(product.product?.id))
                                    return
                                acc += whp.stock
                            })

                            return acc
                        },
                        0
                    )

                    const foundVariant = acc.find((variant) => {
                        return (
                            String(variant.productId) === String(product.product.id) &&
                            variant.variant === product.variant.name
                        )
                    }) ?? {
                        sku: product.product.sku,
                        productId: product.product.id,
                        productName: product.product.name,
                        variant: product.variant.name,
                        price: product.itemPrice,
                        originalPrice: product.product?.costPrice ?? 0,
                        currentStock:
                            (product.product?.stock ?? 0) + warehouseStocks,
                        createdAt: product.product?.createdAt ?? 0,
                        items: [],
                    }

                    foundVariant.items = [
                        ...foundVariant.items,
                        {
                            qty: product.quantity * product.variant.quantity,
                            cost: product.itemPrice,
                        },
                    ]
                    acc = acc.filter(
                        (v) =>
                            !(
                                String(v.productId) ===
                                    String(foundVariant.productId) &&
                                v.variant === foundVariant.variant
                            )
                    )
                    acc.push(foundVariant)
                })

                return acc
            }, [])
            .map((variant) => {
                const aveCost = module.exports.calculateAverageCost(
                    variant.currentStock,
                    variant.originalPrice,
                    variant.items
                )

                const totalQty = variant.items.reduce(
                    (acc, item) => acc + item.qty,
                    0
                )

                const id = String(variant.productId) + variant.variant
                return { ...variant, aveCost, qty: totalQty, id }
            })
            .sort(
                (a, b) =>
                    a.createdAt - b.createdAt ||
                    String(a.productId).localeCompare(String(b.productId))
            )
            .map(({ createdAt, ...variant }) => variant)

        return Response.json({ purchaseReports }, { status: 200 })
    } catch {
        return Response.json({ message: 'Failed to list product purchase reports' }, { status: 500 })
    }
}

module.exports.listProductSalesReports = async (req) => {
    try {
        const range = dateRangeOrError(req.query)
        if (range instanceof Response) return range
        const { startDate, endDate } = range

        const [salesOrdersRes, productsRes, warehousesRes] = await Promise.all([
            SalesOrderModule.listSalesOrders({
                startDate,
                endDate,
            }),
            ProductModule.listProducts(),
            WarehouseModule.listWarehouses(),
        ])

        if (salesOrdersRes[0] !== 200) {
            return Response.json(salesOrdersRes[1], { status: salesOrdersRes[0] })
        }

        if (productsRes[0] !== 200) {
            return Response.json(productsRes[1], { status: productsRes[0] })
        }

        if (warehousesRes[0] !== 200) {
            return Response.json(warehousesRes[1], { status: warehousesRes[0] })
        }

        const salesReports = salesOrdersRes[1]
            .reduce((acc, order) => {
                order.products.forEach((product) => {
                    const warehouseStocks = warehousesRes[1].reduce(
                        (acc, wh) => {
                            wh.products.forEach((whp) => {
                                if (String(whp.source?.id) !== String(product.product?.id))
                                    return
                                acc += whp.stock
                            })

                            return acc
                        },
                        0
                    )

                    const foundVariant = acc.find((variant) => {
                        return (
                            String(variant.productId) === String(product.product.id) &&
                            variant.variant === product.variant.name
                        )
                    }) ?? {
                        sku: product.product.sku,
                        productId: product.product.id,
                        productName: product.product.name,
                        variant: product.variant.name,
                        price: product.itemPrice,
                        originalPrice: product.product?.sellingPrice ?? 0,
                        currentStock:
                            (product.product?.stock ?? 0) + warehouseStocks,
                        createdAt: product.product?.createdAt ?? 0,
                        items: [],
                    }

                    foundVariant.items = [
                        ...foundVariant.items,
                        {
                            qty: product.quantity * product.variant.quantity,
                            price: product.itemPrice,
                        },
                    ]
                    acc = acc.filter(
                        (v) =>
                            !(
                                String(v.productId) === String(foundVariant.productId) &&
                                v.variant === foundVariant.variant
                            )
                    )
                    acc.push(foundVariant)
                })

                return acc
            }, [])
            .map((variant) => {
                const avePrice = module.exports.calculateAverageSales(
                    variant.currentStock,
                    variant.originalPrice,
                    variant.items
                )

                const totalQty = variant.items.reduce(
                    (acc, item) => acc + item.qty,
                    0
                )

                const id = String(variant.productId) + variant.variant
                return { ...variant, avePrice, qty: totalQty, id }
            })
            .sort(
                (a, b) =>
                    a.createdAt - b.createdAt ||
                    String(a.productId).localeCompare(String(b.productId))
            )
            .map(({ createdAt, ...variant }) => variant)

        return Response.json({ salesReports }, { status: 200 })
    } catch {
        return Response.json({ message: 'Failed to list product sales reports' }, { status: 500 })
    }
}

module.exports.getTotalReceivables = async (req) => {
    const range = dateRangeOrError(req.query)
    if (range instanceof Response) return range
    const { startDate, endDate } = range

    const receivablesRes = await ReceivableModule.listReceivables({
        startDate,
        endDate,
    })

    if (receivablesRes[0] !== 200) {
        return Response.json(receivablesRes[1], { status: receivablesRes[0] })
    }

    const total = receivablesRes[1].reduce(
        (acc, receivable) => acc + receivable.amount,
        0
    )
    return Response.json({ totalReceivables: total }, { status: 200 })
}

module.exports.getDailyStats = async (req) => {
    const range = dateRangeOrError(req.query)
    if (range instanceof Response) return range
    const { startDate, endDate } = range

    const [salesOrdersRes, purchaseOrdersRes] = await Promise.all([
        SalesOrderModule.listSalesOrders({ startDate, endDate }),
        PurchaseOrderModule.listPurchaseOrders({ startDate, endDate }),
    ])

    if (salesOrdersRes[0] !== 200) {
        return Response.json(salesOrdersRes[1], { status: salesOrdersRes[0] })
    }
    if (purchaseOrdersRes[0] !== 200) {
        return Response.json(purchaseOrdersRes[1], { status: purchaseOrdersRes[0] })
    }

    const offsetMinutes = Number(req.query.tzOffset)
    const shift = Number.isFinite(offsetMinutes) ? offsetMinutes * 60 : 0
    const dayKey = (unix) => {
        const shifted = new Date((unix + shift) * 1000)
        const month = String(shifted.getUTCMonth() + 1).padStart(2, '0')
        const day = String(shifted.getUTCDate()).padStart(2, '0')
        return `${shifted.getUTCFullYear()}-${month}-${day}`
    }

    const salesByDay = new Map()
    const costByDay = new Map()
    const add = (totals, order) => {
        if (order.orderDate == null) return
        const key = dayKey(order.orderDate)
        totals.set(key, (totals.get(key) || 0) + Number(order.total || 0))
    }
    salesOrdersRes[1].forEach((order) => add(salesByDay, order))
    purchaseOrdersRes[1].forEach((order) => add(costByDay, order))

    const days = []
    let cursor = Math.floor((startDate + shift) / 86400) * 86400
    const last = Math.floor((endDate + shift) / 86400) * 86400
    let guard = 0
    while (cursor <= last && guard < 400) {
        const key = dayKey(cursor - shift)
        days.push({
            date: key,
            sales: salesByDay.get(key) || 0,
            cost: costByDay.get(key) || 0,
        })
        cursor += 86400
        guard += 1
    }

    return Response.json({ days }, { status: 200 })
}

module.exports.calculateAverageCost = (currentQty, currentCost, purchases) => {
    let totalCost = 0
    let totalQty = 0

    for (let purchase of purchases) {
        totalQty += purchase.qty
        totalCost += purchase.qty * purchase.cost
    }

    const prevQty = currentQty - totalQty
    totalCost += prevQty * currentCost

    return totalCost / (totalQty + prevQty)
}

module.exports.calculateAverageSales = (currentQty, currentPrice, sales) => {
    let totalPrice = 0
    let totalQty = 0

    for (let purchase of sales) {
        totalQty += purchase.qty
        totalPrice += purchase.qty * purchase.price
    }

    const prevQty = currentQty + totalQty
    totalPrice += prevQty * currentPrice

    return totalPrice / (totalQty + prevQty)
}
