const VendorsModule = require('../modules/vendors-module')
const { VendorsView, VendorView } = require('../views/vendor-view')

module.exports.listVendors = async (req) => {
    const includeArchived = Boolean(req.query['include-archived'])
    const vendorsRes = await VendorsModule.listVendors({ includeArchived })

    if (vendorsRes[0] !== 200) {
        return Response.json(vendorsRes[1], { status: vendorsRes[0] })
    }

    return Response.json({ vendors: VendorsView(vendorsRes[1]) }, { status: 200 })
}

module.exports.createVendor = async (req) => {
    const response = await VendorsModule.createVendor(req.body)

    if (response[0] !== 201) {
        return Response.json(response[1], { status: response[0] })
    }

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
