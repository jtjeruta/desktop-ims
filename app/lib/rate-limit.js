const WINDOW_MS = 15 * 60 * 1000
const LIMIT = 30
const hits = new Map()

function rateLimit(request, key) {
    if (process.env.NODE_ENV === 'test') return null

    const now = Date.now()
    const ip = request.headers.get('x-forwarded-for') || 'local'
    const id = `${key}:${ip}`
    const recent = (hits.get(id) || []).filter((time) => now - time < WINDOW_MS)

    if (recent.length >= LIMIT) {
        return Response.json(
            { message: 'Too many attempts. Try again later.' },
            { status: 429 }
        )
    }

    recent.push(now)
    hits.set(id, recent)
    return null
}

module.exports = { rateLimit }
