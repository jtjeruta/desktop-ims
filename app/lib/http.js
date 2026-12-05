const { dbConnect } = require('./db')
const { requireUser, requireAdmin } = require('./auth')
const { rateLimit } = require('./rate-limit')

function paramsFrom(pattern, pathname) {
    const names = []
    const source = pattern.replace(/:([^/]+)/g, (_, name) => {
        names.push(name)
        return '([^/]+)'
    })
    const matched = pathname.match(new RegExp(`^${source}$`))
    const params = {}
    if (!matched) return params
    names.forEach((name, index) => {
        params[name] = decodeURIComponent(matched[index + 1])
    })
    return params
}

async function readBody(request) {
    if (request.method === 'GET' || request.method === 'HEAD') return {}
    const text = await request.text()
    if (!text) return {}
    try {
        return JSON.parse(text) ?? {}
    } catch {
        return undefined
    }
}

function adapt(fn, options = {}) {
    return async function (request, context) {
        if (options.limit) {
            const blocked = rateLimit(request, options.limit)
            if (blocked) return blocked
        }

        try {
            await dbConnect()
        } catch (error) {
            console.error(error)
            return Response.json(
                { message: 'Database unavailable.' },
                { status: 500 }
            )
        }

        let user = null
        if (options.auth) {
            user = await (options.auth === 'admin'
                ? requireAdmin(request)
                : requireUser(request))
            if (user instanceof Response) return user
        }

        let params = {}
        if (context?.params) params = { ...(await context.params) }
        else if (options.path) {
            params = paramsFrom(options.path, new URL(request.url).pathname)
        }
        if (options.alias) {
            for (const [name, source] of Object.entries(options.alias)) {
                if (params[source] != null) params[name] = params[source]
            }
        }

        const body = await readBody(request)
        if (body === undefined) {
            return Response.json({ message: 'Invalid JSON.' }, { status: 400 })
        }

        const query = Object.fromEntries(new URL(request.url).searchParams)
        return fn({ body, params, query, con: user })
    }
}

module.exports = { adapt }
