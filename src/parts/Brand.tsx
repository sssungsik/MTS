import { useEffect, useState, useSyncExternalStore, type ReactNode } from 'react'
import { SITE, TICKER_SEC } from '../config'
import { useIndices } from '../data'
import { href } from '../route'
import { dot2, pct, tone } from '../util'

const wide = matchMedia('(min-width: 520px)')
const useWide = () => useSyncExternalStore((f) => { wide.addEventListener('change', f); return () => wide.removeEventListener('change', f) }, () => wide.matches)

// 화면을 옮겨도 순서가 이어지게 한다
let place = 0

/** 지수가 차례로 위로 넘어간다. 휴대폰처럼 좁으면 소개 글도 같은 자리에서 차례로 보여 준다 */
function Ticker() {
  const { data } = useIndices()
  const isWide = useWide()
  const [turn, setTurn] = useState(() => ({ now: place, old: -1 }))
  const lines: ReactNode[] = data.map((x) => <>{x.name} <b className={tone(x.rate)}>{dot2(x.price)} <small>{pct(x.rate)}</small></b></>)
  if (!isWide) lines.unshift(<span>{SITE.desc}</span>)
  const count = lines.length
  useEffect(() => {
    if (count < 2) return
    const t = setInterval(() => {
      if (document.hidden) return
      setTurn(({ now }) => ({ now: (place = (now + 1) % count), old: now % count }))
    }, TICKER_SEC * 1000)
    return () => clearInterval(t)
  }, [count])
  if (!data.length) return null
  const now = turn.now % count
  return (
    <div className="ticker">
      {turn.old >= 0 && turn.old < count && turn.old !== now && <p key={`out${turn.old}`} className="out" aria-hidden="true">{lines[turn.old]}</p>}
      <p key={`in${now}`} className={turn.old >= 0 ? 'in' : undefined}>{lines[now]}</p>
    </div>
  )
}
export function Brand({ link = false }: { link?: boolean }) {
  return (
    <div className="brand">
      {link ? <a className="name" href={href('/')}>{SITE.name}</a> : <h1 className="name">{SITE.name}</h1>}
      <p>{SITE.desc}</p>
      {TICKER_SEC > 0 && <Ticker />}
    </div>
  )
}
