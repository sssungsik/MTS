import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { DayRow } from '../data'
import { Choice } from '../parts/Row'
import { fmt, pct, tone, volume, ymd } from '../util'
import { color, FONT, pointers, useCanvas, type Draw } from './canvas'

type Unit = 'd' | 'w' | 'm'
/** price, vol: 이동평균. 순서는 MA와 같고, 기간이 모자라면 null */
type Bar = { d: string; e: string; o: number; h: number; l: number; c: number; v: number; prev: number | null; price: (number | null)[]; vol: (number | null)[] }
const MA = [[5, '--ma5'], [20, '--ma20'], [60, '--ma60']] as const
/** 한 화면에 보이는 봉 개수 */
const ZOOM = [20, 40, 60, 90, 130, 180, 250]
const H = 430, PT = 34, PB = 270, VT = 316, VB = 392, AXIS = 68

/** 하루 시세를 주·월 단위로 묶고 이동평균을 구한다 */
function group(rows: DayRow[], unit: Unit): Bar[] {
  const all: Bar[] = []
  let key = ''
  for (const [d, o, h, l, c, v] of rows) {
    const k = unit === 'w' ? String(Math.floor((Date.UTC(+d.slice(0, 4), +d.slice(4, 6) - 1, +d.slice(6)) / 864e5 + 3) / 7)) : unit === 'm' ? d.slice(0, 6) : d
    const b = all[all.length - 1]
    if (k === key) { b.e = d; b.h = Math.max(b.h, h); b.l = Math.min(b.l, l); b.c = c; b.v += v; continue }
    all.push({ d, e: d, o, h, l, c, v, prev: null, price: [], vol: [] })
    key = k
  }
  all.forEach((b, i) => {
    b.prev = i ? all[i - 1].c : null
    for (const [n] of MA) {
      const part = i < n - 1 ? null : all.slice(i - n + 1, i + 1)
      b.price.push(part && part.reduce((a, x) => a + x.c, 0) / n)
      b.vol.push(part && part.reduce((a, x) => a + x.v, 0) / n)
    }
  })
  return all
}
function layout(W: number, n: number) { const R = W - AXIS, step = Math.min(24, R / n); return { R, step, x0: R - step * n } }

