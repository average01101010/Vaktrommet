import { useEffect, useRef } from 'react'
import { drawFigure, type FigureStyle } from '../ward/scene/character'
import type { View } from '../ward/scene/iso'

/** En figur som stillbilde: hele kroppen, eller bare hodet. */
export function FigureThumb({ style, crop = 'kropp', size = 56, className }: { style: FigureStyle; crop?: 'kropp' | 'hode' | 'byste'; size?: number; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const key = JSON.stringify(style)
  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    const px = size * 2
    canvas.width = canvas.height = px
    ctx.clearRect(0, 0, px, px)
    // Høyden figuren skal fylle, i figurens egne mål (fot til isse er ca. 45)
    const span = crop === 'kropp' ? 54 : crop === 'byste' ? 34 : 27
    const s = px / span
    const sy = crop === 'kropp' ? px * 0.93 : crop === 'byste' ? px + 14 * s : px + 20.5 * s
    const v = { s, tw: s * 50, th: s * 25, zh: s * 28, ox: 0, oy: 0, width: px, height: px } as View
    drawFigure(ctx, v, style, { sx: px / 2, sy, flip: 1, away: false, sitting: false, walking: false, phase: 0, time: 1, alpha: 1, tired: false })
  }, [key, crop, size, style])
  return <canvas ref={ref} className={className} style={{ width: size, height: size }} aria-hidden="true" />
}
