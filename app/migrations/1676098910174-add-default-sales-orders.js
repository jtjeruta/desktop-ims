const { faker } = require('@faker-js/faker')
const dayjs = require('../lib/dayjs')
const { dbConnect } = require('../lib/db')
const SalesOrdersModule = require('../lib/modules/sales-orders-module')
const ProductsModule = require('../lib/modules/products-module')
const CustomersModule = require('../lib/modules/customers-module')
const WarehousesModule = require('../lib/modules/warehouses-module')
const { getRandomSubset, getRandomElement } = require('../lib/utils/array')
require('../lib/schemas/variant-schema')
require('../lib/schemas/product-schema')
require('../lib/schemas/customer-schema')
require('../lib/schemas/warehouse-schema')

dbConnect()

async function up() {
    const [products, customers, warehouses] = await Promise.all([
        ProductsModule.listProducts(),
        CustomersModule.listCustomers(),
        WarehousesModule.listWarehouses(),
    ])

    const salesOrders = Array.from({ length: 10 }, () => {
        const orderProducts = getRandomSubset(
            products[1],
            faker.number.int({ min: 1, max: 5 })
        ).map((product) => {
            const qty = faker.number.int({ min: 1, max: 20 })
            const itemPrice = product.sellingPrice
            const variant = getRandomElement(product.variants)

            return {
                id: faker.string.uuid(),
                product: product._id,
                quantity: qty,
                itemPrice,
                totalPrice: qty * itemPrice * variant.quantity,
                variant: {
                    name: variant.name,
                    quantity: variant.quantity,
                },
                warehouse: getRandomElement(warehouses[1])._id,
            }
        })

        const total = orderProducts.reduce(
            (acc, cur) => acc + cur.totalPrice,
            0
        )

        return {
            products: orderProducts,
            customer: getRandomElement(customers[1])._id,
            total,
            remarks: faker.lorem.sentence(),
            orderDate: dayjs(faker.date.past()).unix(),
            invoiceNumber: faker.number.int({ max: 100000 }),
        }
    })

    const responses = await Promise.all(
        salesOrders.map((salesOrder) =>
            SalesOrdersModule.createSalesOrder(salesOrder)
        )
    )

    if (responses.some((res) => res[0] !== 201)) {
        throw 'Failed to create sales orders'
    }
}

async function down() {
    await SalesOrdersModule.deleteSalesOrders()
}

module.exports = { up, down }
