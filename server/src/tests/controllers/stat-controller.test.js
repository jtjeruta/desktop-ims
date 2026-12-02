const { expect } = require('chai')
const request = require('supertest')
const dayjs = require('../../lib/dayjs')

const setup = require('../setup')
const app = require('../../app')
const { login } = require('../helpers')
const testdata = require('../testdata')
const UsersModule = require('../../modules/users-module')
const ProductsModule = require('../../modules/products-module')
const WarehousesModule = require('../../modules/warehouses-module')
const SalesOrderModule = require('../../modules/sales-orders-module')
const PurchaseOrderModule = require('../../modules/purchase-orders-module')
const VendorsModule = require('../../modules/vendors-module')
const {
    calculateAverageCost,
    calculateAverageSales,
} = require('../../controllers/stat-controller')

describe('Controller: get total product sales', () => {
    setup()

    beforeEach(async () => {
        await UsersModule.createUser(testdata.admin1)
        await UsersModule.createUser(testdata.employee1)
    })

    it('Success run as admin', async () => {
        const { token } = await login({
            email: testdata.admin1.email,
            password: testdata.admin1.password,
        })

        const res = await request(app)
            .get('/api/v1/stats/total-product-sales')
            .set('Authorization', token)

        expect(res.statusCode).to.equal(200)
    })
})

describe('Controller: get total product purchases', () => {
    setup()

    beforeEach(async () => {
        await UsersModule.createUser(testdata.admin1)
        await UsersModule.createUser(testdata.employee1)
    })

    it('Success run as admin', async () => {
        const { token } = await login({
            email: testdata.admin1.email,
            password: testdata.admin1.password,
        })

        const res = await request(app)
            .get('/api/v1/stats/total-product-purchases')
            .set('Authorization', token)

        expect(res.statusCode).to.equal(200)
    })
})

describe('Controller: calculate average cost', () => {
    it('should calculate average cost correctly', () => {
        const currentQty = 560
        const currentCost = 500
        const purchases = [
            { qty: 10, cost: 550 },
            { qty: 20, cost: 600 },
            { qty: 30, cost: 650 },
        ]

        const aveCost = calculateAverageCost(currentQty, currentCost, purchases)

        expect(aveCost).to.be.closeTo(512.5, 0.01)
    })

    it('should return current cost if no purchases are made', () => {
        const currentQty = 500
        const currentCost = 500
        const purchases = []

        const aveCost = calculateAverageCost(currentQty, currentCost, purchases)

        expect(aveCost).to.equal(currentCost)
    })

    it('should return purchase cost if only one purchase is made', () => {
        const currentQty = 10
        const currentCost = 0
        const purchases = [{ qty: 10, cost: 550 }]

        const aveCost = calculateAverageCost(currentQty, currentCost, purchases)

        expect(aveCost).to.equal(550)
    })

    it('should handle purchases with zero quantity', () => {
        const currentQty = 550
        const currentCost = 500
        const purchases = [
            { qty: 0, cost: 0 },
            { qty: 20, cost: 600 },
            { qty: 30, cost: 650 },
        ]

        const aveCost = calculateAverageCost(currentQty, currentCost, purchases)

        expect(aveCost).to.be.closeTo(511.81, 0.01)
    })

    it('should return correct value down to the decimal', () => {
        const currentQty = 566
        const currentCost = 400
        const purchases = [{ qty: 120, cost: 420 }]

        const aveCost = calculateAverageCost(currentQty, currentCost, purchases)
        expect(aveCost).to.be.closeTo(404.24, 0.01)
    })
})

describe('Controller: calculate average sales', () => {
    it('should calculate average sales correctly', () => {
        const currentQty = 440
        const currentCost = 500
        const purchases = [
            { qty: 10, price: 550 },
            { qty: 20, price: 600 },
            { qty: 30, price: 650 },
        ]

        const aveCost = calculateAverageSales(
            currentQty,
            currentCost,
            purchases
        )

        expect(aveCost).to.be.closeTo(512.5, 0.01)
    })

    it('should return current sales if no sales are made', () => {
        const currentQty = 500
        const currentCost = 500
        const purchases = []

        const aveCost = calculateAverageSales(
            currentQty,
            currentCost,
            purchases
        )

        expect(aveCost).to.equal(currentCost)
    })

    it('should return sales cost if only one purchase is made', () => {
        const currentQty = -10
        const currentCost = 0
        const purchases = [{ qty: 10, price: 550 }]

        const aveCost = calculateAverageSales(
            currentQty,
            currentCost,
            purchases
        )

        expect(aveCost).to.equal(550)
    })

    it('should handle sales with zero quantity', () => {
        const currentQty = 450
        const currentCost = 500
        const purchases = [
            { qty: 0, price: 0 },
            { qty: 20, price: 600 },
            { qty: 30, price: 650 },
        ]

        const aveCost = calculateAverageSales(
            currentQty,
            currentCost,
            purchases
        )

        expect(aveCost).to.be.closeTo(511.81, 0.01)
    })

    it('should return correct value down to the decimal', () => {
        const currentQty = 326
        const currentCost = 400
        const purchases = [{ qty: 120, price: 420 }]

        const aveCost = calculateAverageSales(
            currentQty,
            currentCost,
            purchases
        )
        expect(aveCost).to.be.closeTo(404.24, 0.01)
    })
})

