import { useSyncExternalStore } from 'react'
import { signal } from './util'

// GitHub Pages는 없는 주소를 앱으로 돌려보내지 못하므로 주소의 # 뒤를 화면 주소로 쓴다. 예: #/now?tab=info&stock=1
export type Route = { path: string[]; params: URLSearchParams; key: string }

function read(): Route {
  const key = location.hash.replace(/^#\/?/, '')
  const [path = '', query = ''] = key.split('?')
  const safe = (s: string) => { try { return decodeURIComponent(s) } catch { return s } }
  return { path: path.split('/').filter(Boolean).map(safe), params: new URLSearchParams(query), key }
}
const route = signal(read())
let previous: Route | null = null

// 뒤로 가면 보던 위치로, 새로 열면 맨 위로
history.scrollRestoration = 'manual'
const places = new Map<number, number>()
let entry: number = history.state?.mts ?? Date.now()
let restore: number | null = null
history.replaceState({ mts: entry }, '')
addEventListener('scroll', () => places.set(entry, scrollY), { passive: true })
addEventListener('popstate', () => {
  const known: number | undefined = history.state?.mts
  entry = known ?? Date.now()
  if (known === undefined) history.replaceState({ mts: entry }, '')
  restore = known === undefined ? 0 : places.get(entry) ?? 0
  previous = route.get()
  route.set(read())
})

/** 새 화면이 그려진 직후 한 번 부른다 */
export function restoreScroll() {
  if (restore === null) return
  scrollTo(0, restore)
  restore = null
}
export const previousRoute = () => previous
export const currentEntry = () => entry
export const href = (path: string) => `#${path}`
export const listHref = (g?: string, c?: string) => href(['/list', g, c === g ? undefined : c].filter((x) => x !== undefined).map((x, i) => (i ? encodeURIComponent(x!) : x)).join('/'))
export const useRoute = () => useSyncExternalStore(route.subscribe, route.get)
