const CustomersModule = require('../modules/customers-module')
const { CustomersView, CustomerView } = require('../views/customer-view')

module.exports.listCustomers = async (req) => {
    const customersRes = await CustomersModule.listCustomers()

    if (customersRes[0] !== 200) {
        return Response.json(customersRes[1], { status: customersRes[0] })
    }

    return Response.json({ customers: CustomersView(customersRes[1]) }, { status: 200 })
}

module.exports.createCustomer = async (req) => {
    const response = await CustomersModule.createCustomer(req.body)

    if (response[0] !== 201) {
        return Response.json(response[1], { status: response[0] })
    }

    return Response.json({ customer: CustomerView(response[1]) }, { status: 201 })
}

module.exports.updateCustomer = async (req) => {
    const { customerId } = req.params
    const response = await CustomersModule.updateCustomer(customerId, req.body)

    if (response[0] !== 200) {
        return Response.json(response[1], { status: response[0] })
    }

    return Response.json({ customer: CustomerView(response[1]) }, { status: 200 })
}
