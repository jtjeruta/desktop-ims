const { faker } = require('@faker-js/faker')
const dayjs = require('../lib/dayjs')
const { dbConnect } = require('../lib/db')
const PurchaseOrdersModule = require('../lib/modules/purchase-orders-module')
const ProductsModule = require('../lib/modules/products-module')
const VendorsModule = require('../lib/modules/vendors-module')
const WarehousesModule = require('../lib/modules/warehouses-module')
const { getRandomSubset, getRandomElement } = require('../lib/utils/array')
require('../lib/schemas/variant-schema')
require('../lib/schemas/product-schema')
require('../lib/schemas/vendor-schema')
require('../lib/schemas/warehouse-schema')

dbConnect()

async function up() {
    const [products, vendors, warehouses] = await Promise.all([
        ProductsModule.listProducts(),
        VendorsModule.listVendors(),
        WarehousesModule.listWarehouses(),
    ])

    const purchaseOrders = Array.from({ length: 100 }, () => {
        const orderProducts = getRandomSubset(
            products[1],
            faker.number.int({ min: 1, max: 5 })
        ).map((product) => {
            const qty = faker.number.int({ min: 1, max: 20 })
            const itemPrice = product.costPrice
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
            vendor: getRandomElement(vendors[1])._id,
            total,
            remarks: faker.lorem.sentence(),
            orderDate: dayjs(faker.date.past()).unix(),
            invoiceNumber: faker.number.int({ max: 100000 }),
        }
    })

    const responses = await Promise.all(
        purchaseOrders.map((purchaseOrder) =>
            PurchaseOrdersModule.createPurchaseOrder(purchaseOrder)
        )
    )

    if (responses.some((res) => res[0] !== 201)) {
        throw 'Failed to create purchase orders'
    }
}

async function down() {
    await PurchaseOrdersModule.deletePurchaseOrders()
}

module.exports = { up, down }
