import { useSyncExternalStore } from 'react'
import { COIN } from './config'
import { signal } from './util'

/** move: 직전 가격보다 오르면 1, 내리면 -1. turn: 가격이 바뀐 횟수 */
export type CoinState = { price: number; rate: number; ticks: number[]; live: boolean; move: number; turn: number }

// 화면을 옮겨 다녀도 연결은 하나만 유지한다. 브라우저 접속은 10초에 1번만 허용된다
const WAIT = 11000
const state = signal<CoinState | null>(null)
let ws: WebSocket | null = null
let timer = 0, last = 0, painted = 0, started = false
let pending: { trade_price: number; signed_change_rate: number } | null = null

function connect() {
  clearTimeout(timer)
  if (!COIN || document.hidden || ws) return
  const { code } = COIN
  const left = last + WAIT - Date.now()
  if (left > 0) { timer = window.setTimeout(connect, left); return }
  last = Date.now()
  const s = ws = new WebSocket('wss://api.upbit.com/websocket/v1')
  s.binaryType = 'arraybuffer'
  s.onopen = () => s.send(JSON.stringify([{ ticket: `mts-${last}` }, { type: 'ticker', codes: [code] }]))
  s.onmessage = (e: MessageEvent<string | ArrayBuffer>) => {
    let d
    try { d = JSON.parse(typeof e.data === 'string' ? e.data : new TextDecoder().decode(e.data)) } catch { return }
    if (s !== ws || !(d.trade_price > 0)) return
    // 체결이 몰려도 화면은 0.25초에 한 번만 갱신
    if (!pending) setTimeout(paint, Math.max(0, painted + 250 - Date.now()))
    pending = d
  }
  s.onclose = () => { if (s !== ws) return; ws = null; stale(); connect() }
}
function stale() { const x = state.get(); if (x) state.set({ ...x, live: false }) }
function paint() {
  if (!pending) return
  const old = state.get(), price = pending.trade_price, rate = pending.signed_change_rate * 100
  const move = old ? Math.sign(price - old.price) : 0
  pending = null
  painted = Date.now()
  state.set({ price, rate, live: !!ws, ticks: [...(old?.ticks ?? []), price].slice(-80), move, turn: (old?.turn ?? 0) + Math.abs(move) })
}
function stop() { clearTimeout(timer); const s = ws; ws = null; s?.close() }
function start() {
  if (started || !COIN || !window.WebSocket) return
  started = true
  // 화면을 보지 않을 때는 연결을 끊는다
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); else { stale(); connect() } })
  addEventListener('pagehide', stop)
  addEventListener('pageshow', (e) => { if (e.persisted) connect() })
  connect()
}
const subscribe = (f: () => void) => { start(); return state.subscribe(f) }
export const useCoin = () => useSyncExternalStore(subscribe, state.get)
