import { FC } from 'react'
import dayjs from '../../lib/dayjs'
import { DailyStat } from '../../apis/StatsAPI'

type Props = {
    days: DailyStat[]
}

function axisLabel(value: number) {
    if (Math.abs(value) >= 1000) return `₱${Math.round(value / 1000)}k`
    return `₱${Math.round(value)}`
}

const DailySalesChart: FC<Props> = (props) => {
    const max = Math.max(
        1,
        ...props.days.flatMap((day) => [day.sales, day.cost])
    )
    const ticks = [1, 0.66, 0.33, 0].map((share) => max * share)

    return (
        <div className="rounded-2xl border border-[#ece7df] bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-start justify-between gap-3">
                <div>
                    <h3 className="text-base font-semibold text-slate-900">
                        Daily Sales vs. Cost
                    </h3>
                    <p className="text-xs text-gray-400">
                        {props.days.length}-day period comparison (₱)
                    </p>
                </div>
                <div className="flex items-center gap-3 text-xs text-gray-500">
                    <span className="flex items-center gap-1.5">
                        <span className="h-2.5 w-2.5 rounded-sm bg-slate-900" />
                        Sales
                    </span>
                    <span className="flex items-center gap-1.5">
                        <span className="h-2.5 w-2.5 rounded-sm bg-[#9a3412]" />
                        Cost
                    </span>
                </div>
            </div>
            <div className="flex gap-3">
                <div className="flex h-44 flex-col justify-between text-[11px] text-gray-400">
                    {ticks.map((tick) => (
                        <span key={tick}>
                            {axisLabel(tick)}
                        </span>
                    ))}
                </div>
                <div className="flex min-w-0 flex-1 items-end gap-2 overflow-x-auto">
                    {props.days.map((day) => (
                        <div
                            key={day.date}
                            className="flex min-w-8 flex-1 flex-col items-center gap-2"
                        >
                            <div className="flex h-40 items-end justify-center gap-1">
                                <div
                                    className="w-2.5 rounded-sm bg-slate-900"
                                    style={{
                                        height:
                                            day.sales > 0
                                                ? `${Math.max(4, (day.sales / max) * 100)}%`
                                                : '0%',
                                    }}
                                />
                                <div
                                    className="w-2.5 rounded-sm bg-[#9a3412]"
                                    style={{
                                        height:
                                            day.cost > 0
                                                ? `${Math.max(4, (day.cost / max) * 100)}%`
                                                : '0%',
                                    }}
                                />
                            </div>
                            <span className="text-[11px] text-gray-400">
                                {dayjs(day.date).format('MMM DD')}
                            </span>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    )
}

export default DailySalesChart
