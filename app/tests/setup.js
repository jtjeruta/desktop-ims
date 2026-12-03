const { UserModel } = require('../lib/schemas/user-schema')
const { ProductModel } = require('../lib/schemas/product-schema')
const { VariantModel } = require('../lib/schemas/variant-schema')
const { WarehouseModel } = require('../lib/schemas/warehouse-schema')
const { VendorModel } = require('../lib/schemas/vendor-schema')
const { PurchaseOrderModel } = require('../lib/schemas/purchase-order-schema')
const { CustomerModel } = require('../lib/schemas/customer-schema')
const { SalesOrderModel } = require('../lib/schemas/sales-order-schema')
const { ExpenseModel } = require('../lib/schemas/expense-schema')
const { ReceivableModel } = require('../lib/schemas/receivable-schema')
const { dbConnect } = require('../lib/db')

const models = [
    CustomerModel,
    ExpenseModel,
    ProductModel,
    PurchaseOrderModel,
    ReceivableModel,
    SalesOrderModel,
    UserModel,
    VariantModel,
    VendorModel,
    WarehouseModel,
]

const setup = () => {
    beforeEach(async () => {
        await dbConnect()
        await Promise.all(
            models.map(async (model) => {
                await model.deleteMany({})
            })
        )
    })
}

module.exports = setup