describe('Controller: list product sales reports', () => {
    setup()
    const data = {}

    beforeEach(async () => {
        await UsersModule.createUser(testdata.admin1)
        data.product1 = (
            await ProductsModule.createProduct({
                ...testdata.product1,
                sellingPrice: 500,
                stock: 400,
            })
        )[1]
        data.warehouse1 = (
            await WarehousesModule.createWarehouse({
                ...testdata.warehouse1,
                products: [{ source: data.product1._id, stock: 40 }],
            })
        )[1]
    })

    it('Success return correct average', async () => {
        const items = [
            { id: '1', qty: 10, price: 550, variantQty: 1 },
            { id: '2', qty: 10, price: 600, variantQty: 2 },
            { id: '3', qty: 3, price: 650, variantQty: 10 },
        ]

        await Promise.all(
            items.map((item) =>
                SalesOrderModule.createSalesOrder({
                    products: [
                        {
                            id: item.id,
                            product: data.product1._id,
                            quantity: item.qty,
                            itemPrice: item.price,
                            variant: {
                                name: 'Test Variant',
                                quantity: item.variantQty,
                            },
                        },
                    ],
                    orderDate: dayjs().subtract(1, 'minute').unix(),
                    invoiceNumber: 'invoice-number-1',
                })
            )
        )

        const { token } = await login({
            email: testdata.admin1.email,
            password: testdata.admin1.password,
        })

        const res = await request(app)
            .get(`/api/v1/stats/sales-reports`)
            .set('Authorization', token)

        expect(res.statusCode).to.equal(200)
        expect(res.body.salesReports.length).to.equal(1)
        expect(res.body.salesReports[0].avePrice).to.equal(512.5)
    })

    it('Success return 2 items if original price changes', async () => {
        const { token } = await login({
            email: testdata.admin1.email,
            password: testdata.admin1.password,
        })

        const updateRes = await request(app)
            .put(`/api/v1/products/${data.product1._id}`)
            .send({ sellingPrice: 550 })
            .set('Authorization', token)

        expect(updateRes.statusCode).to.equal(200)
        const product2 = updateRes.body.product

        const items = [
            {
                id: '1',
                qty: 10,
                price: 550,
                variantQty: 1,
                product: data.product1._id,
            },
            {
                id: '2',
                qty: 10,
                price: 600,
                variantQty: 2,
                product: data.product1._id,
            },
            {
                id: '3',
                qty: 3,
                price: 650,
                variantQty: 10,
                product: data.product1._id,
            },

            // [(550 * 10) + (600 * 10) + (650 * 30) + (500 * 440)] / (50 + 440)
            // => (5500 + 6000 + 19,500 + 220,000) / 490
            // => 251,000 / 490
            // => 512.24

            // price change
            {
                id: '1',
                qty: 10,
                price: 550,
                variantQty: 1,
                product: product2.id,
            },
            {
                id: '2',
                qty: 10,
                price: 600,
                variantQty: 2,
                product: product2.id,
            },
            {
                id: '3',
                qty: 3,
                price: 650,
                variantQty: 10,
                product: product2.id,
            },

            // [(550 * 10) + (600 * 10) + (650 * 30) + (550 * 440)] / (50 + 440)
            // => (5500 + 6000 + 19,500 + 242,000) / 490
            // => 273,000 / 490
            // => 557.14
        ]

        await Promise.all(
            items.map((item) =>
                SalesOrderModule.createSalesOrder({
                    products: [
                        {
                            id: item.id,
                            product: item.product,
                            quantity: item.qty,
                            itemPrice: item.price,
                            variant: {
                                name: 'Test Variant',
                                quantity: item.variantQty,
                            },
                        },
                    ],
                    orderDate: dayjs().subtract(1, 'minute').unix(),
                    invoiceNumber: 'invoice-number-1',
                })
            )
        )

        const res = await request(app)
            .get(`/api/v1/stats/sales-reports`)
            .set('Authorization', token)

        expect(res.statusCode).to.equal(200)
        expect(res.body.salesReports.length).to.equal(2)
        expect(res.body.salesReports[0].avePrice).to.be.closeTo(512.5, 0.01)
        expect(res.body.salesReports[1].avePrice).to.be.closeTo(557.14, 0.01)
    })
})

