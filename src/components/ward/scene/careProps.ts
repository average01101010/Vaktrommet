import type { V2 } from '@/furni/types'
import { roundRect, shade, type View } from './iso'
import { P } from '../plan/planKit'

/** Det hendene bruker når man steller: børste, kanne, teppe, og hånda man holder. */

type Ctx = CanvasRenderingContext2D
const TAU = Math.PI * 2

/** Hårbørste med håndtak, tegnet ved fingeren. */
export function drawBrush(ctx: Ctx, x: number, y: number, size: number, angle: number): void {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(angle)
  ctx.fillStyle = 'rgba(28,37,38,0.16)'
  roundRect(ctx, -size * 0.3, size * 0.06, size * 1.5, size * 0.34, size * 0.17)
  ctx.fill()
  ctx.fillStyle = '#8A5A34'
  roundRect(ctx, size * 0.3, -size * 0.1, size * 0.9, size * 0.2, size * 0.1)
  ctx.fill()
  ctx.fillStyle = '#A8703F'
  ctx.beginPath()
  ctx.ellipse(0, 0, size * 0.42, size * 0.27, 0, 0, TAU)
  ctx.fill()
  ctx.fillStyle = '#F6E3CF'
  ctx.beginPath()
  ctx.ellipse(-size * 0.02, -size * 0.02, size * 0.33, size * 0.19, 0, 0, TAU)
  ctx.fill()
  ctx.fillStyle = '#5A3A22'
  for (let i = -3; i <= 3; i++)
    for (let j = -1; j <= 1; j++) {
      if (Math.abs(i) === 3 && j) continue
      ctx.beginPath()
      ctx.arc(i * size * 0.085, j * size * 0.085 - size * 0.02, size * 0.018, 0, TAU)
      ctx.fill()
    }
  ctx.restore()
}

