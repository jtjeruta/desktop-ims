import { FC } from 'react'
import { IconType } from 'react-icons/lib'
import clsx from 'clsx'
import { useAppContext } from '../../contexts/AppContext/AppContext'
import { formatCurrency } from '../../utils'

export type SingleStatCounterType = {
    title: string
    total: number
    loading: string
    icon: IconType
    iconClass: string
    caption?: string
    delta?: number | null
    invertDelta?: boolean
}

const SingleStatCounter: FC<SingleStatCounterType> = (props) => {
    const Appcontext = useAppContext()
    const delta = props.delta
    const showDelta = delta != null && Number.isFinite(delta)
    const improved = props.invertDelta ? (delta ?? 0) < 0 : (delta ?? 0) >= 0
    const percent = showDelta ? `${delta > 0 ? '+' : ''}${(delta * 100).toFixed(1)}%` : ''

    return (
        <div className="min-w-[220px] flex-1 rounded-2xl border border-[#ece7df] bg-white p-5 shadow-sm">
            <div className="flex items-start justify-between gap-3">
                <p className="text-sm text-gray-500">{props.title}</p>
                <div
                    className={clsx(
                        'flex h-8 w-8 items-center justify-center rounded-lg',
                        props.iconClass
                    )}
                >
                    <props.icon />
                </div>
            </div>
            {Appcontext.isLoading(props.loading) ? (
                <div className="mt-3 h-8 w-32 animate-pulse rounded bg-slate-200" />
            ) : (
                <p className="mt-3 text-2xl font-semibold tracking-tight text-slate-900">
                    {formatCurrency(props.total)}
                </p>
            )}
            <div className="mt-2 flex items-center gap-2 text-xs text-gray-400">
                {props.caption && <span>{props.caption}</span>}
                {showDelta && (
                    <span
                        className={clsx(
                            'rounded-full px-1.5 py-0.5 font-medium',
                            improved
                                ? 'bg-emerald-50 text-emerald-600'
                                : 'bg-rose-50 text-rose-600'
                        )}
                    >
                        {percent}
                    </span>
                )}
            </div>
        </div>
    )
}

export default SingleStatCounter
