import { BLOG, SITE } from '../config'
import { usePosts, useVisits } from '../data'
import { listHref } from '../route'
import { switchTheme, useDark } from '../theme'
import { fmt } from '../util'

const LINKS = [['블로그', BLOG], ['GitHub', 'https://github.com/sssungsik'], ['GitLab', 'https://gitlab.com/sssungsik']]

export function More() {
  const dark = useDark()
  const { data: days } = useVisits()
  const { data: { posts } } = usePosts()
  const last = days[days.length - 1]
  return (
    <main className="app">
      <h1>설정</h1>
      <div className="stats">
        <div>최근 하루 조회수<b>{last ? fmt(last.v) : '-'}</b></div>
        <div>최근 7일 조회수<b>{last ? fmt(days.slice(-7).reduce((a, x) => a + x.v, 0)) : '-'}</b></div>
        <div>블로그 글<b>{posts.length ? fmt(posts.length) : '-'}</b></div>
      </div>
      <button type="button" className="row" onClick={switchTheme}><span className="txt"><strong>화면 테마</strong></span><span className="end">{dark ? '다크' : '라이트'}</span></button>
      <a className="row" href={listHref()}><span className="txt"><strong>전체 글</strong></span></a>
      {LINKS.map(([name, url]) => <a key={name} className="row" href={url} target="_blank" rel="noopener"><span className="txt"><strong>{name}</strong></span></a>)}
      <a className="row" href={`mailto:${SITE.email}`}><span className="txt"><strong>이메일</strong></span></a>
      <p className="source">개인이 만든 사이트이며 금융회사가 아닙니다. 시세는 참고용이며 투자 권유가 아닙니다.</p>
    </main>
  )
}
