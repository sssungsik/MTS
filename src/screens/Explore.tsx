import { useMemo, useState } from 'react'
import { briefLines } from '../brief'
import { isHidden, usePosts, useStocks, type Post } from '../data'
import { Brand } from '../parts/Brand'
import { Mark } from '../parts/Mark'
import { Arrow, Choice, PostLink, PostRow } from '../parts/Row'
import { href, listHref } from '../route'
import { monthDay, pct, tone } from '../util'

export function Explore() {
  const { data: { posts } } = usePosts()
  const shown = useMemo(() => posts.filter((p) => !isHidden(p.g) && !isHidden(p.c)), [posts])
  return (
    <main className="app">
      <section className="now">
        <Brand />
        <div className="brief"><Brief /></div>
        {shown.length > 0 && <><Today posts={shown} /><Topics posts={shown} /></>}
      </section>
    </main>
  )
}

function Brief() {
  const { data, done } = useStocks()
  const [picked, setPicked] = useState('0')
  if (!data.length) return <p className="empty">{done ? '시세를 불러오지 못했습니다.' : '불러오는 중입니다.'}</p>
  const s = data[+picked]
  return (
    <>
      <div className="top"><h2>관심종목 브리핑</h2><span>{monthDay(data[0].date)} 종가 기준</span></div>
      <Choice className="picks" label="종목" value={picked} onPick={setPicked} options={data.map((x, i) => [String(i), <><Mark name={x.name} />{x.name}<b className={tone(x.rate)}>{pct(x.rate)}</b></>])} />
      <div aria-live="polite">
        {/* 두 줄까지만 보이고, 누르면 현재가의 종목요약에서 전체를 본다 */}
        <a className="digest" href={href(`/now?tab=info&stock=${picked}`)}>
          <span className="label"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="12" /><path d="M13.200 4.500 7 13.200h4.200l-.800 6.300L17 10.700h-4.300z" /></svg>시세 요약<Arrow /></span>
          <span className="text">{s.name}: {briefLines(s).join(' ')}</span>
        </a>
      </div>
      <p className="source">시세를 정해진 규칙으로 정리한 글이며 투자 권유가 아닙니다. 출처: 금융위원회 주식시세정보</p>
    </>
  )
}

function Today({ posts }: { posts: Post[] }) {
  const now = new Date(), day = Math.floor((now.getTime() - now.getTimezoneOffset() * 6e4) / 864e5)
  const p = posts[(day * 97) % posts.length] // 97씩 건너뛰어 비슷한 글이 며칠씩 이어지지 않게 한다
  return (
    <section className="today">
      <h2>오늘의 글</h2>
      <PostLink id={p.id} title={p.title}><Mark name={p.c} /><span className="txt"><strong>{p.title}</strong><span>{p.c}</span></span><Arrow /></PostLink>
    </section>
  )
}

/** 글이 3개 이상인 분류를 글이 많은 순서로 보여 준다 */
function Topics({ posts }: { posts: Post[] }) {
  const topics = useMemo(() => {
    const by = new Map<string, Post[]>()
    for (const p of posts) by.set(p.c, [...(by.get(p.c) ?? []), p])
    return [...by].filter(([, list]) => list.length >= 3).sort((a, b) => b[1].length - a[1].length)
  }, [posts])
  const [picked, setPicked] = useState('')
  const topic = topics.find(([name]) => name === picked) ?? topics[0]
  if (!topic) return null
  const [name, list] = topic
  return (
    <section className="topics">
      <h2>주제별 골라보기</h2>
      <Choice className="chips" label="주제" value={name} onPick={setPicked} options={topics.map(([n]) => [n, n])} />
      <div aria-live="polite">
        {list.slice(0, 5).map((p) => <PostRow key={p.id} post={p} sub={false} />)}
        <a className="more" href={listHref(list[0].g, name)}>{name} 글 모두 보기</a>
      </div>
    </section>
  )
}
