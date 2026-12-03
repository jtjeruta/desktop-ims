const { match } = require('../lib/route-table')

function request() {
    return {
        get: (path) => chain('GET', path),
        post: (path) => chain('POST', path),
        put: (path) => chain('PUT', path),
        delete: (path) => chain('DELETE', path),
    }
}

function chain(method, path) {
    const state = { method, path, body: undefined, headers: {} }
    const api = {
        send(body) {
            state.body = body
            return api
        },
        set(name, value) {
            state.headers[name] = value
            return api
        },
        then(resolve, reject) {
            return run(state).then(resolve, reject)
        },
    }
    return api
}

async function run(state) {
    const url = new URL(state.path, 'http://localhost')
    const headers = { ...state.headers }
    const init = { method: state.method, headers }
    if (state.body !== undefined) {
        init.body = JSON.stringify(state.body)
        headers['content-type'] = 'application/json'
    }

    const webRequest = new Request(url, init)
    const handler = match(state.method, url.pathname)
    if (!handler) {
        return {
            statusCode: 404,
            body: { message: 'Not found' },
            text: 'Not found',
        }
    }

    const response = await handler(webRequest)
    const text = await response.text()
    const type = response.headers.get('content-type') || ''
    let body = {}
    if (type.includes('json') && text) body = JSON.parse(text)
    return { statusCode: response.status, body, text }
}

module.exports = request
