export const fmt = (n: number) => n.toLocaleString('ko-KR')
export const dot2 = (n: number) => n.toLocaleString('ko-KR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
export const pct = (n: number, digits = 1) => {
  const x = Number(n.toFixed(digits)) || 0 // -0.0% 로 보이지 않게 한다
  return `${x > 0 ? '+' : ''}${x.toFixed(digits)}%`
}
export const tone = (n: number) => (n > 0 ? 'up' : n < 0 ? 'down' : '')
/** 거래대금 */
export const won = (n: number) => (n >= 1e12 ? `${(n / 1e12).toFixed(1)}조` : `${fmt(Math.round(n / 1e8))}억`)
/** 거래량 */
export const volume = (v: number) => (v >= 1e8 ? `${(v / 1e8).toFixed(1)}억` : v >= 1e4 ? `${fmt(Math.round(v / 1e4))}만` : fmt(v))
/** 20261228 -> 2026.12.28 */
export const ymd = (d: string) => `${d.slice(0, 4)}.${d.slice(4, 6)}.${d.slice(6)}`
/** 2026-12-28 -> 12월 28일 */
export const monthDay = (d: string) => `${+d.slice(5, 7)}월 ${+d.slice(8)}일`
/** 2026-12-28 -> 2026.12.28 */
export const dots = (d: string) => d.replaceAll('-', '.')

/** 저장 공간을 쓸 수 없는 브라우저에서도 화면은 동작하게 한다 */
export const store = {
  get(area: 'local' | 'session', key: string): unknown {
    try { return JSON.parse((area === 'local' ? localStorage : sessionStorage).getItem(`mts.${key}`) ?? 'null') } catch { return null }
  },
  set(area: 'local' | 'session', key: string, value: unknown) {
    try { (area === 'local' ? localStorage : sessionStorage).setItem(`mts.${key}`, JSON.stringify(value)) } catch { /* 저장하지 못해도 계속 쓴다 */ }
  },
}

/** 여러 화면이 함께 보는 값 하나 */
export function signal<T>(value: T) {
  const listeners = new Set<() => void>()
  return {
    get: () => value,
    set(next: T) { value = next; listeners.forEach((f) => f()) },
    subscribe(f: () => void) { listeners.add(f); return () => { listeners.delete(f) } },
  }
}
