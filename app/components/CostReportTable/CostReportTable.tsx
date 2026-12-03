import { Dispatch, FC, SetStateAction } from 'react'
import Link from 'next/link'
import clsx from 'clsx'
import { useAppContext } from '../../contexts/AppContext/AppContext'
import { useStatContext } from '../../contexts/StatsContext/StatsContext'
import { CostReport } from '../../contexts/StatsContext/types'
import { escapeRegExp, formatCurrency } from '../../utils'
import Table from '../Table/Table'
import { varianceLabel, varianceRatio } from '../ReportCharts/format'

type Props = {
    page: number
    setPage: Dispatch<SetStateAction<number>>
    variant: string
}

const CostReportTable: FC<Props> = (props) => {
    const AppContext = useAppContext()
    const StatContext = useStatContext()

    const filteredReports = (StatContext.costReports || []).filter((report) => {
        const regex = new RegExp(escapeRegExp(StatContext.search), 'igm')
        const matchesText = [report.productName, report.variant].some((item) =>
            regex.test(`${item}`)
        )
        const matchesVariant =
            props.variant === 'All Variants' || report.variant === props.variant
        return matchesText && matchesVariant
    })

    return (
        <Table
            defaultSort={0}
            page={props.page}
            handlePageChange={props.setPage}
            rows={filteredReports}
            loading={AppContext.isLoading('list-cost-reports')}
            columns={[
                {
                    title: 'Product',
                    format: (row) => {
                        const report = row as CostReport
                        return (
                            <Link
                                className="font-medium text-slate-800 hover:text-[#c45c26]"
                                href={`/inventory/${report.sku}`}
                            >
                                {report.productName}
                            </Link>
                        )
                    },
                    sort: (report) => report.productName,
                },
                {
                    title: 'Variant',
                    format: (row) => {
                        const report = row as CostReport
                        return (
                            <span className="rounded-full bg-[#f6f1ea] px-2 py-0.5 text-xs text-gray-600">
                                {report.variant}
                            </span>
                        )
                    },
                    sort: (report) => report.variant,
                },
                {
                    title: 'Quantity',
                    key: 'qty',
                    sort: (report) => report.qty,
                },
                {
                    title: 'Original Price',
                    format: (row) => formatCurrency((row as CostReport).originalPrice),
                    sort: (report) => report.originalPrice,
                },
                {
                    title: 'Cost Price',
                    format: (row) => formatCurrency((row as CostReport).price),
                    sort: (report) => report.price,
                },
                {
                    title: 'Average Cost',
                    format: (row) => formatCurrency((row as CostReport).aveCost),
                    sort: (report) => report.aveCost,
                },
                {
                    title: 'Variance',
                    format: (row) => {
                        const report = row as CostReport
                        const ratio = varianceRatio(report.price, report.originalPrice)
                        return (
                            <span
                                className={clsx(
                                    'font-medium',
                                    ratio == null
                                        ? 'text-gray-400'
                                        : ratio >= 0
                                          ? 'text-emerald-600'
                                          : 'text-rose-500'
                                )}
                            >
                                {varianceLabel(ratio)}
                            </span>
                        )
                    },
                    sort: (report) =>
                        varianceRatio(report.price, report.originalPrice) ?? 0,
                },
            ]}
        />
    )
}

export default CostReportTable
