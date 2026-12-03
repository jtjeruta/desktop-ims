import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const routes = require('../../../../../lib/route-table.js')

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

export const GET = routes.getSalesOrder
export const PUT = routes.updateSalesOrder
export const DELETE = routes.deleteSalesOrder
