import { SCREENS } from './config'

// content/글번호.html 이 있는 글은 이 사이트 안에서 연다. 원본은 블로그에 있으므로 블로그에서 고치면 여기도 고친다
const files = import.meta.glob<string>('../content/*.html', { query: '?raw', import: 'default', eager: true })
const articles = new Map(Object.entries(files).map(([path, html]) => [Number(path.match(/(\d+)\.html$/)?.[1]), html]))

export const articleOf = (id: number) => articles.get(id)
/** 블로그로 나가지 않고 열 수 있는 화면 주소 */
export const screenOf = (id: number) => SCREENS[id] ?? (articles.has(id) ? `/post/${id}` : undefined)
