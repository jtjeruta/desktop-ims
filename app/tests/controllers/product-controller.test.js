const { expect, use } = require('chai')
const request = require('../client')
const deepEqualInAnyOrder = require('deep-equal-in-any-order')

const setup = require('../setup')
const UsersModule = require('../../lib/modules/users-module')
const ProductsModule = require('../../lib/modules/products-module')
const VariantsModule = require('../../lib/modules/variants-module')
const WarehousesModule = require('../../lib/modules/warehouses-module')
const { login } = require('../helpers')
const testdata = require('../testdata')

use(deepEqualInAnyOrder)

describe('Controller: List products', () => {
    setup()
    beforeEach(async () => {
        await UsersModule.createUser(testdata.admin1)
        await UsersModule.createUser(testdata.employee1)
        await ProductsModule.createProduct(testdata.product1)
        await ProductsModule.createProduct(testdata.product2)
    })

    it('Success: run as admin', (done) => {
        login({
            email: testdata.admin1.email,
            password: testdata.admin1.password,
        }).then(({ token }) => {
            request()
                .get('/api/v1/products')
                .set('Authorization', token)
                .then((res) => {
                    expect(res.statusCode).to.equal(200)
                    expect(res.body.products.length).to.equal(2)
                    done()
                })
                .catch((err) => done(err))
        })
    })

    it('Success: run as employee', (done) => {
        login({
            email: testdata.employee1.email,
            password: testdata.employee1.password,
        }).then(({ token }) => {
            request()
                .get('/api/v1/products')
                .set('Authorization', token)
                .then((res) => {
                    expect(res.statusCode).to.equal(200)
                    expect(res.body.products.length).to.equal(2)
                    done()
                })
                .catch((err) => done(err))
        })
    })

    it('Fail: run as unauthorized', (done) => {
        request()
            .get('/api/v1/products')
            .then((res) => {
                expect(res.statusCode).to.equal(401)
                expect(res.body).to.deep.equal({
                    message: 'Unauthorized.',
                })
                done()
            })
            .catch((err) => done(err))
    })
})

describe('Controller: Get product', () => {
    const createdProducts = {}

    setup()
    beforeEach(async () => {
        await UsersModule.createUser(testdata.admin1)
        await UsersModule.createUser(testdata.employee1)
        createdProducts.product1 = (
            await ProductsModule.createProduct(testdata.product1)
        )[1]
        createdProducts.product2 = (
            await ProductsModule.createProduct(testdata.product2)
        )[1]
    })

    it('Success: run as admin', async () => {
        const { token } = await login({
            email: testdata.admin1.email,
            password: testdata.admin1.password,
        })

        const res = await request()
            .get(`/api/v1/products/${createdProducts.product1.id}`)
            .set('Authorization', token)

        expect(res.statusCode).to.equal(200)
        expect(res.body.product.id).to.equal(createdProducts.product1.id)
        expect(res.body.product.name).to.equal(testdata.product1.name)

        const res2 = await request()
            .get(`/api/v1/products/${createdProducts.product2.id}`)
            .set('Authorization', token)

        expect(res2.statusCode).to.equal(200)
        expect(res2.body.product.id).to.equal(createdProducts.product2.id)
        expect(res2.body.product.name).to.equal(testdata.product2.name)
    })

    it('Success: get product using sku number', async () => {
        const { token } = await login({
            email: testdata.admin1.email,
            password: testdata.admin1.password,
        })

        const res = await request()
            .get(`/api/v1/products/${createdProducts.product1.sku}`)
            .set('Authorization', token)

        expect(res.statusCode).to.equal(200)
        expect(res.body.product.id).to.equal(createdProducts.product1.id)
        expect(res.body.product.name).to.equal(testdata.product1.name)
    })

    it('Fail: run as employee', (done) => {
        login({
            email: testdata.employee1.email,
            password: testdata.employee1.password,
        }).then(({ token }) => {
            request()
                .get(`/api/v1/products/${createdProducts.product1.id}`)
                .set('Authorization', token)
                .then((res) => {
                    expect(res.statusCode).to.equal(401)
                    expect(res.body).to.deep.equal({
                        message: 'Unauthorized.',
                    })
                    done()
                })
                .catch((err) => done(err))
        })
    })

    it('Fail: run as unauthorized', (done) => {
        request()
            .get('/api/v1/products')
            .then((res) => {
                expect(res.statusCode).to.equal(401)
                expect(res.body).to.deep.equal({
                    message: 'Unauthorized.',
                })
                done()
            })
            .catch((err) => done(err))
    })
})

