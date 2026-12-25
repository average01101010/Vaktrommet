import { CAT_COATS, COLLAR_BY_ID } from '@/data/wardrobe'
import type { CatState } from '@/types'
import { roundRect, shade } from './iso'

type Ctx = CanvasRenderingContext2D

export interface CatPose {
  sx: number
  sy: number
  flip: 1 | -1
  walking: boolean
  /** Sover sammenrullet. */
  asleep: boolean
  phase: number
  time: number
  /** Lukker øynene av velvære. */
  happy?: boolean
}

const TAU = Math.PI * 2

/** Avdelingskatten. Tegnes med `s` som figurene, og er omtrent så høy som et kne. */
export function drawCat(ctx: Ctx, s: number, cat: Pick<CatState, 'coat' | 'collar'>, p: CatPose): void {
  const c = CAT_COATS[cat.coat] ?? CAT_COATS[0]
  const collar = COLLAR_BY_ID[cat.collar]
  ctx.save()
  ctx.translate(p.sx, p.sy)
  ctx.fillStyle = 'rgba(28,37,38,0.2)'
  ctx.beginPath()
  ctx.ellipse(0, 0, 9 * s, 3.4 * s, 0, 0, TAU)
  ctx.fill()
  ctx.scale(p.flip, 1)
  ctx.lineCap = 'round'

  if (p.asleep) {
    const breath = 1 + Math.sin(p.time * 1.6) * 0.03
    ctx.fillStyle = c.base
    ctx.beginPath()
    ctx.ellipse(0, -4.4 * s, 8.6 * s, 5 * s * breath, 0, 0, TAU)
    ctx.fill()
    marks(ctx, s, c, 0, -4.6, 1)
    if (cat.collar === 'katt.genser') sweater(ctx, s, collar?.color ?? '#3F7F9A', -4.8, -8.6, 9.4, 7.4)
    // Halen ligger rundt kroppen
    ctx.strokeStyle = c.kind === 'maske' ? c.mark : shade(c.base, -0.1)
    ctx.lineWidth = 2.6 * s
    ctx.beginPath()
    ctx.moveTo(-7.4 * s, -3 * s)
    ctx.quadraticCurveTo(-3 * s, 1.4 * s, 4.6 * s, -1 * s)
    ctx.stroke()
    head(ctx, s, c, cat.collar, 5, -5, p, true)
    ctx.restore()
    return
  }

  const step = p.walking ? Math.sin(p.phase * 1.3) : 0
  // Halen
  const sway = Math.sin(p.time * (p.walking ? 5 : 1.7)) * 2
  ctx.strokeStyle = c.kind === 'maske' ? c.mark : shade(c.base, -0.08)
  ctx.lineWidth = 2.4 * s
  ctx.beginPath()
  ctx.moveTo(-7 * s, -8 * s)
  ctx.bezierCurveTo(-12 * s, -9 * s, (-12 + sway) * s, -16 * s, (-9.5 + sway) * s, -18.5 * s)
  ctx.stroke()
  // Bein
  for (const [x, k] of [[-5.6, 1], [-3.4, -1], [3.2, -1], [5.4, 1]] as const) {
    ctx.fillStyle = k > 0 ? c.base : shade(c.base, -0.12)
    const lift = Math.max(0, step * k) * 1.4
    roundRect(ctx, (x - 1.1 + step * k * 0.9) * s, (-5.6 - lift) * s, 2.4 * s, 5.6 * s, 1.1 * s)
    ctx.fill()
    if (c.kind === 'sokker' || c.kind === 'maske') {
      ctx.fillStyle = c.kind === 'maske' ? c.mark : c.belly
      roundRect(ctx, (x - 1.1 + step * k * 0.9) * s, (-2.2 - lift) * s, 2.4 * s, 2.2 * s, 1 * s)
      ctx.fill()
    }
  }
  // Kropp
  ctx.fillStyle = c.base
  roundRect(ctx, -8 * s, -11.4 * s, 15.6 * s, 7.8 * s, 3.9 * s)
  ctx.fill()
  ctx.fillStyle = c.belly
  ctx.beginPath()
  ctx.ellipse(1 * s, -4.6 * s, 5.4 * s, 1.5 * s, 0, 0, TAU)
  ctx.fill()
  marks(ctx, s, c, -0.6, -8.4, 1)
  if (cat.collar === 'katt.genser') sweater(ctx, s, collar?.color ?? '#3F7F9A', -5, -11.8, 10.6, 8)
  head(ctx, s, c, cat.collar, 7.4, -13.4 + Math.sin(p.time * 1.9) * 0.25, p, Boolean(p.happy))
  ctx.restore()
}

