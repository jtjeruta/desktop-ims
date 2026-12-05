const { relations, sql } = require('drizzle-orm')
const {
    boolean,
    check,
    doublePrecision,
    integer,
    pgTable,
    primaryKey,
    text,
    uniqueIndex,
    uuid,
} = require('drizzle-orm/pg-core')

const users = pgTable(
    'users',
    {
        id: uuid('id').primaryKey().defaultRandom(),
        email: text('email').notNull(),
        username: text('username').notNull(),
        firstName: text('first_name').notNull(),
        lastName: text('last_name').notNull(),
        password: text('password').notNull(),
        role: text('role').notNull(),
        archived: boolean('archived').notNull().default(false),
    },
    (table) => [
        uniqueIndex('users_email_unique').on(table.email),
        uniqueIndex('users_username_unique').on(table.username),
        check('users_role_check', sql`${table.role} in ('admin', 'employee')`),
    ]
)

const customers = pgTable(
    'customers',
    {
        id: uuid('id').primaryKey().defaultRandom(),
        name: text('name').notNull(),
        phone: text('phone'),
        email: text('email'),
        address: text('address'),
        createdAt: integer('created_at').notNull(),
        modifiedAt: integer('modified_at').notNull(),
    },
    (table) => [uniqueIndex('customers_name_unique').on(table.name)]
)

const vendors = pgTable(
    'vendors',
    {
        id: uuid('id').primaryKey().defaultRandom(),
        name: text('name').notNull(),
        phone: text('phone'),
        email: text('email'),
        address: text('address'),
        remarks: text('remarks'),
        archived: boolean('archived').notNull().default(false),
        createdAt: integer('created_at').notNull(),
        modifiedAt: integer('modified_at').notNull(),
    },
    (table) => [uniqueIndex('vendors_name_unique').on(table.name)]
)

const products = pgTable(
    'products',
    {
        id: uuid('id').primaryKey().defaultRandom(),
        name: text('name').notNull(),
        company: text('company'),
        category: text('category'),
        subCategory: text('sub_category'),
        sellingPrice: doublePrecision('selling_price').notNull(),
        costPrice: doublePrecision('cost_price').notNull(),
        published: boolean('published').notNull(),
        sku: text('sku').notNull(),
        stock: integer('stock').notNull(),
        reorderPoint: integer('reorder_point').notNull(),
        archived: boolean('archived').notNull().default(false),
        modifiedBy: uuid('modified_by').references(() => users.id, {
            onDelete: 'set null',
        }),
        createdAt: integer('created_at').notNull(),
        modifiedAt: integer('modified_at').notNull(),
    },
    (table) => [
        check('products_selling_price_check', sql`${table.sellingPrice} >= 0`),
        check('products_cost_price_check', sql`${table.costPrice} >= 0`),
        check('products_reorder_point_check', sql`${table.reorderPoint} >= 0`),
    ]
)

const variants = pgTable(
    'variants',
    {
        id: uuid('id').primaryKey().defaultRandom(),
        name: text('name').notNull(),
        quantity: integer('quantity').notNull(),
        productId: uuid('product_id')
            .notNull()
            .references(() => products.id, { onDelete: 'cascade' }),
        createdAt: integer('created_at').notNull(),
        modifiedAt: integer('modified_at').notNull(),
    },
    (table) => [
        uniqueIndex('variants_product_name_unique').on(
            table.productId,
            table.name
        ),
        check('variants_quantity_check', sql`${table.quantity} >= 0`),
    ]
)

const warehouses = pgTable(
    'warehouses',
    {
        id: uuid('id').primaryKey().defaultRandom(),
        name: text('name').notNull(),
        createdAt: integer('created_at').notNull(),
        modifiedAt: integer('modified_at').notNull(),
    },
    (table) => [uniqueIndex('warehouses_name_unique').on(table.name)]
)