/** Kopp på fat med det som er skjenket, og kanna når man holder inne. */
export function drawTea(ctx: Ctx, cx: number, cy: number, S: number, level: number, pouring: boolean, time: number): void {
  ctx.save()
  ctx.translate(cx, cy)
  ctx.fillStyle = 'rgba(28,37,38,0.18)'
  ctx.beginPath()
  ctx.ellipse(0, S * 0.24, S * 0.56, S * 0.2, 0, 0, TAU)
  ctx.fill()
  // Fatet
  for (const [k, c] of [[0.52, '#E3EBEA'], [0.48, '#FBFAF5'], [0.3, '#E9EFEC']] as const) {
    ctx.fillStyle = c
    ctx.beginPath()
    ctx.ellipse(0, S * (0.2 - (0.52 - k) * 0.06), S * k, S * k * 0.36, 0, 0, TAU)
    ctx.fill()
  }
  // Hanken bak
  ctx.strokeStyle = '#EFEDE4'
  ctx.lineWidth = S * 0.055
  ctx.beginPath()
  ctx.ellipse(S * 0.34, -S * 0.06, S * 0.13, S * 0.13, 0, -1.4, 1.6)
  ctx.stroke()
  // Koppen
  const g = ctx.createLinearGradient(-S * 0.34, 0, S * 0.34, 0)
  g.addColorStop(0, '#FFFFFF')
  g.addColorStop(1, '#DCE3E0')
  ctx.fillStyle = g
  ctx.beginPath()
  ctx.moveTo(-S * 0.34, -S * 0.2)
  ctx.bezierCurveTo(-S * 0.33, S * 0.12, -S * 0.2, S * 0.2, 0, S * 0.2)
  ctx.bezierCurveTo(S * 0.2, S * 0.2, S * 0.33, S * 0.12, S * 0.34, -S * 0.2)
  ctx.closePath()
  ctx.fill()
  // Små blomster på koppen
  for (const [fx, fy] of [[-0.18, 0], [0, 0.07], [0.18, 0]]) {
    ctx.fillStyle = '#7E9FB8'
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU
      ctx.beginPath()
      ctx.arc(S * (fx + Math.cos(a) * 0.026), S * (fy + Math.sin(a) * 0.026), S * 0.018, 0, TAU)
      ctx.fill()
    }
    ctx.fillStyle = '#E9C46A'
    ctx.beginPath()
    ctx.arc(S * fx, S * fy, S * 0.014, 0, TAU)
    ctx.fill()
  }
  ctx.fillStyle = '#F4F2EA'
  ctx.beginPath()
  ctx.ellipse(0, -S * 0.2, S * 0.34, S * 0.11, 0, 0, TAU)
  ctx.fill()
  ctx.save()
  ctx.beginPath()
  ctx.ellipse(0, -S * 0.2, S * 0.31, S * 0.092, 0, 0, TAU)
  ctx.clip()
  ctx.fillStyle = '#D9D3C4'
  ctx.fillRect(-S, -S, S * 2, S * 2)
  if (level > 0.02) {
    const y = -S * 0.2 + S * 0.16 * (1 - level)
    ctx.fillStyle = '#A8622E'
    ctx.beginPath()
    ctx.ellipse(0, y, S * (0.2 + 0.11 * level), S * (0.06 + 0.032 * level), 0, 0, TAU)
    ctx.fill()
    ctx.fillStyle = 'rgba(255,220,170,0.35)'
    ctx.beginPath()
    ctx.ellipse(-S * 0.08, y - S * 0.012, S * 0.08, S * 0.014, -0.1, 0, TAU)
    ctx.fill()
  }
  ctx.restore()
  if (pouring) {
    // Strålen og kanna
    const top = -S * 0.86
    ctx.strokeStyle = '#B9702F'
    ctx.lineWidth = S * 0.035
    ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.moveTo(-S * 0.03, top)
    ctx.quadraticCurveTo(S * 0.02 + Math.sin(time * 22) * S * 0.004, top * 0.5, 0, -S * 0.17)
    ctx.stroke()
    ctx.save()
    ctx.translate(S * 0.36, -S * 1.02)
    ctx.rotate(-0.42 + Math.sin(time * 3) * 0.01)
    ctx.strokeStyle = '#2F6A80'
    ctx.lineWidth = S * 0.06
    ctx.beginPath()
    ctx.ellipse(S * 0.34, 0, S * 0.15, S * 0.17, 0, -1.4, 1.5)
    ctx.stroke()
    ctx.fillStyle = '#3A7C94'
    ctx.beginPath()
    ctx.moveTo(-S * 0.18, S * 0.06)
    ctx.lineTo(-S * 0.44, -S * 0.02)
    ctx.lineTo(-S * 0.42, -S * 0.09)
    ctx.lineTo(-S * 0.14, -S * 0.08)
    ctx.fill()
    ctx.beginPath()
    ctx.ellipse(S * 0.08, 0, S * 0.29, S * 0.24, 0, 0, TAU)
    ctx.fill()
    ctx.fillStyle = '#2F6A80'
    ctx.beginPath()
    ctx.ellipse(S * 0.08, -S * 0.21, S * 0.16, S * 0.05, 0, 0, TAU)
    ctx.fill()
    ctx.fillStyle = '#E9C46A'
    ctx.beginPath()
    ctx.arc(S * 0.08, -S * 0.28, S * 0.04, 0, TAU)
    ctx.fill()
    ctx.fillStyle = 'rgba(255,255,255,0.25)'
    ctx.beginPath()
    ctx.ellipse(-S * 0.02, -S * 0.08, S * 0.09, S * 0.05, -0.4, 0, TAU)
    ctx.fill()
    ctx.restore()
  }
  if (level > 0.25) {
    const base = ctx.globalAlpha
    ctx.strokeStyle = 'rgba(255,255,255,0.75)'
    ctx.lineWidth = S * 0.028
    ctx.lineCap = 'round'
    for (const [i, x] of [-0.12, 0.02, 0.15].entries()) {
      const w = Math.sin(time * 1.6 + i * 2) * S * 0.03
      ctx.globalAlpha = base * Math.min(1, level) * (0.45 + 0.25 * Math.sin(time * 1.3 + i))
      ctx.beginPath()
      ctx.moveTo(S * x, -S * 0.32)
      ctx.quadraticCurveTo(S * x + w * 2, -S * 0.44, S * x + w, -S * 0.58)
      ctx.stroke()
    }
    ctx.globalAlpha = base
  }
  ctx.restore()
}