type Coat = (typeof CAT_COATS)[number]

function marks(ctx: Ctx, s: number, c: Coat, x: number, y: number, k: number): void {
  if (c.kind === 'stripet') {
    ctx.strokeStyle = c.mark
    ctx.lineWidth = 1.1 * s
    ctx.beginPath()
    for (const dx of [-4.6, -2, 0.6, 3.2]) {
      ctx.moveTo((x + dx * k) * s, (y - 2.7) * s)
      ctx.lineTo((x + dx * k + 0.5) * s, (y + 0.7) * s)
    }
    ctx.stroke()
  } else if (c.kind === 'flekket') {
    for (const [dx, dy, r, col] of [[-3.8, -0.8, 2.5, c.mark], [1.2, -1.2, 2, '#4A4340'], [4.2, 0.6, 1.6, c.mark]] as const) {
      ctx.fillStyle = col
      ctx.beginPath()
      ctx.ellipse((x + dx) * s, (y + dy) * s, r * s, r * 0.72 * s, 0.3, 0, TAU)
      ctx.fill()
    }
  }
}

function sweater(ctx: Ctx, s: number, color: string, x: number, y: number, w: number, h: number): void {
  ctx.fillStyle = color
  roundRect(ctx, x * s, y * s, w * s, h * s, 3.2 * s)
  ctx.fill()
  ctx.fillStyle = 'rgba(255,253,248,0.85)'
  for (let i = 0; i < 4; i++) ctx.fillRect((x + 1.2 + i * 2.4) * s, (y + h * 0.42) * s, 1.3 * s, 1.3 * s)
}