const warehouseStock = pgTable(
    'warehouse_stock',
    {
        warehouseId: uuid('warehouse_id')
            .notNull()
            .references(() => warehouses.id, { onDelete: 'cascade' }),
        productId: uuid('product_id')
            .notNull()
            .references(() => products.id, { onDelete: 'cascade' }),
        stock: integer('stock').notNull(),
    },
    (table) => [primaryKey({ columns: [table.warehouseId, table.productId] })]
)

const salesOrders = pgTable('sales_orders', {
    id: uuid('id').primaryKey().defaultRandom(),
    customerId: uuid('customer_id').references(() => customers.id, {
        onDelete: 'set null',
    }),
    total: doublePrecision('total').notNull(),
    remarks: text('remarks'),
    orderDate: integer('order_date'),
    invoiceNumber: text('invoice_number'),
    createdAt: integer('created_at').notNull(),
    modifiedAt: integer('modified_at').notNull(),
})

const salesOrderLines = pgTable(
    'sales_order_lines',
    {
        id: uuid('id').primaryKey().defaultRandom(),
        orderId: uuid('order_id')
            .notNull()
            .references(() => salesOrders.id, { onDelete: 'cascade' }),
        clientId: text('client_id').notNull(),
        productId: uuid('product_id').notNull().references(() => products.id),
        quantity: integer('quantity').notNull(),
        itemPrice: doublePrecision('item_price').notNull(),
        totalPrice: doublePrecision('total_price').notNull(),
        warehouseId: uuid('warehouse_id').references(() => warehouses.id, {
            onDelete: 'set null',
        }),
        variantName: text('variant_name'),
        variantQuantity: doublePrecision('variant_quantity'),
        position: integer('position').notNull(),
    },
    (table) => [
        check('sales_order_lines_quantity_check', sql`${table.quantity} >= 0`),
        check('sales_order_lines_item_price_check', sql`${table.itemPrice} >= 0`),
        check('sales_order_lines_total_price_check', sql`${table.totalPrice} >= 0`),
    ]
)

const purchaseOrders = pgTable('purchase_orders', {
    id: uuid('id').primaryKey().defaultRandom(),
    vendorId: uuid('vendor_id').references(() => vendors.id, {
        onDelete: 'set null',
    }),
    total: doublePrecision('total').notNull(),
    remarks: text('remarks'),
    orderDate: integer('order_date'),
    invoiceNumber: text('invoice_number'),
    createdAt: integer('created_at').notNull(),
    modifiedAt: integer('modified_at').notNull(),
})

const purchaseOrderLines = pgTable(
    'purchase_order_lines',
    {
        id: uuid('id').primaryKey().defaultRandom(),
        orderId: uuid('order_id')
            .notNull()
            .references(() => purchaseOrders.id, { onDelete: 'cascade' }),
        clientId: text('client_id').notNull(),
        productId: uuid('product_id').notNull().references(() => products.id),
        quantity: integer('quantity').notNull(),
        itemPrice: doublePrecision('item_price').notNull(),
        totalPrice: doublePrecision('total_price').notNull(),
        warehouseId: uuid('warehouse_id').references(() => warehouses.id, {
            onDelete: 'set null',
        }),
        variantName: text('variant_name'),
        variantQuantity: doublePrecision('variant_quantity'),
        position: integer('position').notNull(),
    },
    (table) => [
        check(
            'purchase_order_lines_quantity_check',
            sql`${table.quantity} >= 0`
        ),
        check(
            'purchase_order_lines_item_price_check',
            sql`${table.itemPrice} >= 0`
        ),
        check(
            'purchase_order_lines_total_price_check',
            sql`${table.totalPrice} >= 0`
        ),
    ]
)

const expenses = pgTable('expenses', {
    id: uuid('id').primaryKey().defaultRandom(),
    name: text('name').notNull(),
    amount: doublePrecision('amount').notNull(),
    date: integer('date').notNull(),
    description: text('description'),
    userId: uuid('user_id').references(() => users.id, { onDelete: 'set null' }),
    createdAt: integer('created_at').notNull(),
    modifiedAt: integer('modified_at').notNull(),
})