const FINGERS: { x: number; len: number; w: number; a: number }[] = [
  { x: -0.235, len: 0.33, w: 0.1, a: -0.2 },
  { x: -0.105, len: 0.44, w: 0.108, a: -0.07 },
  { x: 0.03, len: 0.46, w: 0.11, a: 0.03 },
  { x: 0.16, len: 0.41, w: 0.106, a: 0.14 },
]

/** Hvor neglene ligger, i skjermpunkter. Den femte er tommelen. */
export function nailSpots(cx: number, cy: number, S: number): V2[] {
  const spots = FINGERS.map((f): V2 => [cx + S * (f.x + Math.sin(f.a) * (f.len - 0.045)), cy - S * (0.05 + Math.cos(f.a) * (f.len - 0.045))])
  spots.push([cx + S * 0.395, cy - S * 0.07])
  return spots
}

/** En hånd på en brodert pute, sett ovenfra. */
export function drawHand(ctx: Ctx, cx: number, cy: number, S: number, skin: string, sleeve: string, nails: (string | null)[], cream: number): void {
  const line = shade(skin, -0.22)
  ctx.save()
  ctx.translate(cx, cy)
  // Puta
  ctx.fillStyle = 'rgba(28,37,38,0.2)'
  ctx.beginPath()
  ctx.ellipse(0, S * 0.2, S * 0.66, S * 0.44, 0, 0, TAU)
  ctx.fill()
  ctx.fillStyle = '#F2E4D3'
  ctx.beginPath()
  ctx.moveTo(-S * 0.58, -S * 0.36)
  ctx.quadraticCurveTo(0, -S * 0.52, S * 0.58, -S * 0.36)
  ctx.quadraticCurveTo(S * 0.68, S * 0.02, S * 0.6, S * 0.44)
  ctx.quadraticCurveTo(0, S * 0.58, -S * 0.6, S * 0.44)
  ctx.quadraticCurveTo(-S * 0.68, S * 0.02, -S * 0.58, -S * 0.36)
  ctx.fill()
  ctx.strokeStyle = '#C2566A'
  ctx.lineWidth = S * 0.012
  ctx.setLineDash([S * 0.035, S * 0.03])
  ctx.beginPath()
  ctx.moveTo(-S * 0.52, -S * 0.3)
  ctx.quadraticCurveTo(0, -S * 0.45, S * 0.52, -S * 0.3)
  ctx.quadraticCurveTo(S * 0.6, S * 0.02, S * 0.53, S * 0.38)
  ctx.quadraticCurveTo(0, S * 0.5, -S * 0.53, S * 0.38)
  ctx.quadraticCurveTo(-S * 0.6, S * 0.02, -S * 0.52, -S * 0.3)
  ctx.stroke()
  ctx.setLineDash([])
  // Ermet
  ctx.fillStyle = sleeve
  roundRect(ctx, -S * 0.22, S * 0.36, S * 0.44, S * 0.4, S * 0.08)
  ctx.fill()
  ctx.fillStyle = shade(sleeve, 0.2)
  roundRect(ctx, -S * 0.235, S * 0.34, S * 0.47, S * 0.09, S * 0.045)
  ctx.fill()
  // Hånda
  ctx.fillStyle = skin
  ctx.save()
  ctx.translate(S * 0.2, S * 0.18)
  ctx.rotate(0.66)
  roundRect(ctx, -S * 0.06, -S * 0.33, S * 0.125, S * 0.4, S * 0.062)
  ctx.fill()
  ctx.restore()
  for (const f of FINGERS) {
    ctx.save()
    ctx.translate(S * f.x, -S * 0.05)
    ctx.rotate(f.a)
    ctx.fillStyle = skin
    roundRect(ctx, (-S * f.w) / 2, -S * f.len, S * f.w, S * (f.len + 0.14), (S * f.w) / 2)
    ctx.fill()
    ctx.strokeStyle = line
    ctx.globalAlpha = 0.45
    ctx.lineWidth = S * 0.007
    ctx.beginPath()
    for (const k of [0.46, 0.5]) {
      ctx.moveTo(-S * f.w * 0.28, -S * f.len * k)
      ctx.quadraticCurveTo(0, -S * f.len * (k + 0.03), S * f.w * 0.28, -S * f.len * k)
    }
    ctx.stroke()
    ctx.restore()
  }
  ctx.fillStyle = skin
  ctx.beginPath()
  ctx.moveTo(-S * 0.29, -S * 0.06)
  ctx.bezierCurveTo(-S * 0.3, S * 0.16, -S * 0.22, S * 0.28, -S * 0.17, S * 0.38)
  ctx.lineTo(S * 0.17, S * 0.38)
  ctx.bezierCurveTo(S * 0.2, S * 0.28, S * 0.28, S * 0.16, S * 0.215, -S * 0.04)
  ctx.quadraticCurveTo(0, -S * 0.12, -S * 0.29, -S * 0.06)
  ctx.fill()
  // Årer og knoker på en hånd som har brukt livet
  ctx.strokeStyle = shade(skin, -0.12)
  ctx.lineWidth = S * 0.014
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(-S * 0.16, S * 0.02)
  ctx.quadraticCurveTo(-S * 0.12, S * 0.14, -S * 0.06, S * 0.28)
  ctx.moveTo(S * 0.05, S * 0.01)
  ctx.quadraticCurveTo(S * 0.03, S * 0.14, S * 0.02, S * 0.28)
  ctx.stroke()
  // Giftering
  ctx.save()
  ctx.translate(S * FINGERS[1].x, -S * 0.05)
  ctx.rotate(FINGERS[1].a)
  ctx.strokeStyle = '#E0B04A'
  ctx.lineWidth = S * 0.02
  ctx.beginPath()
  ctx.moveTo(-S * 0.052, -S * 0.07)
  ctx.quadraticCurveTo(0, -S * 0.055, S * 0.052, -S * 0.07)
  ctx.stroke()
  ctx.restore()
  // Kremen: små klatter som smører seg ut
  if (cream >= 0) {
    ctx.globalAlpha = Math.max(0, 1 - cream) * 0.95
    ctx.fillStyle = '#FFFDF8'
    for (const [x, y, r] of [[-0.12, 0.06, 0.045], [0.05, 0.02, 0.055], [-0.02, 0.17, 0.05], [0.1, 0.16, 0.035], [-0.1, -0.2, 0.03], [0.04, -0.24, 0.03]]) {
      ctx.beginPath()
      ctx.ellipse(S * x, S * y, S * r * (1 + cream * 1.6), S * r * (1 + cream), 0.4, 0, TAU)
      ctx.fill()
    }
    ctx.globalAlpha = cream * 0.35
    ctx.fillStyle = '#FFFFFF'
    ctx.beginPath()
    ctx.ellipse(-S * 0.1, S * 0.06, S * 0.05, S * 0.14, 0.3, 0, TAU)
    ctx.fill()
    ctx.globalAlpha = 1
  }
  ctx.restore()
  nailSpots(cx, cy, S).forEach(([x, y], i) => {
    const a = i < 4 ? FINGERS[i].a : 0.66
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(a)
    ctx.fillStyle = nails[i] ?? '#F3D3C6'
    roundRect(ctx, -S * 0.032, -S * 0.045, S * 0.064, S * 0.085, S * 0.03)
    ctx.fill()
    ctx.fillStyle = nails[i] ? 'rgba(255,255,255,0.55)' : 'rgba(255,255,255,0.35)'
    roundRect(ctx, -S * 0.02, -S * 0.035, S * 0.013, S * 0.045, S * 0.006)
    ctx.fill()
    ctx.restore()
  })
}

