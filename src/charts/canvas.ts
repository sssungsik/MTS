import { useEffect, useRef } from 'react'
import { useDark } from '../theme'

export const FONT = '12px "Pretendard Variable",Pretendard,sans-serif'
export const color = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim()
export type Draw = (g: CanvasRenderingContext2D, width: number) => void

/** 값, 폭, 테마가 바뀌거나 글꼴이 도착하면 다시 그린다. draw는 useCallback으로 감싸 넘긴다 */
export function useCanvas(height: number, draw: Draw) {
  const ref = useRef<HTMLCanvasElement>(null)
  const dark = useDark()
  useEffect(() => {
    const cv = ref.current
    if (!cv) return
    let on = true
    const paint = () => {
      const W = cv.clientWidth, g = cv.getContext('2d')
      if (!on || !W || !g) return
      const r = devicePixelRatio || 1
      cv.width = Math.round(W * r)
      cv.height = Math.round(height * r)
      g.scale(r, r)
      draw(g, W)
    }
    paint()
    const watch = new ResizeObserver(paint)
    watch.observe(cv)
    document.fonts?.ready.then(paint)
    return () => { on = false; watch.disconnect() }
  }, [height, draw, dark])
  return ref
}
/** 누르거나 움직인 자리의 봉 번호를 알려 준다 */
export function pointers(pick: (x: number, width: number) => number, set: (i: number) => void) {
  const move = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const b = e.currentTarget.getBoundingClientRect()
    set(pick(e.clientX - b.left, b.width))
  }
  const leave = () => set(-1)
  return { onPointerMove: move, onPointerDown: move, onPointerLeave: leave, onPointerCancel: leave }
}
