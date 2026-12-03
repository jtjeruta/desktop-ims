import { FC } from 'react'
import { formatCurrency } from '../../utils'

type Props = {
    sales: number
    cost: number
    expenses: number
    topVariant: string
    topVariantShare: number | null
}

const MarginBreakdown: FC<Props> = (props) => {
    const grossProfit = props.sales - props.cost
    const grossMargin = props.sales ? grossProfit / props.sales : null
    const netProfit = grossProfit - props.expenses
    const expenseRatio = props.sales ? props.expenses / props.sales : null

    return (
        <div className="rounded-2xl border border-[#ece7df] bg-white p-5 shadow-sm">
            <h3 className="text-base font-semibold text-slate-900">
                Margin Breakdown
            </h3>
            <p className="text-xs text-gray-400">Revenue allocation for period</p>
            <div className="mt-6 space-y-5">
                <Row
                    label="Gross Profit"
                    value={formatCurrency(grossProfit)}
                    detail={
                        grossMargin == null
                            ? undefined
                            : `${(grossMargin * 100).toFixed(1)}% gross margin`
                    }
                    bar={grossMargin}
                    barClass="bg-emerald-500"
                />
                <Row
                    label="Net Operating Profit"
                    value={formatCurrency(netProfit)}
                    detail={
                        expenseRatio == null
                            ? undefined
                            : `Expense Ratio ${(expenseRatio * 100).toFixed(1)}%`
                    }
                />
                <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-500">Top Variant Volume</span>
                    <span className="font-medium text-slate-800">
                        {props.topVariant}
                        {props.topVariantShare != null &&
                            ` (${(props.topVariantShare * 100).toFixed(1)}%)`}
                    </span>
                </div>
            </div>
        </div>
    )
}

const Row: FC<{
    label: string
    value: string
    detail?: string
    bar?: number | null
    barClass?: string
}> = (props) => (
    <div>
        <div className="flex items-center justify-between text-sm">
            <span className="text-gray-500">{props.label}</span>
            <span className="font-medium text-slate-900">{props.value}</span>
        </div>
        {props.bar != null && (
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#f3eee7]">
                <div
                    className={`h-full rounded-full ${props.barClass}`}
                    style={{
                        width: `${Math.max(0, Math.min(100, props.bar * 100))}%`,
                    }}
                />
            </div>
        )}
        {props.detail && (
            <p className="mt-1 text-xs text-gray-400">{props.detail}</p>
        )}
    </div>
)

export default MarginBreakdown
