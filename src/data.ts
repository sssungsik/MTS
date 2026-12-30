import { useEffect, useState } from 'react'
import { BLOG, DATA, MENU_HIDE, NEW_DAYS } from './config'

export type Stock = { code: string; name: string; date: string; price: number; rate: number; vol: number; prevVol: number; closes: number[] }
export type DayRow = [date: string, open: number, high: number, low: number, close: number, vol: number]
export type Chart = { code: string; market?: string; rows: DayRow[] }
export type Info = {
  code: string
  filings?: [date: string, title: string, by: string, id: string][]
  dividends?: [base: string, amount: number, paid?: string][]
}
export type Index = { name: string; date: string; price: number; diff: number; rate: number; high: number; low: number; amount: number }
/** 날짜, 조회수, 그날 쓴 글 수 */
export type Visit = { d: string; v: number; p: number | null }
export type Post = { id: number; title: string; sum: string; date: string; g: string; c: string }
export type Posts = { cats: { name: string; subs: string[] }[]; popular: number[]; posts: Post[] }
export type Loaded<T> = { data: T; done: boolean }

// 같은 파일은 한 번만 받는다
const asked = new Map<string, Promise<void>>()
const got = new Map<string, unknown>()
function load(url: string) {
  if (!asked.has(url)) asked.set(url, fetch(url).then((r) => (r.ok ? r.json() : null)).catch(() => null).then((x) => { got.set(url, x) }))
  return asked.get(url)!
}
function useJson(url: string) {
  const [, redraw] = useState(0)
  useEffect(() => {
    let on = true
    if (!got.has(url)) load(url).then(() => { if (on) redraw((n) => n + 1) })
    return () => { on = false }
  }, [url])
  return { raw: got.get(url), done: got.has(url) }
}
const lists = new WeakMap<object, unknown>()
const EMPTY: never[] = []
function useList<T>(file: string, ok: (x: T) => boolean = () => true): Loaded<T[]> {
  const { raw, done } = useJson(`${DATA}/${file}`)
  if (!Array.isArray(raw)) return { data: EMPTY, done }
  // 걸러낸 결과를 보관해 다시 그릴 때마다 새 배열이 생기지 않게 한다
  if (!lists.has(raw)) lists.set(raw, (raw as T[]).filter((x) => x && ok(x)))
  return { data: lists.get(raw) as T[], done }
}
export const useStocks = () => useList<Stock>('stocks.json', (s) => !!s.name && s.price > 0 && s.closes?.length > 1)
export const useCharts = () => useList<Chart>('charts.json')
export const useInfo = () => useList<Info>('info.json')
export const useIndices = () => useList<Index>('indices.json', (x) => !!x.name && x.price > 0)
export const useVisits = () => useList<Visit>('visitors.json', (x) => /^\d{4}-\d\d-\d\d$/.test(x.d) && x.v >= 0)

const NONE: Posts = { cats: [], popular: [], posts: [] }
export function usePosts(): Loaded<Posts> {
  const { raw, done } = useJson(`${import.meta.env.BASE_URL}posts.json`)
  return { data: (raw as Posts | null | undefined) ?? NONE, done }
}

export const postUrl = (id: number) => `${BLOG}/${id}`
export const isHidden = (name: string) => MENU_HIDE.some((x) => name.startsWith(x))
export const isNew = (p: Post) => NEW_DAYS > 0 && Date.now() - Date.parse(`${p.date}T00:00:00+09:00`) < NEW_DAYS * 864e5
