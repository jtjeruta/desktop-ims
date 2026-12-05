'use client'

import { useMemo, useState } from 'react'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import clsx from 'clsx'
import {
    FaDownload,
    FaMoneyBill,
    FaMoneyBillWave,
    FaShoppingCart,
    FaStore,
} from 'react-icons/fa'
import SingleStatCounter, {
    SingleStatCounterType,
} from '../../components/SingleStatCounter/SingleStatCounter'
import UserLayout from '../../components/UserLayout/UserLayout'
import DateRangePicker from '../../components/DateRangePicker/DateRangePicker'
import {
    StatContextProvider,
    useStatContext,
} from '../../contexts/StatsContext/StatsContext'
import SearchBar from '../../components/SearchBar/SearchBar'
import SalesReportTable from '../../components/SalesReportTable/SalesReportTable'
import CostReportTable from '../../components/CostReportTable/CostReportTable'
import DailySalesChart from '../../components/ReportCharts/DailySalesChart'
import MarginBreakdown from '../../components/ReportCharts/MarginBreakdown'
import { percentOf } from '../../components/ReportCharts/format'
import * as StatsAPI from '../../apis/StatsAPI'
import { escapeRegExp } from '../../utils'
import { CostReport, SalesReport } from '../../contexts/StatsContext/types'

