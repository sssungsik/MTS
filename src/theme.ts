import { useSyncExternalStore } from 'react'
import { signal } from './util'

const root = document.documentElement
const dark = signal(root.dataset.theme === 'dark')

export function switchTheme() {
  const next = !dark.get()
  if (next) root.dataset.theme = 'dark'
  else delete root.dataset.theme
  try { localStorage.setItem('mts.theme', next ? 'dark' : 'light') } catch { /* 저장하지 못해도 이번에는 바뀐다 */ }
  dark.set(next)
}
/** 차트는 CSS 색을 읽어 그리므로 테마가 바뀌면 다시 그려야 한다 */
export const useDark = () => useSyncExternalStore(dark.subscribe, dark.get)
