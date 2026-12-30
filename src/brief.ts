import type { Stock } from './data'
import { fmt, volume } from './util'

/** 시세 숫자를 정해진 규칙으로 문장으로 바꾼다 (AI 아님) */
export function briefLines(s: Stock): string[] {
  const c = s.closes, n = c.length, now = c[n - 1], out: string[] = []
  const p = (x: number) => `${Math.abs(x).toFixed(1)}%`
  out.push(Math.abs(s.rate) < 0.05
    ? `전 거래일과 거의 같은 ${fmt(s.price)}원에 마감했습니다.`
    : `전 거래일보다 ${p(s.rate)} ${s.rate > 0 ? '오른' : '내린'} ${fmt(s.price)}원에 마감했습니다.`)

  const up = now > c[n - 2]
  let run = 0
  for (let i = n - 1; i > 0 && c[i] !== c[i - 1] && c[i] > c[i - 1] === up; i--) run++
  if (run > 1) out.push(`${run}거래일 연속 ${up ? '올랐습니다.' : '내렸습니다.'}`)

  if (s.vol > 0 && s.prevVol > 0) {
    const v = (s.vol / s.prevVol - 1) * 100
    out.push(`거래량은 ${volume(s.vol)} 주로 전 거래일${Math.abs(v) < 0.05 ? '과 비슷합니다.' : `보다 ${p(v)} ${v > 0 ? '늘었습니다.' : '줄었습니다.'}`}`)
  }
  const t = (now / c[0] - 1) * 100
  out.push(`최근 ${n}거래일 동안 ${Math.abs(t) < 0.05 ? '거의 제자리였고' : `${p(t)} ${t > 0 ? '올랐고' : '내렸고'}`}, 종가는 ${fmt(Math.min(...c))}원에서 ${fmt(Math.max(...c))}원 사이였습니다.`)
  return out
}