/** Teppet som bres over den som ligger. `k` er hvor langt opp det er kommet (0–1). */
export function drawBlanket(ctx: Ctx, v: View, at: { x: number; y: number; z: number; head: V2 }, k: number): void {
  const [hx, hy] = at.head
  const foot = 1.02
  const end = -foot + 1.62 * k
  const half = 0.42
  const pt = (t: number, side: number, z: number) => P(v, at.x + hx * t - hy * side, at.y + hy * t + hx * side, at.z + z) as V2
  const quad = (t0: number, t1: number, z: number, fill: string) => {
    ctx.beginPath()
    ctx.moveTo(...pt(t0, -half, z))
    ctx.lineTo(...pt(t1, -half, z))
    ctx.lineTo(...pt(t1, half, z))
    ctx.lineTo(...pt(t0, half, z))
    ctx.closePath()
    ctx.fillStyle = fill
    ctx.fill()
  }
  // Sidene som henger ned
  for (const side of [-half, half]) {
    ctx.beginPath()
    ctx.moveTo(...pt(-foot, side, 0.14))
    ctx.lineTo(...pt(end, side, 0.14))
    ctx.lineTo(...pt(end, side, -0.14))
    ctx.lineTo(...pt(-foot, side, -0.14))
    ctx.closePath()
    ctx.fillStyle = '#A9584E'
    ctx.fill()
  }
  ctx.beginPath()
  ctx.moveTo(...pt(-foot, -half, 0.14))
  ctx.lineTo(...pt(-foot, half, 0.14))
  ctx.lineTo(...pt(-foot, half, -0.14))
  ctx.lineTo(...pt(-foot, -half, -0.14))
  ctx.closePath()
  ctx.fillStyle = '#994C44'
  ctx.fill()
  quad(-foot, end, 0.14, '#C9736A')
  // Ruter i teppet
  for (let t = -foot + 0.12; t < end - 0.06; t += 0.24) quad(t, Math.min(end, t + 0.08), 0.143, '#E9B8A0')
  ctx.strokeStyle = 'rgba(255,246,232,0.6)'
  ctx.lineWidth = Math.max(1, v.tw * 0.02)
  for (const side of [-0.21, 0, 0.21]) {
    ctx.beginPath()
    ctx.moveTo(...pt(-foot, side, 0.145))
    ctx.lineTo(...pt(end, side, 0.145))
    ctx.stroke()
  }
  // Brettet øverst
  if (k > 0.05) quad(Math.max(-foot, end - 0.13), end, 0.17, '#FFF6E8')
}