describe('Controller: Create product', () => {
    setup()
    beforeEach(async () => {
        await UsersModule.createUser(testdata.admin1)
        await UsersModule.createUser(testdata.employee1)
    })

    it('Success: run as admin with correct data', async () => {
        const { token } = await login({
            email: testdata.admin1.email,
            password: testdata.admin1.password,
        })

        const res = await request()
            .post('/api/v1/products')
            .send(testdata.product1)
            .set('Authorization', token)

        expect(res.statusCode).to.equal(201)
        expect(Object.keys(res.body.product)).to.deep.equalInAnyOrder([
            'name',
            'sellingPrice',
            'costPrice',
            'published',
            'sku',
            'stock',
            'subCategory',
            'variants',
            'company',
            'category',
            'createdAt',
            'id',
            'modifiedAt',
            'reorderPoint',
        ])
        expect(res.body.product.published).to.be.false
    })

    it('Success: default variant is created for product', async () => {
        const { token } = await login({
            email: testdata.admin1.email,
            password: testdata.admin1.password,
        })

        const res = await request()
            .post('/api/v1/products')
            .send(testdata.product1)
            .set('Authorization', token)

        expect(res.statusCode).to.equal(201)
        expect(res.body.product.variants.length).to.equal(1)
    })

    it('Fail: run as admin with incorrect data', (done) => {
        login({
            email: testdata.admin1.email,
            password: testdata.admin1.password,
        }).then(({ token }) => {
            request()
                .post('/api/v1/products')
                .send({ sellingPrice: -1, costPrice: -1, reorderPoint: -1 })
                .set('Authorization', token)
                .then((res) => {
                    expect(res.statusCode).to.equal(400)
                    expect(
                        Object.keys(res.body.errors)
                    ).to.deep.equalInAnyOrder([
                        'name',
                        'sellingPrice',
                        'costPrice',
                        'reorderPoint',
                        'stock',
                    ])
                    done()
                })
                .catch((err) => done(err))
        })
    })

    it('Fail: run as employee', (done) => {
        login({
            email: testdata.employee1.email,
            password: testdata.employee1.password,
        }).then(({ token }) => {
            request()
                .post('/api/v1/products')
                .send({})
                .set('Authorization', token)
                .then((res) => {
                    expect(res.statusCode).to.equal(401)
                    expect(res.body).to.deep.equal({
                        message: 'Unauthorized.',
                    })
                    done()
                })
                .catch((err) => done(err))
        })
    })

    it('Fail: run as unauthorized', (done) => {
        request()
            .post('/api/v1/products')
            .then((res) => {
                expect(res.statusCode).to.equal(401)
                expect(res.body).to.deep.equal({
                    message: 'Unauthorized.',
                })
                done()
            })
            .catch((err) => done(err))
    })

    it('Fail: create product using duplicate name or sku', async () => {
        const { token } = await login({
            email: testdata.admin1.email,
            password: testdata.admin1.password,
        })

        await ProductsModule.createProduct(testdata.product1)

        const res = await request()
            .post('/api/v1/products')
            .send(testdata.product1)
            .set('Authorization', token)

        expect(res.statusCode).to.equal(409)
        expect(res.body.message).to.equal('Product already exists.')
    })
})