function head(ctx: Ctx, s: number, c: Coat, collar: string, x: number, y: number, p: CatPose, closed: boolean): void {
  // Ører
  for (const d of [-1, 1]) {
    ctx.fillStyle = c.kind === 'maske' ? c.mark : c.kind === 'flekket' && d > 0 ? c.mark : c.base
    ctx.beginPath()
    ctx.moveTo((x + d * 4.6) * s, (y - 1.6) * s)
    ctx.lineTo((x + d * 4.3) * s, (y - 7) * s)
    ctx.lineTo((x + d * 0.7) * s, (y - 4) * s)
    ctx.fill()
    ctx.fillStyle = '#E8A9A4'
    ctx.beginPath()
    ctx.moveTo((x + d * 3.8) * s, (y - 2.8) * s)
    ctx.lineTo((x + d * 3.7) * s, (y - 5.4) * s)
    ctx.lineTo((x + d * 1.7) * s, (y - 3.8) * s)
    ctx.fill()
  }
  ctx.fillStyle = c.base
  ctx.beginPath()
  ctx.ellipse(x * s, y * s, 5 * s, 4.5 * s, 0, 0, TAU)
  ctx.fill()
  if (c.kind === 'maske') {
    ctx.fillStyle = c.mark
    ctx.beginPath()
    ctx.ellipse((x + 0.4) * s, (y + 0.9) * s, 3.2 * s, 3 * s, 0, 0, TAU)
    ctx.fill()
  } else {
    ctx.fillStyle = c.belly
    ctx.beginPath()
    ctx.ellipse((x + 0.6) * s, (y + 2) * s, 2.7 * s, 2 * s, 0, 0, TAU)
    ctx.fill()
  }
  if (c.kind === 'stripet') {
    ctx.strokeStyle = c.mark
    ctx.lineWidth = 0.8 * s
    ctx.beginPath()
    for (const dx of [-1.3, 0, 1.3]) {
      ctx.moveTo((x + dx) * s, (y - 4) * s)
      ctx.lineTo((x + dx) * s, (y - 2.5) * s)
    }
    ctx.stroke()
  }
  const blink = closed || Math.sin(p.time * 0.7 + 2) > 0.985
  ctx.strokeStyle = '#1C2526'
  ctx.lineWidth = 0.7 * s
  if (blink) {
    ctx.beginPath()
    ctx.arc((x - 1.4) * s, (y - 0.3) * s, 1 * s, Math.PI * 0.1, Math.PI * 0.9)
    ctx.moveTo((x + 3.4) * s, y * s)
    ctx.arc((x + 2.5) * s, (y - 0.3) * s, 1 * s, Math.PI * 0.1, Math.PI * 0.9)
    ctx.stroke()
  } else {
    for (const ex of [-1.4, 2.5]) {
      ctx.fillStyle = c.kind === 'maske' ? '#8FC4DC' : '#D9C24E'
      ctx.beginPath()
      ctx.arc((x + ex) * s, (y - 0.1) * s, 1.15 * s, 0, TAU)
      ctx.fill()
      ctx.fillStyle = '#1C2526'
      ctx.beginPath()
      ctx.ellipse((x + ex) * s, (y - 0.1) * s, 0.45 * s, 0.95 * s, 0, 0, TAU)
      ctx.fill()
    }
  }
  ctx.fillStyle = '#D98B8B'
  ctx.beginPath()
  ctx.arc((x + 0.6) * s, (y + 1.4) * s, 0.65 * s, 0, TAU)
  ctx.fill()
  ctx.strokeStyle = 'rgba(28,37,38,0.35)'
  ctx.lineWidth = 0.35 * s
  ctx.beginPath()
  for (const d of [-1, 1])
    for (const k of [0, 1]) {
      ctx.moveTo((x + 0.6 + d * 2) * s, (y + 1.6 + k * 0.8) * s)
      ctx.lineTo((x + 0.6 + d * 6) * s, (y + 1 + k * 1.6) * s)
    }
  ctx.stroke()
  // Halsbånd og hodeplagg
  const col = COLLAR_BY_ID[collar]?.color
  if (collar === 'katt.halsband' || collar === 'katt.bjelle' || collar === 'katt.sloyfe') {
    ctx.strokeStyle = collar === 'katt.bjelle' ? '#2F6A80' : (col ?? '#C2453B')
    ctx.lineWidth = 1.4 * s
    ctx.beginPath()
    ctx.arc((x - 0.6) * s, (y + 1.6) * s, 3.8 * s, Math.PI * 0.25, Math.PI * 0.85)
    ctx.stroke()
    ctx.fillStyle = collar === 'katt.sloyfe' ? col! : '#E0B04A'
    ctx.beginPath()
    if (collar === 'katt.sloyfe') {
      ctx.moveTo(x * s, (y + 5.4) * s)
      ctx.lineTo((x - 2.8) * s, (y + 3.8) * s)
      ctx.lineTo((x - 2.8) * s, (y + 7) * s)
      ctx.moveTo(x * s, (y + 5.4) * s)
      ctx.lineTo((x + 2.8) * s, (y + 3.8) * s)
      ctx.lineTo((x + 2.8) * s, (y + 7) * s)
    } else ctx.arc(x * s, (y + 5.8) * s, 1.1 * s, 0, TAU)
    ctx.fill()
  } else if (collar === 'katt.nisse') {
    ctx.fillStyle = col!
    ctx.beginPath()
    ctx.moveTo((x - 3.2) * s, (y - 3.4) * s)
    ctx.quadraticCurveTo((x - 1) * s, (y - 10) * s, (x + 4.6) * s, (y - 8.4) * s)
    ctx.lineTo((x + 3.2) * s, (y - 3.4) * s)
    ctx.fill()
    ctx.fillStyle = '#FFFDF8'
    roundRect(ctx, (x - 3.8) * s, (y - 4.4) * s, 7.6 * s, 1.7 * s, 0.8 * s)
    ctx.fill()
    ctx.beginPath()
    ctx.arc((x + 4.8) * s, (y - 8.2) * s, 1.1 * s, 0, TAU)
    ctx.fill()
  }
}
