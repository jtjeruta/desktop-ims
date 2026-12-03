const UUID =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

function extractId(value) {
    if (value == null || value === '') return null
    if (typeof value === 'string' || typeof value === 'number') {
        return String(value)
    }
    if (typeof value === 'object') {
        if (typeof value.id === 'string') return value.id
        if (typeof value._id === 'string') return value._id
        if (value._id != null && typeof value._id.toString === 'function') {
            const text = value._id.toString()
            if (text && text !== '[object Object]') return text
        }
    }
    return null
}

function parseUuid(value) {
    const id = extractId(value)
    if (id == null) return { status: 'missing' }
    if (!UUID.test(id)) return { status: 'invalid' }
    return { status: 'ok', id }
}

function idError(parsed, missingMessage) {
    if (parsed.status === 'invalid') return [404, { message: 'Not found.' }]
    return [404, { message: missingMessage }]
}

function uuidOrNull(value) {
    const parsed = parseUuid(value)
    return parsed.status === 'ok' ? parsed.id : null
}

function shape(row) {
    if (!row) return row
    return { ...row, _id: row.id }
}

function validationError(errors) {
    if (!errors || Object.keys(errors).length === 0) return null
    return [400, { message: 'Validation failed', errors }]
}

function required(errors, key, value) {
    if (value === undefined || value === null || value === '') {
        errors[key] = { message: `Path \`${key}\` is required.` }
    }
}

function minNumber(errors, key, value, message) {
    if (value === undefined || value === null || value === '') return
    if (typeof value !== 'number' || Number.isNaN(value) || value < 0) {
        errors[key] = { message }
    }
}

module.exports = {
    extractId,
    parseUuid,
    idError,
    uuidOrNull,
    shape,
    validationError,
    required,
    minNumber,
}
