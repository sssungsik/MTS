export function Spark({ values, className = '', label }: { values: number[]; className?: string; label: string }) {
  const hi = Math.max(...values), lo = Math.min(...values)
  const pts = values.map((n, i) => [2 + (i / (values.length - 1)) * 50, hi === lo ? 14 : 25 - ((n - lo) / (hi - lo)) * 22].map((x) => x.toFixed(1)))
  const [x, y] = pts[pts.length - 1]
  return (
    <svg className={`spark ${className}`} viewBox="0 0 56 28" role="img" aria-label={label}>
      <polyline points={pts.map((p) => p.join(',')).join(' ')} /><circle cx={x} cy={y} r="2.5" />
    </svg>
  )
}
