import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const routes = require('../../../../../lib/route-table.js')

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

export const GET = routes.getPurchaseOrder
export const PUT = routes.updatePurchaseOrder
export const DELETE = routes.deletePurchaseOrder
