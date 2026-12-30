import { useState } from 'react'
import { ICON_URL, ICONS, LOGOS, MARKS } from '../logos'

export function Mark({ name }: { name: string }) {
  const [broken, setBroken] = useState('')
  const logo = LOGOS[name]
  if (logo) {
    return (
      <span className="mark" aria-hidden="true" style={{ background: logo.bg }}>
        <svg width="100%" height="100%" viewBox={logo.box}>
          {logo.shapes.map(([fill, d, stroke], i) => <path key={i} fill={fill} d={d} stroke={stroke} strokeWidth={stroke ? 5 : undefined} />)}
        </svg>
      </span>
    )
  }
  const [bg, color, text] = MARKS[name] ?? ['', '', '']
  return (
    <span className="mark" aria-hidden="true" style={{ background: bg || 'var(--fill)', color: color || 'var(--sub)' }}>
      {text || name.slice(0, 2)}
      {/* 이미지를 못 받으면 글자가 보인다 */}
      {ICONS[name] && broken !== name && <img src={ICON_URL + ICONS[name]} alt="" loading="lazy" onError={() => setBroken(name)} />}
    </span>
  )
}
