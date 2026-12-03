export type SalesReport = {
    productId: string
    productName: string
    qty: number
    variant: string
    price: number
    originalPrice: number
    avePrice: number
    sku: string
}

export type CostReport = {
    productId: string
    productName: string
    qty: number
    variant: string
    price: number
    originalPrice: number
    aveCost: number
    sku: string
}

export type Context = {
    costReports: CostReport[]
    costReportsLoading: boolean
    dateRange: { startDate: number; endDate: number }
    setDateRange: React.Dispatch<
        React.SetStateAction<{ startDate: number; endDate: number }>
    >
    totalProductSales: number | null
    totalProductPurchases: number | null
    totalExpenses: number | null
    salesLoading: boolean
    purchasesLoading: boolean
    expensesLoading: boolean
    receivablesLoading: boolean
    salesReports: SalesReport[]
    salesReportsLoading: boolean
    search: string
    setSearch: React.Dispatch<React.SetStateAction<string>>
    totalReceivables: number | null
}
