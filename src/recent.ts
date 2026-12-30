import { useSyncExternalStore } from 'react'
import { signal, store } from './util'

// 최근 본 글: 이 브라우저에만 저장한다
export type Seen = { id: number; title: string }
const MAX = 8
const saved = store.get('local', 'recent')
const list = signal<Seen[]>(Array.isArray(saved) ? saved.filter((x) => typeof x?.id === 'number' && typeof x?.title === 'string') : [])
function save(next: Seen[]) { list.set(next.slice(0, MAX)); store.set('local', 'recent', list.get()) }

export const see = (id: number, title: string) => save([{ id, title }, ...list.get().filter((x) => x.id !== id)])
export const forget = (id: number) => save(list.get().filter((x) => x.id !== id))
export const useRecent = () => useSyncExternalStore(list.subscribe, list.get)
