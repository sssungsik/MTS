import type { ReactNode } from 'react'
import { screenOf } from '../articles'
import { postUrl, type Post } from '../data'
import { see } from '../recent'
import { href } from '../route'
import { Mark } from './Mark'

/** 블로그 글은 새 창에서, 이 사이트에 화면이 있는 글은 그 화면으로 연다. 최근 본 글에 남긴다 */
export function PostLink({ id, title, className, children }: { id: number; title: string; className?: string; children: ReactNode }) {
  const screen = screenOf(id)
  if (screen) return <a className={className} href={href(screen)} onClick={() => see(id, title)}>{children}</a>
  return <a className={className} href={postUrl(id)} target="_blank" rel="noopener" onClick={() => see(id, title)}>{children}</a>
}
export function PostRow({ post, sub = true }: { post: Post; sub?: boolean }) {
  return (
    <PostLink id={post.id} title={post.title} className="row">
      <Mark name={post.c} />
      <span className="txt"><strong>{post.title}</strong>{sub && <span>{post.c}</span>}</span>
    </PostLink>
  )
}
export const Arrow = () => <svg className="arrow" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7" /></svg>
export const Dot = () => <i className="dot" role="img" aria-label="새 글" />

/** 하나를 고르는 버튼 묶음 */
export function Choice<T extends string>({ className, label, value, options, onPick }: { className: string; label: string; value: T; options: readonly (readonly [T, ReactNode])[]; onPick: (v: T) => void }) {
  return (
    <div className={className} role="group" aria-label={label}>
      {options.map(([v, text]) => <button key={v} type="button" aria-pressed={v === value} onClick={() => onPick(v)}>{text}</button>)}
    </div>
  )
}
