import dayjs from '../../lib/dayjs'
import React, { useMemo, useState } from 'react'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import * as StatsAPI from '../../apis/StatsAPI'
import * as Types from './types'

const StatContext = React.createContext<Types.Context | any>({})

async function unwrap<T>(
    request: Promise<[true, T] | [false, string]>
): Promise<T> {
    const response = await request
    if (!response[0]) throw new Error(response[1] || 'Request failed')
    return response[1]
}

const StatContextProvider: React.FC<{ children: React.ReactNode }> = ({
    children,
}) => {
    const [dateRange, setDateRange] = useState<{
        startDate: number
        endDate: number
    }>({
        startDate: dayjs().startOf('month').unix(),
        endDate: dayjs().endOf('day').unix(),
    })
    const [search, setSearch] = useState<string>('')
    const { startDate, endDate } = dateRange

    const salesQuery = useQuery({
        queryKey: ['stats', 'sales', startDate, endDate],
        queryFn: () =>
            unwrap(StatsAPI.getTotalProductSales(startDate, endDate)),
        placeholderData: keepPreviousData,
    })
    const purchasesQuery = useQuery({
        queryKey: ['stats', 'purchases', startDate, endDate],
        queryFn: () =>
            unwrap(StatsAPI.getTotalProductPurchases(startDate, endDate)),
        placeholderData: keepPreviousData,
    })
    const expensesQuery = useQuery({
        queryKey: ['stats', 'expenses', startDate, endDate],
        queryFn: () => unwrap(StatsAPI.getTotalExpenses(startDate, endDate)),
        placeholderData: keepPreviousData,
    })
    const receivablesQuery = useQuery({
        queryKey: ['stats', 'receivables', startDate, endDate],
        queryFn: () =>
            unwrap(StatsAPI.getTotalReceivables(startDate, endDate)),
        placeholderData: keepPreviousData,
    })
    const salesReportsQuery = useQuery({
        queryKey: ['stats', 'sales-reports', startDate, endDate],
        queryFn: () => unwrap(StatsAPI.listSalesReports(startDate, endDate)),
        placeholderData: keepPreviousData,
    })
    const costReportsQuery = useQuery({
        queryKey: ['stats', 'cost-reports', startDate, endDate],
        queryFn: () => unwrap(StatsAPI.listCostReports(startDate, endDate)),
        placeholderData: keepPreviousData,
    })

    const value: Types.Context = useMemo(
        () => ({
            costReports: costReportsQuery.data ?? [],
            costReportsLoading: costReportsQuery.isPending,
            dateRange,
            expensesLoading: expensesQuery.isPending,
            purchasesLoading: purchasesQuery.isPending,
            receivablesLoading: receivablesQuery.isPending,
            salesLoading: salesQuery.isPending,
            salesReports: salesReportsQuery.data ?? [],
            salesReportsLoading: salesReportsQuery.isPending,
            search,
            setDateRange,
            setSearch,
            totalExpenses: expensesQuery.data ?? null,
            totalProductPurchases: purchasesQuery.data ?? null,
            totalProductSales: salesQuery.data ?? null,
            totalReceivables: receivablesQuery.data ?? null,
        }),
        [
            costReportsQuery.data,
            costReportsQuery.isPending,
            dateRange,
            expensesQuery.data,
            expensesQuery.isPending,
            purchasesQuery.data,
            purchasesQuery.isPending,
            receivablesQuery.data,
            receivablesQuery.isPending,
            salesQuery.data,
            salesQuery.isPending,
            salesReportsQuery.data,
            salesReportsQuery.isPending,
            search,
        ]
    )

    return <StatContext.Provider value={value}>{children}</StatContext.Provider>
}

const useStatContext = () => React.useContext<Types.Context>(StatContext)

export { StatContext, StatContextProvider, useStatContext }