describe('Controller: Update product', () => {
    const createdProducts = {}
    const createdWarehouses = {}

    setup()
    beforeEach(async () => {
        await UsersModule.createUser(testdata.admin1)
        await UsersModule.createUser(testdata.employee1)
        const product1 = await ProductsModule.createProduct(testdata.product1)
        const product2 = await ProductsModule.createProduct(testdata.product2)
        const variant1 = await VariantsModule.createVariant({
            ...testdata.variant1,
            product: product1[1].id,
        })
        const variant2 = await VariantsModule.createVariant({
            ...testdata.variant1,
            product: product2[1].id,
        })
        const updatedProduct1 = await ProductsModule.updateProduct(
            product1[1].id,
            { variants: [variant1[1].id] }
        )
        const updatedProduct2 = await ProductsModule.updateProduct(
            product2[1].id,
            { variants: [variant2[1].id] }
        )
        const warehouse1 = (
            await WarehousesModule.createWarehouse({
                ...testdata.warehouse1,
                products: [
                    {
                        source: updatedProduct1[1].id,
                        stock: 50,
                    },
                ],
            })
        )[1]

        createdProducts.product1 = updatedProduct1[1]
        createdProducts.product2 = updatedProduct2[1]
        createdWarehouses.warehouse1 = warehouse1
    })

    it('Success: run as admin with correct data', async () => {
        const { token } = await login({
            email: testdata.admin1.email,
            password: testdata.admin1.password,
        })

        const res = await request()
            .put(`/api/v1/products/${createdProducts.product1.id}`)
            .send(testdata.product3)
            .set('Authorization', token)

        expect(res.statusCode).to.equal(200)
        expect(res.body.product.name).to.equal(testdata.product3.name)
        expect(res.body.product.company).to.equal(testdata.product3.company)
        expect(res.body.product.category).to.equal(testdata.product3.category)
        expect(res.body.product.subCategory).to.equal(
            testdata.product3.subCategory
        )
        expect(res.body.product.sellingPrice).to.equal(
            testdata.product3.sellingPrice
        )
        expect(res.body.product.costPrice).to.equal(testdata.product3.costPrice)
        expect(res.body.product.published).to.equal(testdata.product3.published)
        expect(res.body.product.variants[0].name).to.equal(
            testdata.variant1.name
        )
        expect(res.body.product.variants[0].quantity).to.equal(
            testdata.variant1.quantity
        )
        expect(res.body.product.reorderPoint).to.equal(
            testdata.product3.reorderPoint
        )
        expect(Object.keys(res.body.product)).to.include('id')
    })

    it('Fail: run as admin with incorrect data', async () => {
        const { token } = await login({
            email: testdata.admin1.email,
            password: testdata.admin1.password,
        })

        const res = await request()
            .put(`/api/v1/products/${createdProducts.product1.id}`)
            .send({
                name: '',
                company: '',
                category: '',
                subCategory: '',
                published: null,
                sellingPrice: -1,
                costPrice: -1,
                reorderPoint: -1,
            })
            .set('Authorization', token)

        expect(res.statusCode).to.equal(400)
        expect(Object.keys(res.body.errors)).to.deep.equalInAnyOrder([
            'name',
            'published',
            'sellingPrice',
            'costPrice',
            'reorderPoint',
        ])
    })

    it('Fail: run as employee', async () => {
        const { token } = await login({
            email: testdata.employee1.email,
            password: testdata.employee1.password,
        })

        const res = await request()
            .put(`/api/v1/products/${createdProducts.product1.id}`)
            .send({})
            .set('Authorization', token)

        expect(res.statusCode).to.equal(401)
        expect(res.body).to.deep.equal({
            message: 'Unauthorized.',
        })
    })

    it('Fail: run as unauthorized', (done) => {
        request()
            .put(`/api/v1/products/${createdProducts.product1.id}`)
            .then((res) => {
                expect(res.statusCode).to.equal(401)
                expect(res.body).to.deep.equal({
                    message: 'Unauthorized.',
                })
                done()
            })
            .catch((err) => done(err))
    })

    it('Fail: update product name and sku to an existing product', async () => {
        const { token } = await login({
            email: testdata.admin1.email,
            password: testdata.admin1.password,
        })

        const res = await request()
            .put(`/api/v1/products/${createdProducts.product1.id}`)
            .send({
                name: createdProducts.product2.name,
                sku: createdProducts.product2.sku,
            })
            .set('Authorization', token)

        expect(res.statusCode).to.equal(409)
        expect(res.body).to.deep.equal({
            message: 'Product already exists.',
        })
    })

    it('Success: duplicate product if price is changed', async () => {
        const { token } = await login({
            email: testdata.admin1.email,
            password: testdata.admin1.password,
        })

        const res = await request()
            .put(`/api/v1/products/${createdProducts.product1.id}`)
            .send(testdata.product3)
            .set('Authorization', token)

        expect(res.statusCode).to.equal(200)
        expect(res.body.product.sellingPrice).to.equal(
            testdata.product3.sellingPrice
        )
        expect(res.body.product.costPrice).to.equal(testdata.product3.costPrice)
        expect(res.body.product.id).to.not.equal(createdProducts.product1.id)

        const orgProduct = await ProductsModule.getProductById(
            createdProducts.product1.id
        )
        expect(orgProduct[1].sellingPrice).to.equal(
            testdata.product1.sellingPrice
        )
        expect(orgProduct[1].costPrice).to.equal(testdata.product1.costPrice)

        const warehouse = (
            await WarehousesModule.getWarehouseById(
                createdWarehouses.warehouse1.id
            )
        )[1]
        const warehouseProduct1 = warehouse.products.find(
            (p) => p.source.id === createdProducts.product1.id
        )
        const warehouseProduct2 = warehouse.products.find(
            (p) => p.source.id === res.body.product.id
        )
        expect(warehouseProduct1.stock).to.equal(50)
        expect(warehouseProduct2.stock).to.equal(50)
    })

    it('Success: update product published field only', async () => {
        const { token } = await login({
            email: testdata.admin1.email,
            password: testdata.admin1.password,
        })

        const res = await request()
            .put(`/api/v1/products/${createdProducts.product1.id}`)
            .send({ published: true })
            .set('Authorization', token)

        expect(res.statusCode).to.equal(200)
        expect(res.body.product.id).to.equal(createdProducts.product1.id)
    })
})