/** Små glimt der hendene er. */
export function drawSparkles(ctx: Ctx, list: { x: number; y: number; at: number }[], now: number): void {
  for (const p of list) {
    const age = (now - p.at) / 700
    if (age < 0 || age > 1) continue
    const r = 7 * Math.sin(age * Math.PI)
    ctx.save()
    ctx.translate(p.x, p.y - age * 16)
    ctx.fillStyle = `rgba(233,176,74,${1 - age * 0.6})`
    ctx.beginPath()
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * TAU
      ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r)
      ctx.lineTo(Math.cos(a + TAU / 8) * r * 0.3, Math.sin(a + TAU / 8) * r * 0.3)
    }
    ctx.closePath()
    ctx.fill()
    ctx.restore()
  }
}

/** Hvor langt man er kommet: fem hjerter som fylles. */
export function drawProgress(ctx: Ctx, cx: number, y: number, k: number): void {
  const s = 9
  for (let i = 0; i < 5; i++) {
    const x = cx + (i - 2) * 27
    const fill = Math.max(0, Math.min(1, k * 5 - i))
    const heart = () => {
      ctx.beginPath()
      ctx.moveTo(x, y + s * 0.85)
      ctx.bezierCurveTo(x - s * 1.6, y - s * 0.2, x - s * 0.7, y - s * 1.3, x, y - s * 0.4)
      ctx.bezierCurveTo(x + s * 0.7, y - s * 1.3, x + s * 1.6, y - s * 0.2, x, y + s * 0.85)
      ctx.closePath()
    }
    heart()
    ctx.fillStyle = 'rgba(255,253,248,0.9)'
    ctx.fill()
    ctx.save()
    heart()
    ctx.clip()
    ctx.fillStyle = '#D9534F'
    ctx.fillRect(x - s * 1.4, y + s - 2 * s * fill, s * 2.8, 2 * s * fill + 1)
    ctx.restore()
    heart()
    ctx.strokeStyle = 'rgba(162,58,54,0.55)'
    ctx.lineWidth = 1.4
    ctx.stroke()
  }
}
