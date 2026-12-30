import { useEffect, useMemo, useState } from 'react'
import { briefLines } from '../brief'
import { StockChart } from '../charts/StockChart'
import { useCharts, useInfo, useStocks, type DayRow, type Info } from '../data'
import { Brand } from '../parts/Brand'
import { Mark } from '../parts/Mark'
import { Choice } from '../parts/Row'
import { Spark } from '../parts/Spark'
import type { Route } from '../route'
import { fmt, monthDay, pct, tone, volume, ymd } from '../util'

const TABS = [['chart', '차트'], ['info', '종목요약'], ['daily', '시세'], ['filing', '공시'], ['dividend', '배당']] as const
type Tab = (typeof TABS)[number][0]
const NO_ROWS: DayRow[] = []

// 다른 화면에 다녀와도 보던 종목과 탭을 유지한다
let last: { tab: Tab; stock: number } = { tab: 'chart', stock: 0 }
function wanted(route: Route) {
  const tab = TABS.find(([t]) => t === route.params.get('tab'))?.[0] ?? last.tab
  const n = route.params.get('stock')
  return { tab, stock: n && /^\d+$/.test(n) ? +n : last.stock }
}

export function Now({ route }: { route: Route }) {
  const { data: list, done } = useStocks()
  const charts = useCharts(), infos = useInfo()
  const [view, setView] = useState(() => wanted(route))
  useEffect(() => setView(wanted(route)), [route])
  useEffect(() => { last = view }, [view])

  const s = list[view.stock] ?? list[0]
  const chart = charts.data.find((x) => x.code === s?.code), rows = chart?.rows ?? NO_ROWS
  const info = infos.data.find((x) => x.code === s?.code)
  if (!s) return <main className="app"><section className="now"><Brand /><p className="empty">{done ? '시세를 불러오지 못했습니다.' : '불러오는 중입니다.'}</p></section></main>

  const n = s.closes.length, diff = s.closes[n - 1] - s.closes[n - 2], t = tone(diff), { tab } = view
  return (
    <main className="app">
      <section className="now">
        <Brand />
        <div id="stock">
          <div className="find-stock">
            <label>
              <span className="logo"><Mark name={s.name} /></span>
              <select aria-label="종목 선택" value={list.indexOf(s)} onChange={(e) => setView({ tab, stock: +e.target.value })}>
                {list.map((x, i) => <option key={x.code} value={i}>{x.name}</option>)}
              </select>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m7 10 5 5 5-5" /></svg>
            </label>
            <span className="krx">KRX</span>
          </div>
          <p className="code">{s.code}{chart?.market && ` | ${chart.market}`}</p>
          <div className="hero">
            <div>
              <p className={`price ${t}`}>{fmt(s.price)}</p>
              <p className="change"><span className={t}>{diff > 0 ? '▲' : diff < 0 ? '▼' : ''}{fmt(Math.abs(diff))} &nbsp;{pct(s.rate, 2)}</span> {fmt(s.vol)}주</p>
            </div>
            <span className="trend"><span className={t}><Spark values={s.closes} label={`최근 ${n}거래일 종가 추이`} /></span></span>
          </div>
          <Choice className="pick tabs3" label="종목 정보" value={tab} options={TABS} onPick={(v) => setView({ ...view, tab: v })} />
          {tab === 'chart' && <StockChart key={s.code} name={s.name} rows={rows} done={charts.done} />}
          {tab === 'info' && <><div className="sum">{briefLines(s).map((x) => <p key={x}>{x}</p>)}</div><Facts rows={rows} /></>}
          {tab === 'daily' && <Daily rows={rows} done={charts.done} />}
          {tab === 'filing' && <Filings name={s.name} info={info} done={infos.done} />}
          {tab === 'dividend' && <Dividends rows={rows} info={info} done={infos.done} />}
          {tab !== 'filing' && tab !== 'dividend' && <p className="source">{monthDay(s.date)} 종가이며 투자 권유가 아닙니다. 출처: 금융위원회 주식시세정보</p>}
        </div>
      </section>
    </main>
  )
}
const Empty = ({ done, got, name, none }: { done: boolean; got: boolean; name: string; none: string }) =>
  <p className="empty">{!done ? '불러오는 중입니다.' : got ? none : `${name} 데이터를 불러오지 못했습니다.`}</p>