const ReportingContent = () => {
    const StatContext = useStatContext()
    const [page, setPage] = useState<number>(0)
    const [tab, setTab] = useState<'sales' | 'cost'>('sales')
    const [variant, setVariant] = useState('All Variants')
    const { startDate, endDate } = StatContext.dateRange
    const span = endDate - startDate
    const previousEnd = startDate - 1
    const previousStart = previousEnd - span

    const dailyQuery = useQuery({
        queryKey: ['stats', 'daily', startDate, endDate],
        queryFn: async () => {
            const response = await StatsAPI.getDailyStats(startDate, endDate)
            if (!response[0]) throw new Error(response[1] || 'Request failed')
            return response[1]
        },
        placeholderData: keepPreviousData,
    })
    const previousQuery = useQuery({
        queryKey: ['stats', 'previous', previousStart, previousEnd],
        queryFn: async () => {
            const [salesRes, costRes, expenseRes, receivableRes] =
                await Promise.all([
                    StatsAPI.getTotalProductSales(previousStart, previousEnd),
                    StatsAPI.getTotalProductPurchases(
                        previousStart,
                        previousEnd
                    ),
                    StatsAPI.getTotalExpenses(previousStart, previousEnd),
                    StatsAPI.getTotalReceivables(previousStart, previousEnd),
                ])
            if (
                !salesRes[0] ||
                !costRes[0] ||
                !expenseRes[0] ||
                !receivableRes[0]
            ) {
                throw new Error('Failed to load the previous window')
            }
            return {
                sales: salesRes[1],
                cost: costRes[1],
                expenses: expenseRes[1],
                receivables: receivableRes[1],
            }
        },
        placeholderData: keepPreviousData,
    })

    const days = dailyQuery.data ?? []
    const previous = previousQuery.data ?? null
    const sales = StatContext.totalProductSales ?? 0
    const cost = StatContext.totalProductPurchases ?? 0
    const expenses = StatContext.totalExpenses ?? 0
    const receivables = StatContext.totalReceivables ?? 0

    const activeReports =
        tab === 'sales' ? StatContext.salesReports : StatContext.costReports
    const variants = useMemo(() => {
        const names = new Set(
            (activeReports || []).map((report) => report.variant).filter(Boolean)
        )
        return ['All Variants', ...[...names].sort()]
    }, [activeReports])

    const topVariant = useMemo(() => {
        const totals = new Map<string, number>()
        for (const report of StatContext.salesReports || []) {
            totals.set(report.variant, (totals.get(report.variant) || 0) + report.qty)
        }
        let name = '—'
        let qty = 0
        let all = 0
        totals.forEach((value, key) => {
            all += value
            if (value > qty) {
                qty = value
                name = key
            }
        })
        return { name, share: all ? qty / all : null }
    }, [StatContext.salesReports])

    const delta = (current: number, prior: number | undefined) => {
        if (prior == null || prior === 0) return null
        return (current - prior) / prior
    }

    const selectedVariant = variants.includes(variant) ? variant : 'All Variants'
    const costShare = percentOf(cost, sales)
    const receivableShare = percentOf(receivables, sales)
    const singleStatCounters: SingleStatCounterType[] = [
        {
            title: 'Total Sales',
            total: sales,
            loading: StatContext.salesLoading,
            icon: FaShoppingCart,
            iconClass: 'bg-orange-50 text-orange-700',
            caption: `${StatContext.salesReports.length} line items`,
            delta: delta(sales, previous?.sales),
        },
        {
            title: 'Total Cost',
            total: cost,
            loading: StatContext.purchasesLoading,
            icon: FaStore,
            iconClass: 'bg-stone-100 text-stone-600',
            caption:
                costShare == null
                    ? undefined
                    : `${(costShare * 100).toFixed(1)}% of gross sales`,
            delta: delta(cost, previous?.cost),
            invertDelta: true,
        },
        {
            title: 'Total Expenses',
            total: expenses,
            loading: StatContext.expensesLoading,
            icon: FaMoneyBill,
            iconClass: 'bg-slate-100 text-slate-600',
            caption: 'Operating overhead',
            delta: delta(expenses, previous?.expenses),
            invertDelta: true,
        },
        {
            title: 'Total Receivables',
            total: receivables,
            loading: StatContext.receivablesLoading,
            icon: FaMoneyBillWave,
            iconClass: 'bg-amber-50 text-amber-700',
            caption:
                receivableShare == null
                    ? undefined
                    : `${(receivableShare * 100).toFixed(1)}% pending collection`,
            delta: delta(receivables, previous?.receivables),
        },
    ]

    const exportCsv = () => {
        const source = tab === 'sales' ? StatContext.salesReports : StatContext.costReports
        const regex = new RegExp(escapeRegExp(StatContext.search), 'igm')
        const rows = (source || []).filter((report) => {
            const matchesText = [report.productName, report.variant].some((item) =>
                regex.test(`${item}`)
            )
            const matchesVariant =
                selectedVariant === 'All Variants' ||
                report.variant === selectedVariant
            return matchesText && matchesVariant
        })
        const header = [
            'Product',
            'Variant',
            'Quantity',
            'Original Price',
            'Price',
            'Average',
            'Variance',
        ]
        const lines = rows.map((report) => {
            const price = report.price
            const average =
                'avePrice' in report
                    ? (report as SalesReport).avePrice
                    : (report as CostReport).aveCost
            const ratio = report.originalPrice
                ? (price - report.originalPrice) / report.originalPrice
                : ''
            return [
                report.productName,
                report.variant,
                report.qty,
                report.originalPrice,
                price,
                average,
                ratio === '' ? '' : ratio,
            ]
                .map((value) => `"${String(value).replace(/"/g, '""')}"`)
                .join(',')
        })
        const blob = new Blob([[header.join(','), ...lines].join('\n')], {
            type: 'text/csv',
        })
        const url = URL.createObjectURL(blob)
        const link = document.createElement('a')
        link.href = url
        link.download = `${tab}-reports.csv`
        link.click()
        URL.revokeObjectURL(url)
    }

    return (
        <UserLayout>
            <div className="mb-6 flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
                <div>
                    <h1 className="text-3xl font-semibold tracking-tight text-slate-900">
                        Reporting
                    </h1>
                    <p className="mt-1 max-w-xl text-sm text-gray-500">
                        Sales performance, inventory cost movements, and net margin
                        summary.
                    </p>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                    <SearchBar
                        placeholder="Search products..."
                        onSearch={(searchText) => {
                            StatContext.setSearch(searchText)
                            setPage(0)
                        }}
                        inputClass="!h-10 !rounded-lg !border-[#ece7df] !bg-white"
                    />
                    <DateRangePicker
                        onChange={(start, end) => {
                            StatContext.setDateRange({
                                startDate: start,
                                endDate: end,
                            })
                            setPage(0)
                        }}
                        defaultStartDate={StatContext.dateRange.startDate}
                        defaultEndDate={StatContext.dateRange.endDate}
                    />
                    <button
                        type="button"
                        className="inline-flex h-10 items-center gap-2 rounded-lg bg-slate-900 px-4 text-sm text-white cursor-pointer"
                        onClick={exportCsv}
                    >
                        <FaDownload />
                        Export CSV
                    </button>
                </div>
            </div>

            <div className="flex flex-col gap-6">
                <div className="flex flex-wrap gap-4">
                    {singleStatCounters.map((stat) => (
                        <SingleStatCounter key={stat.title} {...stat} />
                    ))}
                </div>

                <div className="grid gap-4 xl:grid-cols-[minmax(0,1.4fr)_minmax(280px,0.8fr)]">
                    <DailySalesChart days={days} />
                    <MarginBreakdown
                        sales={sales}
                        cost={cost}
                        expenses={expenses}
                        topVariant={topVariant.name}
                        topVariantShare={topVariant.share}
                    />
                </div>

                <div className="rounded-2xl border border-[#ece7df] bg-white shadow-sm">
                    <div className="flex flex-col gap-3 border-b border-[#f3eee7] px-4 py-3 md:flex-row md:items-center md:justify-between">
                        <div className="flex gap-4 text-sm">
                            <TabButton
                                active={tab === 'sales'}
                                onClick={() => {
                                    setTab('sales')
                                    setVariant('All Variants')
                                    setPage(0)
                                }}
                            >
                                Sales Reports
                            </TabButton>
                            <TabButton
                                active={tab === 'cost'}
                                onClick={() => {
                                    setTab('cost')
                                    setVariant('All Variants')
                                    setPage(0)
                                }}
                            >
                                Cost Reports
                            </TabButton>
                        </div>
                        <div className="flex flex-wrap gap-2">
                            {variants.map((name) => (
                                <button
                                    key={name}
                                    type="button"
                                    className={clsx(
                                        'rounded-full px-3 py-1 text-xs cursor-pointer',
                                        selectedVariant === name
                                            ? 'bg-slate-900 text-white'
                                            : 'bg-[#f6f1ea] text-gray-600'
                                    )}
                                    onClick={() => {
                                        setVariant(name)
                                        setPage(0)
                                    }}
                                >
                                    {name}
                                </button>
                            ))}
                        </div>
                    </div>
                    {tab === 'sales' ? (
                        <SalesReportTable
                            page={page}
                            setPage={setPage}
                            variant={selectedVariant}
                        />
                    ) : (
                        <CostReportTable
                            page={page}
                            setPage={setPage}
                            variant={selectedVariant}
                        />
                    )}
                </div>
            </div>
        </UserLayout>
    )
}

const TabButton = ({
    active,
    onClick,
    children,
}: {
    active: boolean
    onClick: () => void
    children: string
}) => (
    <button
        type="button"
        className={clsx(
            'border-b-2 pb-2 cursor-pointer',
            active
                ? 'border-slate-900 font-medium text-slate-900'
                : 'border-transparent text-gray-400'
        )}
        onClick={onClick}
    >
        {children}
    </button>
)

const Reporting = () => (
    <StatContextProvider>
        <ReportingContent />
    </StatContextProvider>
)

export default Reporting
