import { useEffect, useRef, type RefObject } from 'react'
import { cx } from '@/lib/format'
import { drawRoom, type RoomDrawState } from '../ward/furni/drawRoom'
import type { View } from '../ward/scene/iso'

export interface RoomFrame {
  dt: number
  time: number
  now: number
  width: number
  height: number
}

/** Et rom i 2.5D som tegnes fortløpende. `paint` gir innholdet, `over` tegner oppå. */
export function RoomCanvas({
  paint,
  over,
  onDown,
  onMove,
  onUp,
  label,
  className,
  viewRef,
}: {
  paint: (f: RoomFrame) => RoomDrawState
  over?: (ctx: CanvasRenderingContext2D, v: View, f: RoomFrame) => void
  onDown?: (x: number, y: number) => void
  onMove?: (x: number, y: number) => void
  onUp?: () => void
  label: string
  className?: string
  viewRef?: RefObject<View | null>
}) {
  const wrapRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const latest = useRef({ paint, over, onDown, onMove, onUp })
  latest.current = { paint, over, onDown, onMove, onUp }

  useEffect(() => {
    const wrap = wrapRef.current
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!wrap || !canvas || !ctx) return
    const light = document.createElement('canvas')
    const lctx = light.getContext('2d')!
    let w = 1
    let h = 1
    let dpr = 1
    const resize = () => {
      const rect = wrap.getBoundingClientRect()
      dpr = Math.min(2.5, window.devicePixelRatio || 1)
      w = Math.max(1, Math.round(rect.width))
      h = Math.max(1, Math.round(rect.height))
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
    }
    resize()
    const ro = new ResizeObserver(resize)
    ro.observe(wrap)
    let raf = 0
    let last = performance.now()
    let time = 0
    let visible = true
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame)
      const dt = Math.min(0.1, (now - last) / 1000)
      last = now
      if (!visible) return
      time += dt
      const f = { dt, time, now, width: w, height: h }
      const v = drawRoom(ctx, w, h, dpr, latest.current.paint(f), light, lctx)
      if (viewRef) viewRef.current = v
      latest.current.over?.(ctx, v, f)
    }
    raf = requestAnimationFrame(frame)
    const onVisibility = () => {
      visible = document.visibilityState === 'visible'
      last = performance.now()
    }
    document.addEventListener('visibilitychange', onVisibility)

    const at = (e: PointerEvent): [number, number] => {
      const rect = canvas.getBoundingClientRect()
      return [e.clientX - rect.left, e.clientY - rect.top]
    }
    const down = (e: PointerEvent) => {
      canvas.setPointerCapture(e.pointerId)
      latest.current.onDown?.(...at(e))
    }
    const move = (e: PointerEvent) => latest.current.onMove?.(...at(e))
    const up = () => latest.current.onUp?.()
    canvas.addEventListener('pointerdown', down)
    canvas.addEventListener('pointermove', move)
    canvas.addEventListener('pointerup', up)
    canvas.addEventListener('pointercancel', up)
    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      document.removeEventListener('visibilitychange', onVisibility)
      canvas.removeEventListener('pointerdown', down)
      canvas.removeEventListener('pointermove', move)
      canvas.removeEventListener('pointerup', up)
      canvas.removeEventListener('pointercancel', up)
    }
  }, [viewRef])

  return (
    <div ref={wrapRef} className={cx('relative', className)}>
      <canvas ref={canvasRef} className="absolute inset-0 block h-full w-full touch-none" role="img" aria-label={label} />
    </div>
  )
}
