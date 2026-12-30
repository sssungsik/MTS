import { useMemo, useState } from 'react'
import { BLOG } from '../config'
import { usePosts } from '../data'
import { buildMenus } from '../menus'
import { Mark } from '../parts/Mark'
import { PostLink, PostRow } from '../parts/Row'
import { store } from '../util'

const MAX = 30

export function Search() {
  const { data } = usePosts()
  const [text, setText] = useState(() => { const v = store.get('session', 'search'); return typeof v === 'string' ? v : '' })
  const key = text.trim().toLowerCase()
  const hit = (...s: string[]) => s.join(' ').toLowerCase().includes(key)
  const menuRows = useMemo(() => buildMenus(data).flatMap((m) => m.groups.flatMap((g) => g.items.filter((x) => !x.head).map((x) => ({ ...x, tab: m.name, group: g.name })))), [data])

  const menus = key ? menuRows.filter((x) => hit(x.name, x.group, x.tab)) : []
  // 제목에 있는 글을 먼저, 요약에만 있는 글을 나중에
  const titled = key ? data.posts.filter((p) => hit(p.title, p.g, p.c)) : data.posts.slice(0, 8)
  const posts = key ? [...titled, ...data.posts.filter((p) => !titled.includes(p) && hit(p.sum))] : titled
  return (
    <main className="app">
      <h1>검색</h1>
      <form role="search" onSubmit={(e) => { e.preventDefault(); (document.activeElement as HTMLElement | null)?.blur() }}>
        <input className="search" type="search" placeholder="함수, 상품, 분류 이름" aria-label="검색어" autoComplete="off" value={text} onChange={(e) => { setText(e.target.value); store.set('session', 'search', e.target.value) }} />
      </form>
      {menus.map((x) => {
        const inner = <><Mark name={x.name} /><span className="txt"><strong>{x.name}</strong><span>{x.group}</span></span></>
        const id = `${x.tab}/${x.group}/${x.name}`
        return x.post ? <PostLink key={id} id={x.post} title={x.name} className="row">{inner}</PostLink> : <a key={id} className="row" href={x.href}>{inner}</a>
      })}
      {posts.slice(0, MAX).map((p) => <PostRow key={p.id} post={p} />)}
      {key && !menus.length && !posts.length && <p className="empty">'{text.trim()}'에 맞는 글이 없습니다.</p>}
      {/* 여기서는 제목과 요약만 찾으므로 본문까지 찾으려면 블로그 검색을 쓴다 */}
      {key && <a className="more" href={`${BLOG}/search/${encodeURIComponent(text.trim())}`} target="_blank" rel="noopener">블로그에서 본문까지 검색</a>}
    </main>
  )
}
