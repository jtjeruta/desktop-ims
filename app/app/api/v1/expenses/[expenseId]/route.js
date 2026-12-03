import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const routes = require('../../../../../lib/route-table.js')

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

export const PUT = routes.updateExpense
export const DELETE = routes.deleteExpense
