const { adapt } = require('./http')
const Auth = require('./handlers/auth-controller')
const User = require('./handlers/user-controller')
const Product = require('./handlers/product-controller')
const Variant = require('./handlers/variant-controller')
const Warehouse = require('./handlers/warehouse-controller')
const Vendor = require('./handlers/vendor-controller')
const PurchaseOrder = require('./handlers/purchase-order-controller')
const Customer = require('./handlers/customer-controller')
const SalesOrder = require('./handlers/sales-order-controller')
const Stat = require('./handlers/stat-controller')
const Expense = require('./handlers/expense-controller')
const Receivable = require('./handlers/receivable-controller')
const Task = require('./handlers/task-controller')
const Backup = require('./handlers/backup-controller')

const routes = [
    {
        key: 'healthCheck',
        method: 'GET',
        path: '/api/v1/tasks/health-check',
        handler: adapt(Task.healthCheck, {
            path: '/api/v1/tasks/health-check',
        }),
    },
    {
        key: 'login',
        method: 'POST',
        path: '/api/v1/auth/login',
        handler: adapt(Auth.login, {
            path: '/api/v1/auth/login',
            limit: 'login',
        }),
    },
    {
        key: 'verifyToken',
        method: 'POST',
        path: '/api/v1/auth/verify-token',
        handler: adapt(Auth.verifyToken, {
            path: '/api/v1/auth/verify-token',
        }),
    },
    {
        key: 'setup',
        method: 'POST',
        path: '/api/v1/auth/setup',
        handler: adapt(Auth.setup, { path: '/api/v1/auth/setup' }),
    },
    {
        key: 'needsSetup',
        method: 'GET',
        path: '/api/v1/auth/needs-setup',
        handler: adapt(Auth.needsSetup, {
            path: '/api/v1/auth/needs-setup',
        }),
    },
    {
        key: 'forgotPassword',
        method: 'POST',
        path: '/api/v1/auth/forgot-password',
        handler: adapt(Auth.forgotPassword, {
            path: '/api/v1/auth/forgot-password',
            limit: 'forgot-password',
        }),
    },
    {
        key: 'listBackups',
        method: 'GET',
        path: '/api/v1/backups',
        handler: adapt(Backup.listBackups, {
            path: '/api/v1/backups',
            auth: 'admin',
        }),
    },
    {
        key: 'backupDB',
        method: 'POST',
        path: '/api/v1/backups',
        handler: adapt(Backup.backupDB, {
            path: '/api/v1/backups',
            auth: 'admin',
        }),
    },
    {
        key: 'restoreDB',
        method: 'POST',
        path: '/api/v1/backups/restore',
        handler: adapt(Backup.restoreDB, {
            path: '/api/v1/backups/restore',
            auth: 'admin',
        }),
    },
    {
        key: 'createUser',
        method: 'POST',
        path: '/api/v1/users',
        handler: adapt(User.createUser, {
            path: '/api/v1/users',
            auth: 'admin',
        }),
    },
    {
        key: 'listUsers',
        method: 'GET',
        path: '/api/v1/users',
        handler: adapt(User.listUsers, {
            path: '/api/v1/users',
            auth: 'admin',
        }),
    },
    {
        key: 'updateUser',
        method: 'PUT',
        path: '/api/v1/users/:userId',
        handler: adapt(User.updateUser, {
            path: '/api/v1/users/:userId',
            auth: 'admin',
        }),
    },
    {
        key: 'archiveUser',
        method: 'DELETE',
        path: '/api/v1/users/:userId',
        handler: adapt(User.archiveUser, {
            path: '/api/v1/users/:userId',
            auth: 'admin',
        }),
    },
    {
        key: 'changePassword',
        method: 'PUT',
        path: '/api/v1/users/:userId/password',
        handler: adapt(User.changePassword, {
            path: '/api/v1/users/:userId/password',
            auth: 'admin',
        }),
    },
    {
        key: 'getProduct',
        method: 'GET',
        path: '/api/v1/products/:productId',
        handler: adapt(Product.getProduct, {
            path: '/api/v1/products/:productId',
            auth: 'admin',
        }),
    },
    {
        key: 'listProducts',
        method: 'GET',
        path: '/api/v1/products',
        handler: adapt(Product.listProducts, {
            path: '/api/v1/products',
            auth: 'user',
        }),
    },
    {
        key: 'createProduct',
        method: 'POST',
        path: '/api/v1/products',
        handler: adapt(Product.createProduct, {
            path: '/api/v1/products',
            auth: 'admin',
        }),
    },
    {
        key: 'updateProduct',
        method: 'PUT',
        path: '/api/v1/products/:productId',
        handler: adapt(Product.updateProduct, {
            path: '/api/v1/products/:productId',
            auth: 'admin',
        }),
    },
    {
        key: 'transferStock',
        method: 'PUT',
        path: '/api/v1/products/:productId/transfer-stock',
        handler: adapt(Product.transferStock, {
            path: '/api/v1/products/:productId/transfer-stock',
            auth: 'admin',
        }),
    },
    {
        key: 'createVariant',
        method: 'POST',
        path: '/api/v1/products/:productId/variants',
        handler: adapt(Variant.createVariant, {
            path: '/api/v1/products/:productId/variants',
            auth: 'admin',
        }),
    },
    {
        key: 'deleteVariant',
        method: 'DELETE',
        path: '/api/v1/variants/:variantId',
        handler: adapt(Variant.deleteVariant, {
            path: '/api/v1/variants/:variantId',
            auth: 'admin',
        }),
    },
    {
        key: 'listWarehouses',
        method: 'GET',
        path: '/api/v1/warehouses',
        handler: adapt(Warehouse.listWarehouses, {
            path: '/api/v1/warehouses',
            auth: 'user',
        }),
    },
    {
        key: 'getWarehouse',
        method: 'GET',
        path: '/api/v1/warehouses/:warehouseId',
        handler: adapt(Warehouse.getWarehouse, {
            path: '/api/v1/warehouses/:warehouseId',
            auth: 'admin',
        }),
    },
    {
        key: 'createWarehouse',
        method: 'POST',
        path: '/api/v1/warehouses',
        handler: adapt(Warehouse.createWarehouse, {
            path: '/api/v1/warehouses',
            auth: 'admin',
        }),
    },
    {
        key: 'updateWarehouse',
        method: 'PUT',
        path: '/api/v1/warehouses/:warehouseId',
        handler: adapt(Warehouse.updateWarehouse, {
            path: '/api/v1/warehouses/:warehouseId',
            auth: 'admin',
        }),
    },
    {
        key: 'deleteWarehouse',
        method: 'DELETE',
        path: '/api/v1/warehouses/:warehouseId',
        handler: adapt(Warehouse.deleteWarehouse, {
            path: '/api/v1/warehouses/:warehouseId',
            auth: 'admin',
        }),
    },
    {
        key: 'listVendors',
        method: 'GET',
        path: '/api/v1/vendors',
        handler: adapt(Vendor.listVendors, {
            path: '/api/v1/vendors',
            auth: 'admin',
        }),
    },
    {
        key: 'createVendor',
        method: 'POST',
        path: '/api/v1/vendors',
        handler: adapt(Vendor.createVendor, {
            path: '/api/v1/vendors',
            auth: 'admin',
        }),
    },
    {
        key: 'updateVendor',
        method: 'PUT',
        path: '/api/v1/vendors/:vendorId',
        handler: adapt(Vendor.updateVendor, {
            path: '/api/v1/vendors/:vendorId',
            auth: 'admin',
        }),
    },
    {
        key: 'archiveVendor',
        method: 'DELETE',
        path: '/api/v1/vendors/:vendorId',
        handler: adapt(Vendor.archiveVendor, {
            path: '/api/v1/vendors/:vendorId',
            auth: 'admin',
        }),
    },
    {
        key: 'listPurchaseOrders',
        method: 'GET',
        path: '/api/v1/purchase-orders',
        handler: adapt(PurchaseOrder.listPurchaseOrders, {
            path: '/api/v1/purchase-orders',
            auth: 'admin',
        }),
    },
    {
        key: 'getPurchaseOrder',
        method: 'GET',
        path: '/api/v1/purchase-orders/:orderId',
        handler: adapt(PurchaseOrder.getPurchaseOrder, {
            path: '/api/v1/purchase-orders/:orderId',
            auth: 'admin',
            alias: { purchaseOrderId: 'orderId' },
        }),
    },
    {
        key: 'updatePurchaseOrder',
        method: 'PUT',
        path: '/api/v1/purchase-orders/:orderId',
        handler: adapt(PurchaseOrder.updatePurchaseOrder, {
            path: '/api/v1/purchase-orders/:orderId',
            auth: 'admin',
            alias: { purchaseOrderId: 'orderId' },
        }),
    },
    {
        key: 'createPurchaseOrder',
        method: 'POST',
        path: '/api/v1/purchase-orders',
        handler: adapt(PurchaseOrder.createPurchaseOrder, {
            path: '/api/v1/purchase-orders',
            auth: 'admin',
        }),
    },
    {
        key: 'deletePurchaseOrder',
        method: 'DELETE',
        path: '/api/v1/purchase-orders/:orderId',
        handler: adapt(PurchaseOrder.deletePurchaseOrder, {
            path: '/api/v1/purchase-orders/:orderId',
            auth: 'admin',
        }),
    },
    {
        key: 'listCustomers',
        method: 'GET',
        path: '/api/v1/customers',
        handler: adapt(Customer.listCustomers, {
            path: '/api/v1/customers',
            auth: 'user',
        }),
    },
    {
        key: 'createCustomer',
        method: 'POST',
        path: '/api/v1/customers',
        handler: adapt(Customer.createCustomer, {
            path: '/api/v1/customers',
            auth: 'user',
        }),
    },
    {
        key: 'updateCustomer',
        method: 'PUT',
        path: '/api/v1/customers/:customerId',
        handler: adapt(Customer.updateCustomer, {
            path: '/api/v1/customers/:customerId',
            auth: 'user',
        }),
    },
    {
        key: 'listSalesOrders',
        method: 'GET',
        path: '/api/v1/sales-orders',
        handler: adapt(SalesOrder.listSalesOrders, {
            path: '/api/v1/sales-orders',
            auth: 'user',
        }),
    },
    {
        key: 'getSalesOrder',
        method: 'GET',
        path: '/api/v1/sales-orders/:orderId',
        handler: adapt(SalesOrder.getSalesOrder, {
            path: '/api/v1/sales-orders/:orderId',
            auth: 'user',
            alias: { salesOrderId: 'orderId' },
        }),
    },
    {
        key: 'updateSalesOrder',
        method: 'PUT',
        path: '/api/v1/sales-orders/:orderId',
        handler: adapt(SalesOrder.updateSalesOrder, {
            path: '/api/v1/sales-orders/:orderId',
            auth: 'user',
            alias: { salesOrderId: 'orderId' },
        }),
    },
    {
        key: 'createSalesOrder',
        method: 'POST',
        path: '/api/v1/sales-orders',
        handler: adapt(SalesOrder.createSalesOrder, {
            path: '/api/v1/sales-orders',
            auth: 'user',
        }),
    },
    {
        key: 'deleteSalesOrder',
        method: 'DELETE',
        path: '/api/v1/sales-orders/:orderId',
        handler: adapt(SalesOrder.deleteSalesOrder, {
            path: '/api/v1/sales-orders/:orderId',
            auth: 'user',
        }),
    },
    {
        key: 'getTotalProductSales',
        method: 'GET',
        path: '/api/v1/stats/total-product-sales',
        handler: adapt(Stat.getTotalProductSales, {
            path: '/api/v1/stats/total-product-sales',
            auth: 'admin',
        }),
    },
    {
        key: 'getTotalProductPurchases',
        method: 'GET',
        path: '/api/v1/stats/total-product-purchases',
        handler: adapt(Stat.getTotalProductPurchases, {
            path: '/api/v1/stats/total-product-purchases',
            auth: 'admin',
        }),
    },
    {
        key: 'listProductSalesReports',
        method: 'GET',
        path: '/api/v1/stats/sales-reports',
        handler: adapt(Stat.listProductSalesReports, {
            path: '/api/v1/stats/sales-reports',
            auth: 'admin',
        }),
    },
    {
        key: 'listProductPurchaseReports',
        method: 'GET',
        path: '/api/v1/stats/purchase-reports',
        handler: adapt(Stat.listProductPurchaseReports, {
            path: '/api/v1/stats/purchase-reports',
            auth: 'admin',
        }),
    },
    {
        key: 'getTotalExpenses',
        method: 'GET',
        path: '/api/v1/stats/total-expenses',
        handler: adapt(Stat.getTotalExpenses, {
            path: '/api/v1/stats/total-expenses',
            auth: 'admin',
        }),
    },
    {
        key: 'getTotalReceivables',
        method: 'GET',
        path: '/api/v1/stats/total-receivables',
        handler: adapt(Stat.getTotalReceivables, {
            path: '/api/v1/stats/total-receivables',
            auth: 'admin',
        }),
    },
    {
        key: 'getDailyStats',
        method: 'GET',
        path: '/api/v1/stats/daily',
        handler: adapt(Stat.getDailyStats, {
            path: '/api/v1/stats/daily',
            auth: 'admin',
        }),
    },
    {
        key: 'listExpenses',
        method: 'GET',
        path: '/api/v1/expenses',
        handler: adapt(Expense.listExpenses, {
            path: '/api/v1/expenses',
            auth: 'admin',
        }),
    },
    {
        key: 'createExpense',
        method: 'POST',
        path: '/api/v1/expenses',
        handler: adapt(Expense.createExpense, {
            path: '/api/v1/expenses',
            auth: 'admin',
        }),
    },
    {
        key: 'updateExpense',
        method: 'PUT',
        path: '/api/v1/expenses/:expenseId',
        handler: adapt(Expense.updateExpense, {
            path: '/api/v1/expenses/:expenseId',
            auth: 'admin',
        }),
    },
    {
        key: 'deleteExpense',
        method: 'DELETE',
        path: '/api/v1/expenses/:expenseId',
        handler: adapt(Expense.deleteExpense, {
            path: '/api/v1/expenses/:expenseId',
            auth: 'admin',
        }),
    },
    {
        key: 'listReceivables',
        method: 'GET',
        path: '/api/v1/receivables',
        handler: adapt(Receivable.listReceivables, {
            path: '/api/v1/receivables',
            auth: 'admin',
        }),
    },
    {
        key: 'createReceivable',
        method: 'POST',
        path: '/api/v1/receivables',
        handler: adapt(Receivable.createReceivable, {
            path: '/api/v1/receivables',
            auth: 'admin',
        }),
    },
    {
        key: 'updateReceivable',
        method: 'PUT',
        path: '/api/v1/receivables/:receivableId',
        handler: adapt(Receivable.updateReceivable, {
            path: '/api/v1/receivables/:receivableId',
            auth: 'admin',
        }),
    },
    {
        key: 'deleteReceivable',
        method: 'DELETE',
        path: '/api/v1/receivables/:receivableId',
        handler: adapt(Receivable.deleteReceivable, {
            path: '/api/v1/receivables/:receivableId',
            auth: 'admin',
        }),
    },
]

function specificity(routePath) {
    return routePath.split('/').reduce((score, part) => {
        if (!part) return score
        return score + (part.startsWith(':') ? 1 : 10)
    }, 0)
}

const ordered = [...routes].sort(
    (a, b) => specificity(b.path) - specificity(a.path)
)

function match(method, pathname) {
    for (const route of ordered) {
        if (route.method !== method) continue
        const source = route.path.replace(/:[^/]+/g, '([^/]+)')
        if (new RegExp(`^${source}$`).test(pathname)) return route.handler
    }
    return null
}

const exported = { routes, match }
for (const route of routes) exported[route.key] = route.handler

module.exports = exported
