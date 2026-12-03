const dayjs = require('../clock')
const { eq } = require('drizzle-orm')
const { db, mapDbError, vendors } = require('../../db')
const {
    idError,
    parseUuid,
    shape,
    validationError,
    required,
} = require('../records')

function exec(tx) {
    return tx ?? db
}

function now() {
    return dayjs().unix()
}

function validateVendor(data, creating) {
    const errors = {}
    if (creating || data.name !== undefined) required(errors, 'name', data.name)
    return validationError(errors)
}

module.exports.createVendor = async (data, tx) => {
    const invalid = validateVendor(data, true)
    if (invalid) return invalid
    try {
        const [created] = await exec(tx)
            .insert(vendors)
            .values({
                name: data.name,
                phone: data.phone ?? null,
                email: data.email ?? null,
                address: data.address ?? null,
                remarks: data.remarks ?? null,
                archived: data.archived === true,
                createdAt: now(),
                modifiedAt: now(),
            })
            .returning()
        return [201, shape(created)]
    } catch (error) {
        console.error('Failed to create vendor: ', error)
        return mapDbError(error)
    }
}

module.exports.listVendors = async ({ includeArchived = true } = {}, tx) => {
    try {
        const rows = await exec(tx).query.vendors.findMany({
            where: includeArchived ? undefined : eq(vendors.archived, false),
        })
        return [200, rows.map(shape)]
    } catch (error) {
        console.error('Failed to list vendors: ', error)
        return mapDbError(error)
    }
}

module.exports.updateVendor = async (id, data, tx) => {
    const parsed = parseUuid(id)
    if (parsed.status !== 'ok') return idError(parsed, 'Vendor not found.')
    const invalid = validateVendor(data, false)
    if (invalid) return invalid
    const patch = { modifiedAt: now() }
    for (const key of ['name', 'phone', 'email', 'address', 'remarks', 'archived']) {
        if (data[key] !== undefined) patch[key] = data[key]
    }
    try {
        const [updated] = await exec(tx)
            .update(vendors)
            .set(patch)
            .where(eq(vendors.id, parsed.id))
            .returning()
        if (!updated) return [404, { message: 'Vendor not found.' }]
        return [200, shape(updated)]
    } catch (error) {
        console.error('Failed to update vendor: ', error)
        return mapDbError(error)
    }
}

module.exports.getVendorById = async (id, tx) => {
    const parsed = parseUuid(id)
    if (parsed.status !== 'ok') return idError(parsed, 'Vendor not found.')
    try {
        const vendor = await exec(tx).query.vendors.findFirst({
            where: eq(vendors.id, parsed.id),
        })
        if (!vendor) return [404, { message: 'Vendor not found.' }]
        return [200, shape(vendor)]
    } catch (error) {
        console.error('Failed to get vendor by id: ', error)
        return mapDbError(error)
    }
}

module.exports.archiveVendorById = async (vendorId, tx) => {
    const parsed = parseUuid(vendorId)
    if (parsed.status !== 'ok') return [404, { message: 'Not found.' }]
    try {
        const [updated] = await exec(tx)
            .update(vendors)
            .set({ archived: true, modifiedAt: now() })
            .where(eq(vendors.id, parsed.id))
            .returning()
        if (!updated) return [404, { message: 'Not found.' }]
        return [200]
    } catch (error) {
        console.error('Failed to archive vendor by id: ', error)
        return mapDbError(error)
    }
}
