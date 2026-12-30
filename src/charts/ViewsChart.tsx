import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { Visit } from '../data'
import { Choice } from '../parts/Row'
import { fmt, pct, tone } from '../util'
import { color, FONT, pointers, useCanvas, type Draw } from './canvas'

type Unit = '1' | '7' | '30'
type Kind = 'candle' | 'line'
type Bar = { d: string; e: string; o: number; c: number; h: number; l: number; p: number; known: boolean }
const PT = 62, PB = 232, VT = 250, VB = 292, H = 320, LEFT = 20, AXIS = 58
const md = (d: string) => `${+d.slice(5, 7)}.${+d.slice(8)}`

export function Delta({ now, before }: { now: number; before: number }) {
  const x = now - before
  return <span className={tone(x)}>{x > 0 ? '+' : ''}{fmt(x)}회{before ? ` (${pct((x / before) * 100)})` : ''}</span>
}
/** 봉 하나: 시가는 직전 기록일의 조회수, 종가는 그 구간 마지막 날의 조회수 */
function group(days: Visit[], unit: number) {
  const bars: Bar[] = []
  // 맨 앞 봉은 기록이 모자라면 있는 만큼만 묶는다
  for (let e = days.length; e > 1 && bars.length < 44; e -= unit) {
    const from = Math.max(1, e - unit), s = days.slice(from, e), o = days[from - 1].v, v = [o, ...s.map((x) => x.v)]
    bars.unshift({ d: s[0].d, e: s[s.length - 1].d, o, c: v[v.length - 1], h: Math.max(...v), l: Math.min(...v), p: s.reduce((a, x) => a + (x.p ?? 0), 0), known: s.some((x) => typeof x.p === 'number') })
  }
  return bars
}
/** 봉은 너무 넓어지지 않게 막고, 선은 항상 전체 폭을 채운다 */
const stepOf = (width: number, kind: Kind, n: number) => Math.min(kind === 'line' ? Infinity : 28, width / n)