describe('Controller: Transfer stock', () => {
    const created = {}

    setup()
    beforeEach(async () => {
        await UsersModule.createUser(testdata.admin1)
        await UsersModule.createUser(testdata.employee1)

        const product1 = await ProductsModule.createProduct(testdata.product1)
        const product2 = await ProductsModule.createProduct(testdata.product2)
        const warehouse1 = await WarehousesModule.createWarehouse({
            ...testdata.warehouse1,
            products: [{ source: product1[1].id, stock: 10 }],
        })
        const warehouse2 = await WarehousesModule.createWarehouse(
            testdata.warehouse2
        )

        created.product1 = product1[1]
        created.product2 = product2[1]
        created.warehouse1 = warehouse1[1]
        created.warehouse2 = warehouse2[1]
    })

    it('Success: transfer warehouse stock to store', async () => {
        const { token } = await login({
            email: testdata.admin1.email,
            password: testdata.admin1.password,
        })

        const res = await request()
            .put(`/api/v1/products/${created.product1.id}/transfer-stock`)
            .send({
                transferFrom: created.warehouse1.id,
                transferTo: 'store',
                amount: 10,
            })
            .set('Authorization', token)

        expect(res.statusCode).to.equal(200)
        expect(res.body.product.stock).to.equal(10)

        const warehouseRes = await WarehousesModule.getWarehouseById(
            created.warehouse1.id
        )

        expect(warehouseRes[1].products[0].source.id.toString()).to.equal(
            created.product1.id.toString()
        )

        expect(warehouseRes[1].products[0].stock).to.equal(0)
    })

    it('Success: transfer warehouse stock to another warehouse', async () => {
        const { token } = await login({
            email: testdata.admin1.email,
            password: testdata.admin1.password,
        })

        const res = await request()
            .put(`/api/v1/products/${created.product1.id}/transfer-stock`)
            .send({
                transferFrom: created.warehouse1.id,
                transferTo: created.warehouse2.id,
                amount: 8,
            })
            .set('Authorization', token)

        expect(res.statusCode).to.equal(200)
        expect(res.body.product.stock).to.equal(0)

        const warehouse1Res = await WarehousesModule.getWarehouseById(
            created.warehouse1.id
        )

        expect(warehouse1Res[1].products[0].stock).to.equal(2)

        const warehouse2Res = await WarehousesModule.getWarehouseById(
            created.warehouse2.id
        )

        expect(warehouse2Res[1].products[0].stock).to.equal(8)
    })

    it('Fail: transfer warehouse stock to non existing warehouse', async () => {
        const { token } = await login({
            email: testdata.admin1.email,
            password: testdata.admin1.password,
        })

        const res = await request()
            .put(`/api/v1/products/${created.product1.id}/transfer-stock`)
            .send({
                transferFrom: created.warehouse1.id,
                transferTo: null,
                amount: 5,
            })
            .set('Authorization', token)

        expect(res.statusCode).to.equal(404)
        expect(res.body.errors.transferTo.message).to.equal(
            'Destination not found.'
        )
    })

    it('Fail: transfer warehouse stock to wrong product', async () => {
        const { token } = await login({
            email: testdata.admin1.email,
            password: testdata.admin1.password,
        })

        const res = await request()
            .put(`/api/v1/products/wrong-product-id/transfer-stock`)
            .send({
                transferFrom: created.warehouse1.id,
                transferTo: 'store',
                amount: 5,
            })
            .set('Authorization', token)

        expect(res.statusCode).to.equal(404)
        expect(res.body.errors.transferTo.message).to.equal(
            'Destination not found.'
        )
    })

    it('Fail: transfer warehouse stock to same warehouse', async () => {
        const { token } = await login({
            email: testdata.admin1.email,
            password: testdata.admin1.password,
        })

        const res = await request()
            .put(`/api/v1/products/wrong-product-id/transfer-stock`)
            .send({
                transferFrom: created.warehouse1.id,
                transferTo: created.warehouse1.id,
                amount: 5,
            })
            .set('Authorization', token)

        expect(res.statusCode).to.equal(400)
        expect(res.body.errors.transferTo.message).to.equal(
            'Source is same as destination.'
        )
    })

    it('Fail: transfer 0 amount of stock', async () => {
        const { token } = await login({
            email: testdata.admin1.email,
            password: testdata.admin1.password,
        })

        const res = await request()
            .put(`/api/v1/products/wrong-product-id/transfer-stock`)
            .send({
                transferFrom: created.warehouse1.id,
                transferTo: created.warehouse2.id,
                amount: 0,
            })
            .set('Authorization', token)

        expect(res.statusCode).to.equal(400)
        expect(res.body.errors.amount.message).to.equal(
            'Must be greater than 0.'
        )
    })

    it('Fail: transfer amount that is greater than warehouse quantity', async () => {
        const { token } = await login({
            email: testdata.admin1.email,
            password: testdata.admin1.password,
        })

        const res = await request()
            .put(`/api/v1/products/${created.product1.id}/transfer-stock`)
            .send({
                transferFrom: created.warehouse1.id,
                transferTo: created.warehouse2.id,
                amount: 100,
            })
            .set('Authorization', token)

        expect(res.statusCode).to.equal(400)
        expect(res.body.message).to.equal(
            'Transfer amount is greater than stored quantity.'
        )
    })

    it('Fail: run as employee', async () => {
        const { token } = await login({
            email: testdata.employee1.email,
            password: testdata.employee1.password,
        })

        const res = await request()
            .put(`/api/v1/products/wrong-product-id/transfer-stock`)
            .send({
                transferFrom: created.warehouse1.id,
                transferTo: created.warehouse2.id,
                amount: 100,
            })
            .set('Authorization', token)

        expect(res.statusCode).to.equal(401)
        expect(res.body.message).to.equal('Unauthorized.')
    })

    it('Fail: run as unauthorized', async () => {
        const res = await request()
            .put(`/api/v1/products/wrong-product-id/transfer-stock`)
            .send({
                transferFrom: created.warehouse1.id,
                transferTo: created.warehouse2.id,
                amount: 100,
            })

        expect(res.statusCode).to.equal(401)
        expect(res.body.message).to.equal('Unauthorized.')
    })
})