export function StockChart({ name, rows, done }: { name: string; rows: DayRow[]; done: boolean }) {
  const [unit, setUnit] = useState<Unit>('d')
  const [zoom, setZoom] = useState(2)
  const [hover, setHover] = useState(-1)
  const tip = useRef<HTMLDivElement>(null)
  const all = useMemo(() => group(rows, unit), [rows, unit])
  const bars = useMemo(() => all.slice(-ZOOM[zoom]), [all, zoom])
  const ready = bars.length > 1
  const at = Math.min(hover, bars.length - 1)

  const draw = useCallback<Draw>((g, W) => {
    if (bars.length < 2) return
    const { R, step, x0 } = layout(W, bars.length), last = bars[bars.length - 1], w = Math.max(1.5, Math.min(12, step * 0.72))
    const prices = bars.flatMap((b) => [b.h, b.l, ...b.price.filter((v) => v !== null)])
    const hi = Math.max(...prices), lo = Math.min(...prices), vm = Math.max(...bars.map((b) => b.v)) || 1
    const up = color('--up'), down = color('--down'), mute = color('--mute'), line = color('--line'), vol = color('--vol')
    const x = (i: number) => x0 + step * (i + 0.5)
    const y = (v: number) => (hi === lo ? (PT + PB) / 2 : PB - ((v - lo) / (hi - lo)) * (PB - PT))
    const vy = (v: number) => VB - (v / vm) * (VB - VT)
    const rule = (x1: number, y1: number, x2: number, y2: number, dash: number[] = []) => { g.setLineDash(dash); g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); g.setLineDash([]) }

    // 오른쪽 가격 축
    g.font = FONT
    g.lineWidth = 1
    g.fillStyle = color('--fill'); g.fillRect(R, 0, AXIS, H)
    g.strokeStyle = line
    rule(R + 0.5, 0, R + 0.5, H); rule(0, 292.5, W, 292.5); rule(0, VB + 0.5, W, VB + 0.5)
    g.fillStyle = mute
    g.textAlign = 'right'
    for (let k = 0; k < 5; k++) {
      const v = lo + ((hi - lo) * k) / 4, yy = Math.round(y(v)) + 0.5
      rule(0, yy, R, yy, [2, 3])
      if (Math.abs(yy - y(last.c)) > 17) g.fillText(fmt(Math.round(v)), W - 6, yy + 4)
    }
    if (vy(last.v) - VT > 20) g.fillText(volume(vm), W - 6, VT + 8)
    // 날짜
    g.textAlign = 'center'
    for (const f of bars.length < 8 ? [0.5] : [0.22, 0.5, 0.78]) {
      const i = Math.round(f * (bars.length - 1)), xx = Math.round(x(i)) + 0.5
      rule(xx, 0, xx, VB, [2, 3])
      g.fillText(unit === 'm' ? ymd(bars[i].d).slice(0, 7) : ymd(bars[i].d), xx, VB + 20)
    }
    // 봉과 거래량
    bars.forEach((b, i) => {
      g.fillStyle = vol; g.fillRect(x(i) - w / 2, vy(b.v), w, VB - vy(b.v))
      g.fillStyle = g.strokeStyle = b.c >= b.o ? up : down
      rule(x(i), y(b.h), x(i), y(b.l))
      const t = y(Math.max(b.o, b.c))
      g.fillRect(x(i) - w / 2, t, w, Math.max(1.5, y(Math.min(b.o, b.c)) - t))
    })
    // 이동평균선과 이름
    g.textAlign = 'left'
    g.lineJoin = 'round'
    g.lineWidth = 1.4
    MA.forEach(([n, c], k) => {
      g.strokeStyle = g.fillStyle = color(c)
      for (const [part, to, top] of [['price', y, 18], ['vol', vy, 308]] as const) {
        g.beginPath()
        bars.forEach((b, i) => { const v = b[part][k]; if (v !== null) g.lineTo(x(i), to(v)) })
        g.stroke()
        g.fillText(`MA${n}`, 8 + k * 40, top)
      }
    })
    // 현재가와 거래량 꼬리표
    const tag = (ty: number, bg: string, text: string) => {
      g.fillStyle = bg
      g.beginPath(); g.moveTo(R - 5, ty); g.lineTo(R + 4, ty - 11); g.lineTo(W, ty - 11); g.lineTo(W, ty + 11); g.lineTo(R + 4, ty + 11); g.closePath(); g.fill()
      g.fillStyle = color('--bg'); g.textAlign = 'right'; g.font = `600 ${FONT}`
      g.fillText(text, W - 6, ty + 4)
    }
    tag(y(last.c), color(last.prev === null || last.c >= last.prev ? '--uptext' : '--downtext'), fmt(last.c))
    tag(Math.min(VB - 11, Math.max(VT, vy(last.v))), color('--ink'), volume(last.v))
    if (at >= 0) { const xx = Math.round(x(at)) + 0.5; g.strokeStyle = mute; g.lineWidth = 1; rule(xx, 24, xx, VB) }
  }, [bars, unit, at])
  const cv = useCanvas(H, draw)

  useLayoutEffect(() => {
    const el = tip.current, W = cv.current?.clientWidth
    if (!el || !W || at < 0) return
    const { R, step, x0 } = layout(W, bars.length)
    el.style.left = `${x0 + step * (at + 0.5) > R / 2 ? 8 : Math.max(8, R - el.offsetWidth - 8)}px`
  })

  const b = ready ? bars[at] : undefined, change = b?.prev ? (b.c / b.prev - 1) * 100 : 0
  const move = (n: number) => { setZoom(zoom + n); setHover(-1) }
  return (
    <>
      <div className="tools">
        <Choice className="units" label="봉 단위" value={unit} options={[['d', '일'], ['w', '주'], ['m', '월']]} onPick={(v) => { setUnit(v); setHover(-1) }} />
        <div className="zoom">
          <button type="button" aria-label="확대" disabled={zoom === 0} onClick={() => move(-1)}><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M8 12h8M12 8v8" /></svg></button>
          <button type="button" aria-label="축소" disabled={zoom === ZOOM.length - 1 || all.length <= ZOOM[zoom]} onClick={() => move(1)}><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M8 12h8" /></svg></button>
        </div>
      </div>
      <div className="chart">
        <canvas ref={cv} role="img" aria-label={`${name} 주가 차트`} style={{ visibility: ready ? undefined : 'hidden' }} {...pointers((x, width) => {
          const { step, x0 } = layout(width, bars.length)
          return Math.max(0, Math.min(bars.length - 1, Math.floor((x - x0) / step)))
        }, setHover)} />
        {b && (
          <div className="tip" ref={tip}>
            <b>{ymd(b.d)}{b.e !== b.d && ` ~ ${ymd(b.e).slice(5)}`}</b> <b>{fmt(b.c)}원</b>{b.prev !== null && <> <span className={tone(change)}>{pct(change)}</span></>}<br />
            시 {fmt(b.o)} 고 {fmt(b.h)} 저 {fmt(b.l)}<br />거래량 {volume(b.v)}주
          </div>
        )}
        {!ready && <p className="wait">{done ? '차트 데이터를 불러오지 못했습니다.' : '불러오는 중입니다.'}</p>}
      </div>
    </>
  )
}
