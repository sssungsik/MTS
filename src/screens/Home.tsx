import { useEffect, useState } from 'react'
import { COIN } from '../config'
import { useCoin } from '../coin'
import { Delta, ViewsChart } from '../charts/ViewsChart'
import { useIndices, usePosts, useStocks, useVisits, type Post } from '../data'
import { Brand } from '../parts/Brand'
import { Mark } from '../parts/Mark'
import { Choice, PostRow } from '../parts/Row'
import { Spark } from '../parts/Spark'
import { href, listHref, type Route } from '../route'
import { dot2, fmt, monthDay, pct, store, tone, won } from '../util'

const PANES = [['stocks', '관심종목'], ['posts', '전체글'], ['views', '조회수']] as const
type Pane = (typeof PANES)[number][0]
const asPane = (v: unknown) => PANES.find(([p]) => p === v)?.[0]

export function Home({ route }: { route: Route }) {
  const wanted = asPane(route.params.get('pane'))
  const [pane, setPane] = useState<Pane>(() => wanted ?? asPane(store.get('session', 'pane')) ?? 'stocks')
  useEffect(() => { if (wanted) setPane(wanted) }, [route, wanted])
  useEffect(() => store.set('session', 'pane', pane), [pane])
  return (
    <main className="app">
      <section id="home"><Brand /><Market /></section>
      <Choice className="pick" label="홈 내용" value={pane} options={PANES} onPick={setPane} />
      {pane === 'stocks' && <Stocks />}
      {pane === 'posts' && <AllPosts />}
      {pane === 'views' && <Views />}
    </main>
  )
}

/** 앞의 두 지수는 긴 카드, 나머지는 두 개씩 쌓는다 */
function Market() {
  const { data } = useIndices()
  if (!data.length) return null
  return (
    <div className="market">
      <div className="cards" tabIndex={0} role="group" aria-label="주가지수">
        {data.map((x, i) => (
          <div key={x.name} className={i < 2 ? 'card tall' : 'card'}>
            <h3>{x.name}</h3><b>{dot2(x.price)}</b>
            <p className={tone(x.diff)}>{x.diff > 0 ? '+' : ''}{dot2(x.diff)} ({pct(x.rate, 2)})</p>
            {i < 2 && <dl><dt>고가</dt><dd>{dot2(x.high)}</dd><dt>저가</dt><dd>{dot2(x.low)}</dd><dt>거래대금</dt><dd>{won(x.amount)}</dd></dl>}
          </div>
        ))}
      </div>
      <p className="source">{monthDay(data[0].date)} 종가, 출처: 금융위원회 지수시세정보</p>
    </div>
  )
}

function Stocks() {
  const { data, done } = useStocks()
  const { data: { posts } } = usePosts()
  const coin = useCoin()
  return (
    <>
      <section className="block stocks">
        {data.length > 0 && <p className="meta">주식은 {monthDay(data[0].date)} 종가, 거래량은 전 거래일과 비교</p>}
        {!data.length && <p className="empty">{done ? '시세를 불러오지 못했습니다.' : '불러오는 중입니다.'}</p>}
        {data.map((s, i) => (
          <a key={s.code} className="row" href={href(`/now?tab=chart&stock=${i}`)}>
            <Mark name={s.name} />
            <span className="txt"><strong>{s.name}</strong><span>거래량 {s.prevVol > 0 ? pct((s.vol / s.prevVol - 1) * 100) : '-'}</span></span>
            <Spark values={s.closes} className={tone(s.rate)} label={`최근 ${s.closes.length}거래일 종가 추이`} />
            <span className="quote"><b className={tone(s.rate)}>{pct(s.rate)}</b><span>{fmt(s.price)}원</span></span>
          </a>
        ))}
        {COIN && coin && (
          <a className={coin.live ? 'row coin live' : 'row coin'} href={`https://upbit.com/exchange?code=CRIX.UPBIT.${COIN.code}`} target="_blank" rel="noopener">
            <Mark name={COIN.name} />
            <span className="txt"><strong>{COIN.name}</strong><span>{coin.live ? '실시간' : '다시 연결 중'}</span></span>
            <span className="live-chart">{coin.ticks.length > 1 && <Spark values={coin.ticks} className={tone(coin.rate)} label="접속 후 가격 흐름" />}</span>
            {/* key가 바뀌면 새로 그려져 같은 방향이 이어져도 깜빡인다 */}
            <span className="quote"><b className={tone(coin.rate)}>{pct(coin.rate)}</b><span key={coin.turn} className={coin.move > 0 ? 'flash-up' : coin.move < 0 ? 'flash-down' : ''}>{fmt(coin.price)}원</span></span>
          </a>
        )}
        <p className="source">출처: 금융위원회 주식시세정보{COIN && coin && ', 업비트'}</p>
        <a className="more" href={href('/explore')}>관심종목 브리핑 보기</a>
      </section>
      {posts.length > 0 && <section className="block latest"><h2>최근 글</h2>{posts.slice(0, 3).map((p) => <PostRow key={p.id} post={p} />)}</section>}
    </>
  )
}

function AllPosts() {
  const { data: { posts, popular }, done } = usePosts()
  if (!posts.length) return <p className="empty">{done ? '글 목록을 불러오지 못했습니다.' : '불러오는 중입니다.'}</p>
  const hot = popular.map((id) => posts.find((p) => p.id === id)).filter((p): p is Post => !!p)
  return (
    <div id="posts">
      <section className="block"><h2>✨최근 글</h2>{posts.slice(0, 4).map((p) => <PostRow key={p.id} post={p} />)}</section>
      {hot.length > 0 && <section className="block ranked"><h2>🔥인기 글</h2>{hot.slice(0, 4).map((p) => <PostRow key={p.id} post={p} />)}</section>}
      <a className="more" href={listHref()}>전체 글 보기</a>
    </div>
  )
}

function Views() {
  const { data, done } = useVisits()
  if (data.length < 2) return <p className="empty">{done ? '조회수를 불러오지 못했습니다.' : '불러오는 중입니다.'}</p>
  const last = data[data.length - 1]
  return (
    <section className="block" id="quote">
      <p className="price">{fmt(last.v)}<small>회</small></p>
      <p className="diff">블로그 {monthDay(last.d)} 조회수, 전날보다 <Delta now={last.v} before={data[data.length - 2].v} /></p>
      <ViewsChart days={data} />
      <a className="more" href={href('/now')}>현재가 보기</a>
    </section>
  )
}
