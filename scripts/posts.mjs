// 티스토리 블로그의 분류와 글 목록을 읽어 public/posts.json 을 만든다. 본문은 가져오지 않는다.
import fs from 'node:fs'

const BLOG = 'https://sssungsik.tistory.com'
const FILE = new URL('../public/posts.json', import.meta.url)
const AT_ONCE = 4 // 블로그에 부담을 주지 않게 한 번에 받는 페이지 수를 제한한다

const NAMED = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', lsquo: '‘', rsquo: '’', ldquo: '“', rdquo: '”', hellip: '…', middot: '·', bull: '•', ndash: '–', mdash: '—', rarr: '→', larr: '←', times: '×', divide: '÷' }
const text = (html) => html.replace(/<[^>]*>/g, '')
  .replace(/&(?:#(\d+)|#x([\da-f]+)|(\w+));/gi, (all, d, h, n) => d ? String.fromCodePoint(+d) : h ? String.fromCodePoint(parseInt(h, 16)) : NAMED[n] ?? all)
  .replace(/\s+/g, ' ').trim()

let waiting = []
let running = 0
async function get(path) {
  if (running >= AT_ONCE) await new Promise((go) => waiting.push(go))
  running++
  try {
    for (let i = 1; ; i++) {
      try {
        const r = await fetch(BLOG + path, { headers: { 'User-Agent': 'Mozilla/5.0' }, signal: AbortSignal.timeout(20000) })
        if (!r.ok) throw new Error(`${path} 응답 ${r.status}`)
        return await r.text()
      } catch (e) {
        if (i === 3) throw e
        await new Promise((go) => setTimeout(go, i * 1500))
      }
    }
  } finally {
    running--
    waiting.shift()?.()
  }
}

const total = (html) => Number(html.match(/<p>글 ([\d,]+)개<\/p>/)?.[1].replaceAll(',', '') ?? 0)
// 오늘 쓴 글은 날짜 대신 시각(09:38:50)만 나오므로 오늘 날짜(한국 시간)로 바꾼다
const day = (s) => /^\d+:\d+/.test(s)
  ? new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10)
  : (s.match(/\d+/g) ?? []).slice(0, 3).map((x) => x.padStart(2, '0')).join('-')
const items = (html) => [...html.matchAll(/<a class="item" href="\/(\d+)[^"]*">([\s\S]*?)<\/a>/g)].map(([, id, body]) => ({
  id: Number(id),
  title: text(body.match(/<strong>([\s\S]*?)<\/strong>/)?.[1] ?? ''),
  sum: text(body.match(/class="sum">([\s\S]*?)<\/span>/)?.[1] ?? '').slice(0, 110),
  date: day(text(body.match(/class="date">([\s\S]*?)<\/span>/)?.[1] ?? '')),
}))
async function list(path) {
  const first = await get(path)
  const found = items(first)
  const pages = found.length ? Math.ceil(total(first) / found.length) : 0
  const rest = await Promise.all(Array.from({ length: Math.max(0, pages - 1) }, (_, i) => get(`${path}?page=${i + 2}`)))
  return { total: total(first), items: [...found, ...rest.flatMap(items)] }
}

const home = await get('/')
const cats = []
let group = null
for (const [, href, kind, name] of home.matchAll(/<a href="(\/category\/[^"]+)" class="(link_item|link_sub_item)">([\s\S]*?)<\/a>/g)) {
  if (kind === 'link_item') cats.push(group = { name: text(name), path: href, subs: [] })
  else group.subs.push({ name: text(name), path: href })
}
if (!cats.length) throw new Error('분류를 찾지 못했습니다. 블로그 스킨이 바뀌었는지 확인하세요.')

const posts = new Map()
await Promise.all(cats.map(async (g) => {
  const [all, ...subs] = await Promise.all([list(g.path), ...g.subs.map((s) => list(s.path))])
  subs.forEach((s, i) => s.items.forEach((p) => posts.set(p.id, { ...p, g: g.name, c: g.subs[i].name })))
  all.items.forEach((p) => { if (!posts.has(p.id)) posts.set(p.id, { ...p, g: g.name, c: g.name }) })
}))

const count = total(await get('/category'))
if (!posts.size || posts.size < count * 0.9) throw new Error(`글을 일부만 읽었습니다 (${posts.size}/${count})`)

// 인기 글: 사이드바의 인기 글 순서
const popular = [...(home.split('인기 글</h2>')[1] ?? '').split('</section>')[0].matchAll(/<a href="\/(\d+)/g)].map((m) => Number(m[1])).filter((id) => posts.has(id))

const data = {
  cats: cats.map((g) => ({ name: g.name, subs: g.subs.map((s) => s.name) })),
  popular,
  posts: [...posts.values()].sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id),
}
fs.writeFileSync(FILE, JSON.stringify(data, null, 1) + '\n')
console.log(`글 ${posts.size}/${count}개, 분류 ${cats.length}개, 인기 글 ${popular.length}개`)