export function ViewsChart({ days }: { days: Visit[] }) {
  const [unit, setUnit] = useState<Unit>('1')
  const [kind, setKind] = useState<Kind>('candle')
  const [hover, setHover] = useState(-1)
  const tip = useRef<HTMLDivElement>(null)
  const bars = useMemo(() => group(days, +unit), [days, unit])
  const last = days[days.length - 1].v, before = days[days.length - 2].v
  const at = Math.min(hover, bars.length - 1)

  const draw = useCallback<Draw>((g, W) => {
    const R = W - AXIS, step = stepOf(R - LEFT, kind, bars.length), X0 = R - step * bars.length
    const hi = Math.max(...bars.map((b) => b.h)), lo = Math.min(...bars.map((b) => b.l))
    const pm = Math.max(...bars.map((b) => b.p)) || 1, w = Math.max(2, Math.min(12, step - 2))
    const up = color('--up'), down = color('--down'), mute = color('--mute'), line = color('--line')
    const x = (i: number) => X0 + step * (i + 0.5)
    const y = (v: number) => (hi === lo ? (PT + PB) / 2 : PB - ((v - lo) / (hi - lo)) * (PB - PT))
    const stroke = (x1: number, y1: number, x2: number, y2: number) => { g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke() }
    const box = (bx: number, by: number, bw: number, bh: number, r: number) => { g.beginPath(); g.roundRect(bx, by, bw, bh, r); g.fill() }

    g.font = FONT
    g.lineWidth = 1
    for (const v of new Set([lo, Math.round((lo + hi) / 2), hi])) {
      const yy = Math.round(y(v)) + 0.5
      g.strokeStyle = line
      stroke(LEFT, yy, R, yy)
      if (Math.abs(yy - y(last)) > 16) { g.fillStyle = mute; g.fillText(fmt(v), R + 8, yy + 4) }
    }
    g.fillStyle = mute
    let lastX = -99
    for (const f of [0, 0.33, 0.66]) {
      const i = Math.round(f * (bars.length - 1)), xx = x(i) - step / 2, d = bars[i].d
      if (xx - lastX < 48) continue
      g.fillText(unit === '1' ? md(d) : `${d.slice(2, 4)}.${+d.slice(5, 7)}`, xx, 312)
      lastX = xx
    }
    g.fillStyle = line
    bars.forEach((b, i) => { const h = (b.p / pm) * (VB - VT); g.fillRect(x(i) - w / 2, VB - h, w, h) })

    if (kind === 'candle') {
      bars.forEach((b, i) => {
        g.fillStyle = g.strokeStyle = b.c >= b.o ? up : down
        stroke(x(i), y(b.h), x(i), y(b.l))
        const t = y(Math.max(b.o, b.c))
        box(x(i) - w / 2, t, w, Math.max(1.5, y(Math.min(b.o, b.c)) - t), 1)
      })
    } else {
      g.strokeStyle = last >= bars[0].o ? up : down
      g.lineWidth = 2
      g.lineJoin = 'round'
      g.beginPath()
      g.moveTo(x(0) - step / 2, y(bars[0].o))
      bars.forEach((b, i) => g.lineTo(i === bars.length - 1 ? R : x(i), y(b.c)))
      g.stroke()
    }

    const c = color(last >= before ? '--uptext' : '--downtext'), cy = y(last)
    g.strokeStyle = g.fillStyle = c
    g.lineWidth = 1
    g.setLineDash([3, 3]); stroke(LEFT, cy, R, cy); g.setLineDash([])
    box(R + 4, cy - 11, 48, 22, 6)
    g.fillStyle = color('--bg'); g.textAlign = 'center'; g.font = `600 ${FONT}`
    g.fillText(fmt(last), R + 28, cy + 4)
    if (at >= 0) { g.strokeStyle = mute; stroke(x(at), PT - 6, x(at), VB) }
  }, [bars, kind, unit, at, last, before])
  const cv = useCanvas(H, draw)

  useLayoutEffect(() => {
    const el = tip.current, W = cv.current?.clientWidth
    if (!el || !W || at < 0) return
    const R = W - AXIS, step = stepOf(R - LEFT, kind, bars.length), x = R - step * bars.length + step * (at + 0.5)
    el.style.left = `${Math.max(12, Math.min(W - el.offsetWidth - 12, x - el.offsetWidth / 2))}px`
  })

  // 기록이 적으면 일·주·월 봉이 똑같으므로 이유를 알려 준다
  const n = days.length, same = unit === '7' && n <= 2 ? '일' : unit === '30' && n <= 8 ? (n <= 2 ? '일' : '주') : ''
  const b = bars[at]
  return (
    <>
      <div className="chart">
        <canvas ref={cv} role="img" aria-label="블로그 조회수 차트" {...pointers((x, width) => {
          const step = stepOf(width - AXIS - LEFT, kind, bars.length)
          return Math.max(0, Math.min(bars.length - 1, Math.floor((x - (width - AXIS - step * bars.length)) / step)))
        }, setHover)} />
        {b && (
          <div className="tip" ref={tip}>
            <b>{md(b.d)}{b.e !== b.d && ` ~ ${md(b.e)}`}</b> 조회수 <b>{fmt(b.c)}회</b><br />
            <Delta now={b.c} before={b.o} />{b.known && ` · 글 ${b.p}개`}
          </div>
        )}
      </div>
      <div className="ctrl">
        <Choice className="seg" label="봉 단위" value={unit} options={[['1', '일'], ['7', '주'], ['30', '월']]} onPick={(v) => { setUnit(v); setHover(-1) }} />
        <Choice className="seg" label="차트 종류" value={kind} options={[['candle', '봉'], ['line', '선']]} onPick={setKind} />
      </div>
      {same && <p className="meta note" role="status">아직 기록이 {n}일치라 {unit === '7' ? '주' : '월'} 차트가 {same} 차트와 같습니다. 기록이 쌓이면 달라집니다.</p>}
    </>
  )
}
