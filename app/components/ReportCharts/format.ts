export function varianceRatio(price: number, original: number) {
    if (!original) return null
    const ratio = (price - original) / original
    return Number.isFinite(ratio) ? ratio : null
}

export function varianceLabel(ratio: number | null) {
    if (ratio == null) return '—'
    const pct = ratio * 100
    const sign = pct > 0 ? '+' : ''
    return `${sign}${pct.toFixed(1)}%`
}

export function percentOf(part: number, whole: number) {
    if (!whole) return null
    return part / whole
}
