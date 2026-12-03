const { default: mongoose } = require('mongoose')
const VendorsModule = require('../modules/vendors-module')
const { VendorsView, VendorView } = require('../views/vendor-view')

module.exports.listVendors = async (req) => {
    const includeArchived = req.query['include-archived']
    const query = includeArchived ? {} : { archived: false }
    const vendorsRes = await VendorsModule.listVendors(query)

    if (vendorsRes[0] !== 200) {
        return Response.json(vendorsRes[1], { status: vendorsRes[0] })
    }

    return Response.json({ vendors: VendorsView(vendorsRes[1]) }, { status: 200 })
}

module.exports.createVendor = async (req) => {
    const session = await mongoose.startSession()
    session.startTransaction()
    const response = await VendorsModule.createVendor(req.body, session)

    if (response[0] !== 201) {
        await session.endSession()
        return Response.json(response[1], { status: response[0] })
    }

    await session.commitTransaction()
    await session.endSession()
    return Response.json({ vendor: VendorView(response[1]) }, { status: 201 })
}

module.exports.updateVendor = async (req) => {
    const { vendorId } = req.params
    const response = await VendorsModule.updateVendor(vendorId, req.body)

    if (response[0] !== 200) {
        return Response.json(response[1], { status: response[0] })
    }

    return Response.json({ vendor: VendorView(response[1]) }, { status: 200 })
}

module.exports.archiveVendor = async (req) => {
    const { vendorId } = req.params

    const vendorRes = await VendorsModule.archiveVendorById(vendorId)

    if (vendorRes[0] !== 200) {
        return Response.json(vendorRes[1], { status: vendorRes[0] })
    }

    return Response.json({ message: 'Vendor archived successfully.' }, { status: 200 })
}
