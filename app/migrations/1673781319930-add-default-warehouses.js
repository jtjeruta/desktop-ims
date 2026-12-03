const { faker } = require('@faker-js/faker')
const { dbConnect } = require('../lib/db')
const { listProducts } = require('../lib/modules/products-module')
const {
    createWarehouse,
    deleteWarehouses,
} = require('../lib/modules/warehouses-module')
require('../lib/schemas/variant-schema')
const { getRandomSubset } = require('../lib/utils/array')

dbConnect()

async function up() {
    const products = await listProducts()

    const warehouses = Array.from({ length: 10 }, () => ({
        name: faker.company.name(),
        products: getRandomSubset(
            products[1],
            faker.number.int({ min: 0, max: 20 })
        ).map((product) => ({
            source: product._id,
            stock: faker.number.int({ min: 0, max: 100 }),
        })),
    }))

    const responses = await Promise.all(
        warehouses.map((warehouse) => createWarehouse(warehouse))
    )
    if (responses.some((res) => res[0] !== 201)) {
        throw 'Failed to create warehouse'
    }
}

async function down() {
    await deleteWarehouses()
}

module.exports = { up, down }