const receivables = pgTable('receivables', {
    id: uuid('id').primaryKey().defaultRandom(),
    name: text('name').notNull(),
    amount: doublePrecision('amount').notNull(),
    date: integer('date').notNull(),
    description: text('description'),
    userId: uuid('user_id').references(() => users.id, { onDelete: 'set null' }),
    createdAt: integer('created_at').notNull(),
    modifiedAt: integer('modified_at').notNull(),
})

const usersRelations = relations(users, ({ many }) => ({
    expenses: many(expenses),
    receivables: many(receivables),
}))

const customersRelations = relations(customers, ({ many }) => ({
    salesOrders: many(salesOrders),
}))

const vendorsRelations = relations(vendors, ({ many }) => ({
    purchaseOrders: many(purchaseOrders),
}))

const productsRelations = relations(products, ({ many }) => ({
    variants: many(variants),
    stock: many(warehouseStock),
}))

const variantsRelations = relations(variants, ({ one }) => ({
    product: one(products, {
        fields: [variants.productId],
        references: [products.id],
    }),
}))

const warehousesRelations = relations(warehouses, ({ many }) => ({
    stock: many(warehouseStock),
}))

const warehouseStockRelations = relations(warehouseStock, ({ one }) => ({
    warehouse: one(warehouses, {
        fields: [warehouseStock.warehouseId],
        references: [warehouses.id],
    }),
    product: one(products, {
        fields: [warehouseStock.productId],
        references: [products.id],
    }),
}))

const salesOrdersRelations = relations(salesOrders, ({ one, many }) => ({
    customer: one(customers, {
        fields: [salesOrders.customerId],
        references: [customers.id],
    }),
    lines: many(salesOrderLines),
}))

const salesOrderLinesRelations = relations(salesOrderLines, ({ one }) => ({
    order: one(salesOrders, {
        fields: [salesOrderLines.orderId],
        references: [salesOrders.id],
    }),
    product: one(products, {
        fields: [salesOrderLines.productId],
        references: [products.id],
    }),
    warehouse: one(warehouses, {
        fields: [salesOrderLines.warehouseId],
        references: [warehouses.id],
    }),
}))

const purchaseOrdersRelations = relations(purchaseOrders, ({ one, many }) => ({
    vendor: one(vendors, {
        fields: [purchaseOrders.vendorId],
        references: [vendors.id],
    }),
    lines: many(purchaseOrderLines),
}))

const purchaseOrderLinesRelations = relations(purchaseOrderLines, ({ one }) => ({
    order: one(purchaseOrders, {
        fields: [purchaseOrderLines.orderId],
        references: [purchaseOrders.id],
    }),
    product: one(products, {
        fields: [purchaseOrderLines.productId],
        references: [products.id],
    }),
    warehouse: one(warehouses, {
        fields: [purchaseOrderLines.warehouseId],
        references: [warehouses.id],
    }),
}))

const expensesRelations = relations(expenses, ({ one }) => ({
    user: one(users, { fields: [expenses.userId], references: [users.id] }),
}))

const receivablesRelations = relations(receivables, ({ one }) => ({
    user: one(users, {
        fields: [receivables.userId],
        references: [users.id],
    }),
}))

module.exports = {
    users,
    customers,
    vendors,
    products,
    variants,
    warehouses,
    warehouseStock,
    salesOrders,
    salesOrderLines,
    purchaseOrders,
    purchaseOrderLines,
    expenses,
    receivables,
    usersRelations,
    customersRelations,
    vendorsRelations,
    productsRelations,
    variantsRelations,
    warehousesRelations,
    warehouseStockRelations,
    salesOrdersRelations,
    salesOrderLinesRelations,
    purchaseOrdersRelations,
    purchaseOrderLinesRelations,
    expensesRelations,
    receivablesRelations,
}
