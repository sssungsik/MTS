import { useState } from 'react'
import { isNew, usePosts } from '../data'
import { Brand } from '../parts/Brand'
import { Mark } from '../parts/Mark'
import { Dot, PostLink } from '../parts/Row'
import { currentEntry, href, type Route } from '../route'
import { dots } from '../util'

const PAGE = 20
// 다른 화면에 다녀와도 펼쳐 둔 만큼 다시 보여 준다
const opened = new Map<number, number>()

/** /list, /list/분류, /list/분류/하위 분류 */
export function List({ route }: { route: Route }) {
  const [, g, c] = route.path
  const { data, done } = usePosts()
  const [count, setCount] = useState(() => opened.get(currentEntry()) ?? PAGE)
  const list = data.posts.filter((p) => (!g || p.g === g) && (!c || p.c === c))
  const more = () => { opened.set(currentEntry(), count + PAGE); setCount(count + PAGE) }
  return (
    <>
      <header className="bar">
        <button type="button" aria-label="뒤로" onClick={() => { if (history.length > 1) history.back(); else location.hash = href('/') }}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 5-7 7 7 7" /></svg></button>
        <Brand link />
      </header>
      <main className="app">
        <div className="head">{c && <Mark name={c} />}<div><h1>{c ?? g ?? '전체 글'}</h1><p>글 {list.length}개</p></div></div>
        {!list.length && <p className="empty">{!done ? '불러오는 중입니다.' : data.posts.length ? '글이 없습니다.' : '글 목록을 불러오지 못했습니다.'}</p>}
        {list.slice(0, count).map((p) => (
          <PostLink key={p.id} id={p.id} title={p.title} className="item">
            {!c && <Mark name={p.c} />}
            <span className="body"><strong>{p.title}{isNew(p) && <Dot />}</strong><span className="sum">{p.sum}</span><span className="date">{dots(p.date)}{!c && ` · ${p.c}`}</span></span>
          </PostLink>
        ))}
        {list.length > count && <button type="button" className="more" onClick={more}>더 보기 ({count}/{list.length})</button>}
      </main>
    </>
  )
}
