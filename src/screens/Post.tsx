import { memo, useEffect, useRef, type MouseEvent } from 'react'
import { articleOf } from '../articles'
import { postUrl, usePosts } from '../data'
import { Brand } from '../parts/Brand'
import { Mark } from '../parts/Mark'
import { href, listHref, type Route } from '../route'
import { dots, store } from '../util'

const BAR = 56 // 위에 고정된 상단 바의 높이

/** /post/글번호 */
export function Post({ route }: { route: Route }) {
  const id = Number(route.path[1]), html = articleOf(id)
  const { data: { posts } } = usePosts()
  const post = posts.find((p) => p.id === id)
  return (
    <>
      <header className="bar">
        <button type="button" aria-label="뒤로" onClick={() => { if (history.length > 1) history.back(); else location.hash = href('/') }}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 5-7 7 7 7" /></svg></button>
        <Brand link />
      </header>
      <main className="app">
        {html ? (
          <article>
            {post && <>
              <a className="cate" href={listHref(post.g, post.c)}><Mark name={post.c} />{post.c}</a>
              <h1 className="title">{post.title}</h1>
              <p className="meta">{dots(post.date)}</p>
            </>}
            <Body html={html} />
            <a className="more" href={postUrl(id)} target="_blank" rel="noopener">블로그에서 댓글 쓰기</a>
          </article>
        ) : (
          <>
            <p className="empty">이 글은 블로그에서 볼 수 있습니다.</p>
            <a className="more" href={Number.isInteger(id) && id > 0 ? postUrl(id) : href('/list')}>{Number.isInteger(id) && id > 0 ? '블로그에서 보기' : '전체 글 보기'}</a>
          </>
        )}
      </main>
    </>
  )
}

/** 글은 저장소의 content 폴더에서만 읽으므로 HTML을 그대로 넣는다 */
const Body = memo(function Body({ html }: { html: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const line = (tabs: HTMLElement) => BAR + tabs.offsetHeight + 16 // 상단 바와 섹션 탭 아래

  // 스크롤하면 보고 있는 섹션의 탭을 표시한다
  useEffect(() => {
    const tabs = ref.current?.querySelector<HTMLElement>('.g-tabs')
    if (!ref.current || !tabs) return
    const heads = [...ref.current.querySelectorAll('h2')], buttons = [...tabs.querySelectorAll('button')]
    let now = -1
    const spy = () => {
      const i = Math.max(0, heads.findLastIndex((h) => h.getBoundingClientRect().top <= line(tabs))), b = buttons[i]
      if (i === now || !b) return
      now = i
      buttons.forEach((x) => { if (x === b) x.setAttribute('aria-current', 'true'); else x.removeAttribute('aria-current') })
      tabs.scrollLeft = b.offsetLeft - (tabs.clientWidth - b.offsetWidth) / 2
    }
    spy()
    addEventListener('scroll', spy, { passive: true })
    return () => removeEventListener('scroll', spy)
  }, [html])

  const click = (e: MouseEvent<HTMLDivElement>) => {
    const target = e.target as Element, tabs = target.closest<HTMLElement>('.g-tabs'), b = target.closest('button')
    if (target.closest('.g-next')) store.set('session', 'menu', '상품') // 메뉴의 상품 탭을 연다
    if (!tabs || !b) return
    const h = ref.current?.querySelectorAll('h2')[[...tabs.querySelectorAll('button')].indexOf(b)]
    if (h) scrollTo({ top: scrollY + h.getBoundingClientRect().top - line(tabs) + 2, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  }
  return <div className="article_view" ref={ref} onClick={click} dangerouslySetInnerHTML={{ __html: html }} />
})
