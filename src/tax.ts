// 퇴직소득세 계산. 2023년 이후 퇴직 기준

type Cut = [limit: number, base: number, from: number, ratio: number]
type Rate = [limit: number, ratio: number, minus: number]

/** 근속연수공제: [상한, 기본 공제, 구간 시작, 1년마다] */
const YEAR_CUT: Cut[] = [[5, 0, 0, 1e6], [10, 5e6, 5, 2e6], [20, 15e6, 10, 25e5], [Infinity, 40e6, 20, 3e6]]
/** 환산급여공제: [상한, 기본 공제, 구간 시작, 비율] */
const PAY_CUT: Cut[] = [[8e6, 0, 0, 1], [70e6, 8e6, 8e6, 0.6], [100e6, 452e5, 70e6, 0.55], [300e6, 617e5, 100e6, 0.45], [Infinity, 1517e5, 300e6, 0.35]]
/** 소득세율: [상한, 세율, 누진공제] */
const TAX_RATE: Rate[] = [[14e6, 0.06, 0], [50e6, 0.15, 126e4], [88e6, 0.24, 576e4], [150e6, 0.35, 1544e4], [300e6, 0.38, 1994e4], [500e6, 0.4, 2594e4], [1e9, 0.42, 3594e4], [Infinity, 0.45, 6594e4]]

const step = <T extends Cut | Rate>(table: T[], v: number) => table.find((t) => t[0] >= v)!
const cut = (table: Cut[], v: number) => { const [, base, from, ratio] = step(table, v); return base + (v - from) * ratio }
/** 10원 미만은 버린다 */
const down = (v: number) => Math.floor(v / 10 + 0.000001) * 10

/** 근속연수: 퇴사일까지 포함하고, 1년이 안 되는 기간은 1년으로 센다. 날짜는 2026-12-30 형태 */
export function workYears(from: string, to: string) {
  const [y, m, d] = from.split('-').map(Number), [ey, em, ed] = to.split('-').map(Number)
  const end = Date.UTC(ey, em - 1, ed + 1)
  let n = Math.max(1, ey - y)
  while (end > Date.UTC(y + n, m - 1, d)) n++
  return n
}
/** pay: 퇴직금(중간정산이 있으면 합친 금액), paid: 이미 낸 퇴직소득세(지방소득세 제외) */
export function retireTax(pay: number, years: number, paid: number) {
  const year = ((pay - Math.min(pay, cut(YEAR_CUT, years))) / years) * 12 // 환산급여
  const base = Math.max(0, year - cut(PAY_CUT, year)) // 과세표준
  const [, ratio, minus] = step(TAX_RATE, base)
  const all = ((base * ratio - minus) / 12) * years
  const tax = down(Math.max(0, all - paid)), local = down(tax / 10)
  return { tax, local, total: tax + local, over: paid > all }
}