function Facts({ rows }: { rows: DayRow[] }) {
  const facts = useMemo(() => {
    const day = rows[rows.length - 1]
    if (!day) return []
    const from = String(+day[0] - 10000), year = rows.filter((r) => r[0] > from)
    return [['시가', fmt(day[1])], ['52주 최고', fmt(Math.max(...year.map((r) => r[2])))], ['고가', fmt(day[2])], ['52주 최저', fmt(Math.min(...year.map((r) => r[3])))], ['저가', fmt(day[3])], ['거래량', volume(day[5])]]
  }, [rows])
  return <dl className="facts">{facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
}
function Daily({ rows, done }: { rows: DayRow[]; done: boolean }) {
  if (rows.length < 2) return <Empty done={done} got={false} name="시세" none="" />
  const part = rows.slice(-31)
  return (
    <table>
      <thead><tr><th>일자</th><th>종가</th><th>전일대비</th><th>거래량</th></tr></thead>
      <tbody>
        {part.slice(1).map((r, i) => {
          const before = part[i][4], d = r[4] - before
          return <tr key={r[0]}><td>{ymd(r[0]).slice(2)}</td><td className={tone(d)}>{fmt(r[4])}</td><td className={tone(d)}>{pct((d / before) * 100, 2)}</td><td>{volume(r[5])}</td></tr>
        }).reverse()}
      </tbody>
    </table>
  )
}
function Filings({ name, info, done }: { name: string; info?: Info; done: boolean }) {
  return (
    <>
      <a className="more" href={`https://search.naver.com/search.naver?where=news&query=${encodeURIComponent(name)}`} target="_blank" rel="noopener">{name} 뉴스 보기</a>
      {info?.filings?.length
        ? <div className="filings">{info.filings.map(([date, title, by, id]) => <a key={id} href={`https://dart.fss.or.kr/dsaf001/main.do?rcpNo=${encodeURIComponent(id)}`} target="_blank" rel="noopener"><strong>{title}</strong><span>{ymd(date)} &nbsp;{by}</span></a>)}</div>
        : <Empty done={done} got={!!info?.filings} name="공시" none="최근 6개월 공시가 없습니다." />}
      <p className="source">최근 6개월 공시이며, 누르면 원문이 열립니다. 출처: 금융감독원 전자공시시스템(DART)</p>
    </>
  )
}
function Dividends({ rows, info, done }: { rows: DayRow[]; info?: Info; done: boolean }) {
  // 기준일이 휴장일이면 그 직전 거래일 종가를 쓴다. 차트 기간 밖이면 비워 둔다
  const yieldOf = (base: string, amount: number) => {
    const close = rows.length && base <= rows[rows.length - 1][0] ? rows.findLast((r) => r[0] <= base)?.[4] : undefined
    return close ? `${((amount / close) * 100).toFixed(2)}%` : '-'
  }
  return (
    <>
      {info?.dividends?.length
        ? (
          <div className="dividends"><table className="grid">
            <thead><tr><th>기준일</th><th>배당금</th><th>수익률</th><th>지급일</th></tr></thead>
            <tbody>{info.dividends.map(([base, amount, paid]) => <tr key={base}><td>{ymd(base)}</td><td>{fmt(amount)}원</td><td>{yieldOf(base, amount)}</td><td>{paid ? ymd(paid) : '-'}</td></tr>)}</tbody>
          </table></div>
        )
        : <Empty done={done} got={!!info?.dividends} name="배당" none="배당 내역이 없습니다." />}
      <p className="source">보통주 1주 기준이며, 수익률은 배당금을 기준일 종가로 나눈 값입니다. 출처: 금융위원회 주식배당정보</p>
    </>
  )
}
