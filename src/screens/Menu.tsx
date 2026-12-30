import { useEffect, useMemo, useRef, useState } from 'react'
import { BLOG, SITE } from '../config'
import { usePosts } from '../data'
import { buildMenus, groupFresh, type Entry } from '../menus'
import { Mark } from '../parts/Mark'
import { Choice, Dot, PostLink } from '../parts/Row'
import { forget, useRecent } from '../recent'
import { href } from '../route'
import { switchTheme, useDark } from '../theme'
import { store } from '../util'

const STUCK = 124 // 위에 고정된 이름 줄(72)과 상단 탭(52)의 높이

export function Menu() {
  const { data } = usePosts()
  const menus = useMemo(() => buildMenus(data), [data])
  const [name, setName] = useState(() => { const v = store.get('session', 'menu'); return typeof v === 'string' ? v : '' })
  const menu = menus.find((m) => m.name === name) ?? menus[0]
  const [on, setOn] = useState(0)
  const rail = useRef<HTMLElement>(null), cats = useRef<HTMLDivElement>(null)

  // 스크롤하면 왼쪽 선택이 따라 바뀐다
  useEffect(() => {
    const spy = () => {
      if (!rail.current || !cats.current) return
      const top = rail.current.getBoundingClientRect().top + 24
      let i = 0
      Array.from(cats.current.children).forEach((s, k) => { if (s.getBoundingClientRect().top <= top) i = k })
      setOn(i)
    }
    spy()
    addEventListener('scroll', spy, { passive: true })
    return () => removeEventListener('scroll', spy)
  }, [menu])
  // 선택된 분류가 왼쪽 목록에서 가려지지 않게 한다
  useEffect(() => {
    const box = rail.current, b = box?.children[on] as HTMLElement | undefined
    if (!box || !b) return
    if (b.offsetTop < box.scrollTop) box.scrollTop = b.offsetTop
    else if (b.offsetTop + b.offsetHeight > box.scrollTop + box.clientHeight) box.scrollTop = b.offsetTop + b.offsetHeight - box.clientHeight
  }, [on, menu])

  const pick = (v: string) => { setName(v); store.set('session', 'menu', v); scrollTo(0, 0) }
  const jump = (i: number) => {
    const s = cats.current?.children[i]
    if (s) scrollTo(0, i ? scrollY + s.getBoundingClientRect().top - STUCK : 0)
  }
  return (
    <main className="app menu">
      <div className="who">
        <h1>메뉴</h1>
        <a className="find" href={href('/search')} aria-label="검색"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.500" /><path d="m16 16 4.500 4.500" /></svg></a>
      </div>
      <Recent />
      <Choice className="pick menu-tabs" label="메뉴 종류" value={menu.name} onPick={pick} options={menus.map((m) => [m.name, <>{m.name}{m.groups.some(groupFresh) && <Dot />}</>])} />
      <div className="panes">
        <nav id="rail" ref={rail} aria-label="큰 분류">
          {menu.groups.map((g, i) => <button key={g.name} type="button" aria-current={i === on || undefined} onClick={() => jump(i)}>{g.name}{groupFresh(g) && <Dot />}</button>)}
        </nav>
        <div id="cats" ref={cats}>
          {menu.groups.map((g) => (
            <section key={g.name}>
              <h2><Line x={{ ...g, fresh: false }} /></h2>
              <ul>{g.items.map((x) => <li key={x.name} className={x.head ? 'sub' : undefined}><Line x={x} icon={menu === menus[0]} /></li>)}</ul>
            </section>
          ))}
        </div>
      </div>
      <Dock />
    </main>
  )
}
function Line({ x, icon = false }: { x: Entry; icon?: boolean }) {
  const text = <>{icon && <Mark name={x.name} />}<span>{x.name}{x.fresh && <Dot />}</span></>
  if (x.post) return <PostLink id={x.post} title={x.name}>{text}</PostLink>
  return x.href ? <a href={x.href}>{text}</a> : <div>{text}</div>
}
function Recent() {
  const list = useRecent()
  if (!list.length) return null
  return (
    <div className="recent" role="group" aria-label="최근 본 글">
      {list.map((x) => (
        <span key={x.id}>
          <PostLink id={x.id} title={x.title}>{x.title}</PostLink>
          <button type="button" aria-label={`${x.title} 지우기`} onClick={() => forget(x.id)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m7 7 10 10M17 7 7 17" /></svg></button>
        </span>
      ))}
    </div>
  )
}
function Dock() {
  const dark = useDark()
  const help = useRef<HTMLDialogElement>(null), mail = useRef<HTMLInputElement>(null)
  const [copied, setCopied] = useState(false)
  const open = () => { setCopied(false); help.current?.showModal(); mail.current?.select() }
  const copy = async () => {
    // 복사 권한이 없으면 주소를 선택해 두어 직접 복사할 수 있게 한다
    try { await navigator.clipboard.writeText(SITE.email); setCopied(true) } catch { mail.current?.select() }
  }
  return (
    <>
      <div className="dock">
        <button type="button" onClick={switchTheme}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.500A8.500 8.500 0 0 1 9.500 4a8.500 8.500 0 1 0 10.500 10.500z" /></svg>{dark ? '라이트모드' : '다크모드'}</button>
        <button type="button" aria-haspopup="dialog" onClick={open}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 14v-2a8 8 0 0 1 16 0v2M4 13h3v6H5.500A1.500 1.500 0 0 1 4 17.500zM20 13h-3v6h1.500a1.500 1.500 0 0 0 1.500-1.500zM18.500 19c0 1.500-1.500 2.500-5 2.500" /></svg>고객센터</button>
        <a href={BLOG} target="_blank" rel="noopener"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4h14v16H5zM9 9h6M9 13h6" /></svg>블로그</a>
        <a href={href('/more')}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10.2 5.0L10.3 2.3L13.7 2.3L13.8 5.0L15.7 5.8L17.7 4.0L20.0 6.3L18.2 8.3L19.0 10.2L21.7 10.3L21.7 13.7L19.0 13.8L18.2 15.7L20.0 17.7L17.7 20.0L15.7 18.2L13.8 19.0L13.7 21.7L10.3 21.7L10.2 19.0L8.3 18.2L6.3 20.0L4.0 17.7L5.8 15.7L5.0 13.8L2.3 13.7L2.3 10.3L5.0 10.2L5.8 8.3L4.0 6.3L6.3 4.0L8.3 5.8z" /><circle cx="12" cy="12" r="3" /></svg>설정</a>
      </div>
      <dialog className="modal" ref={help} aria-labelledby="helpTitle" onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close() }}>
        <div>
          <h2 id="helpTitle">고객센터</h2>
          <p>궁금한 점은 아래 이메일로 보내 주세요.</p>
          <div className="copy"><input ref={mail} type="text" value={SITE.email} aria-label="이메일 주소" readOnly onClick={(e) => e.currentTarget.select()} /><button type="button" aria-live="polite" onClick={copy}>{copied ? '복사됨' : '복사'}</button></div>
          <button type="button" className="close" onClick={() => help.current?.close()}>닫기</button>
        </div>
      </dialog>
    </>
  )
}
