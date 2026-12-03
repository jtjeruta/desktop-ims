import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const routes = require('../../../../../lib/route-table.js')

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

export const PUT = routes.updateReceivable
export const DELETE = routes.deleteReceivable
