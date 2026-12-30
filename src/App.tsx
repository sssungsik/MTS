import { useLayoutEffect, type MouseEvent, type ReactNode } from 'react'
import { href, previousRoute, restoreScroll, useRoute } from './route'
import { Explore } from './screens/Explore'
import { Home } from './screens/Home'
import { List } from './screens/List'
import { Menu } from './screens/Menu'
import { More } from './screens/More'
import { Now } from './screens/Now'
import { Post } from './screens/Post'
import { Search } from './screens/Search'
import { Tax } from './screens/Tax'

const TABS: [view: string, name: string, icon: ReactNode][] = [
  ['menu', '메뉴', <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h10" /></svg>],
  ['', '홈', <svg className="solid" viewBox="0 0 24 24" aria-hidden="true"><path d="M10.6 3.5a2.2 2.2 0 0 1 2.8 0L20.1 9a2.6 2.6 0 0 1 .9 2v7.6a2.4 2.4 0 0 1-2.4 2.4H15v-5.6a1.4 1.4 0 0 0-1.4-1.4h-3.2A1.4 1.4 0 0 0 9 15.4V21H5.4A2.4 2.4 0 0 1 3 18.6V11a2.6 2.6 0 0 1 .9-2z" /></svg>],
  ['explore', '탐색', <svg className="solid" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.500" /><path className="hole" d="m16.500 7.500-2.600 6.400-6.400 2.600 2.600-6.400z" /></svg>],
  ['now', '현재가', <svg className="solid" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="3.500" /><path className="cut" d="m7.200 13.200 2.900-2.700 3.100 2.300 3.500-3" /></svg>],
  ['search', '검색', <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.500" /><path d="m16 16 4.500 4.500" /></svg>],
]

export function App() {
  const route = useRoute()
  const [view = ''] = route.path
  useLayoutEffect(restoreScroll, [route])

  let screen: ReactNode
  if (view === 'menu') screen = <Menu />
  else if (view === 'explore') screen = <Explore />
  else if (view === 'now') screen = <Now route={route} />
  else if (view === 'search') screen = <Search />
  else if (view === 'more') screen = <More />
  else if (view === 'tax') return <Tax route={route} /> // 하단에 자체 버튼이 있어 탭을 숨긴다
  else if (view === 'post') screen = <Post key={route.key} route={route} />
  else if (view === 'list') screen = <List key={route.key} route={route} />
  else screen = <Home route={route} />

  // 글이나 목록에서 연 메뉴는 메뉴 탭을 다시 누르면 닫고 보던 곳으로 돌아간다
  const closeMenu = (e: MouseEvent) => {
    if (view !== 'menu' || !['list', 'post'].includes(previousRoute()?.path[0] ?? '')) return
    e.preventDefault()
    history.back()
  }
  const tab = ['list', 'post', 'more'].includes(view) ? 'menu' : TABS.some(([v]) => v === view) ? view : ''
  return (
    <>
      {screen}
      <nav className="tabs" aria-label="주요 메뉴"><div>
        {TABS.map(([v, name, icon]) => <a key={v} href={href(`/${v}`)} aria-current={v === tab ? 'page' : undefined} onClick={v === 'menu' ? closeMenu : undefined}>{icon}{name}</a>)}
      </div></nav>
    </>
  )
}