describe('Controller: list product purchases reports', () => {
    setup()
    const data = {}

    beforeEach(async () => {
        await UsersModule.createUser(testdata.admin1)
        data.vendor1 = (await VendorsModule.createVendor(testdata.vendor1))[1]
        data.product1 = (
            await ProductsModule.createProduct({
                ...testdata.product1,
                costPrice: 500,
                stock: 500,
            })
        )[1]
        data.warehouse1 = (
            await WarehousesModule.createWarehouse({
                ...testdata.warehouse1,
                products: [{ source: data.product1._id, stock: 60 }],
            })
        )[1]
    })

    it('Success return correct average', async () => {
        const items = [
            { id: '1', qty: 10, price: 550, variantQty: 1 },
            { id: '2', qty: 10, price: 600, variantQty: 2 },
            { id: '3', qty: 3, price: 650, variantQty: 10 },
        ]

        await Promise.all(
            items.map((item) =>
                PurchaseOrderModule.createPurchaseOrder({
                    products: [
                        {
                            id: item.id,
                            product: data.product1._id,
                            quantity: item.qty,
                            itemPrice: item.price,
                            originalItemPrice: 500,
                            variant: {
                                name: 'Test Variant',
                                quantity: item.variantQty,
                            },
                        },
                    ],
                    orderDate: dayjs().subtract(1, 'minute').unix(),
                    invoiceNumber: 'invoice-number-1',
                    vendor: data.vendor1._id,
                })
            )
        )

        const { token } = await login({
            email: testdata.admin1.email,
            password: testdata.admin1.password,
        })

        const res = await request(app)
            .get(`/api/v1/stats/purchase-reports`)
            .set('Authorization', token)

        expect(res.statusCode).to.equal(200)
        expect(res.body.purchaseReports.length).to.equal(1)
        expect(res.body.purchaseReports[0].aveCost).to.be.closeTo(512.5, 0.01)
    })

    it('Success return 2 items if original price changes', async () => {
        const { token } = await login({
            email: testdata.admin1.email,
            password: testdata.admin1.password,
        })

        const updateRes = await request(app)
            .put(`/api/v1/products/${data.product1._id}`)
            .send({ costPrice: 550 })
            .set('Authorization', token)

        expect(updateRes.statusCode).to.equal(200)
        const product2 = updateRes.body.product

        const items = [
            {
                id: '1',
                qty: 10,
                price: 550,
                variantQty: 1,
                product: data.product1._id,
            },
            {
                id: '2',
                qty: 10,
                price: 600,
                variantQty: 2,
                product: data.product1._id,
            },
            {
                id: '3',
                qty: 3,
                price: 650,
                variantQty: 10,
                product: data.product1._id,
            },

            {
                id: '1',
                qty: 10,
                price: 550,
                variantQty: 1,
                product: product2.id,
            },
            {
                id: '2',
                qty: 10,
                price: 600,
                variantQty: 2,
                product: product2.id,
            },
            {
                id: '3',
                qty: 3,
                price: 650,
                variantQty: 10,
                product: product2.id,
            },
        ]

        await Promise.all(
            items.map((item) =>
                PurchaseOrderModule.createPurchaseOrder({
                    products: [
                        {
                            id: item.id,
                            product: item.product,
                            quantity: item.qty,
                            itemPrice: item.price,
                            variant: {
                                name: 'Test Variant',
                                quantity: item.variantQty,
                            },
                        },
                    ],
                    orderDate: dayjs().subtract(1, 'minute').unix(),
                    invoiceNumber: 'invoice-number-1',
                    vendor: data.vendor1._id,
                })
            )
        )

        const res = await request(app)
            .get(`/api/v1/stats/purchase-reports`)
            .set('Authorization', token)

        expect(res.statusCode).to.equal(200)
        expect(res.body.purchaseReports.length).to.equal(2)
        expect(res.body.purchaseReports[1].aveCost).to.be.closeTo(557.14, 0.01)
        expect(res.body.purchaseReports[0].aveCost).to.be.closeTo(512.5, 0.01)
    })
})
