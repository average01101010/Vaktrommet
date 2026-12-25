import { blend } from '../plan/planKit'
import { P, poly, type BoxColors, type Pt, type View } from '../scene/iso'
import type { V2 } from '@/furni/types'

/**
 * Byggeklossene utover den rette boksen: sylinder, skrå boks, mangekant og
 * uttrukket omriss. Alle tegner bare flatene som vender mot betrakteren
 * (opp, mot +y og mot +x), i samme lyssetting som boksene.
 */
type Ctx = CanvasRenderingContext2D

const clamp01 = (n: number) => Math.max(0, Math.min(1, n))

/** Sylinder eller kjegle. `r2` er radien øverst, `lean` forskyver toppen sidelengs. */
export function cylinder(ctx: Ctx, v: View, cx: number, cy: number, z: number, r: number, h: number, c: BoxColors, r2 = r, lean: V2 = [0, 0]): void {
  const [bx, by] = P(v, cx, cy, z)
  const [tx, ty] = P(v, cx + lean[0], cy + lean[1], z + h)
  const k = v.tw * 0.7071
  const rb = r * k
  const rt = r2 * k
  const x0 = Math.min(bx - rb, tx - rt)
  const x1 = Math.max(bx + rb, tx + rt)
  const g = ctx.createLinearGradient(x0, 0, x1 + 0.01, 0)
  g.addColorStop(0, c.left)
  g.addColorStop(0.45, c.left)
  g.addColorStop(1, c.right)
  ctx.fillStyle = g
  ctx.beginPath()
  ctx.ellipse(bx, by, rb, rb / 2, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.beginPath()
  ctx.moveTo(bx - rb, by)
  ctx.lineTo(tx - rt, ty)
  ctx.lineTo(tx + rt, ty)
  ctx.lineTo(bx + rb, by)
  ctx.closePath()
  ctx.fill()
  if (rt > 0.01) {
    ctx.fillStyle = c.top
    ctx.beginPath()
    ctx.ellipse(tx, ty, rt, rt / 2, 0, 0, Math.PI * 2)
    ctx.fill()
  }
}

/** Boks der toppflaten har annen størrelse eller plass enn bunnen. */
export function frustum(
  ctx: Ctx, v: View,
  x: number, y: number, z: number, w: number, d: number,
  x2: number, y2: number, w2: number, d2: number, h: number,
  c: BoxColors,
): void {
  const zt = z + h
  // Baksidene tegnes først når toppen henger ut over dem
  if (y2 < y) poly(ctx, [P(v, x, y, z), P(v, x + w, y, z), P(v, x2 + w2, y2, zt), P(v, x2, y2, zt)], c.right)
  if (x2 < x) poly(ctx, [P(v, x, y, z), P(v, x, y + d, z), P(v, x2, y2 + d2, zt), P(v, x2, y2, zt)], c.left)
  poly(ctx, [P(v, x, y + d, z), P(v, x + w, y + d, z), P(v, x2 + w2, y2 + d2, zt), P(v, x2, y2 + d2, zt)], c.left)
  poly(ctx, [P(v, x + w, y, z), P(v, x + w, y + d, z), P(v, x2 + w2, y2 + d2, zt), P(v, x2 + w2, y2, zt)], c.right)
  poly(ctx, [P(v, x2, y2, zt), P(v, x2 + w2, y2, zt), P(v, x2 + w2, y2 + d2, zt), P(v, x2, y2 + d2, zt)], c.top)
}

const signedArea = (pts: V2[]): number => pts.reduce((sum, [x, y], i) => sum + x * pts[(i + 1) % pts.length][1] - pts[(i + 1) % pts.length][0] * y, 0) / 2

/** Et omriss på gulvet trukket rett opp. */
export function prism(ctx: Ctx, v: View, pts: V2[], z: number, h: number, c: BoxColors): void {
  const ccw = signedArea(pts) > 0
  const sides: { depth: number; quad: Pt[]; color: string }[] = []
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i]
    const b = pts[(i + 1) % pts.length]
    const dx = b[0] - a[0]
    const dy = b[1] - a[1]
    const len = Math.hypot(dx, dy) || 1
    // Normalen ut av omrisset
    const nx = ((ccw ? dy : -dy) / len)
    const ny = ((ccw ? -dx : dx) / len)
    if (nx + ny <= 0.001) continue
    const px = Math.max(0, nx)
    const py = Math.max(0, ny)
    sides.push({
      depth: a[0] + a[1] + b[0] + b[1],
      quad: [P(v, a[0], a[1], z), P(v, b[0], b[1], z), P(v, b[0], b[1], z + h), P(v, a[0], a[1], z + h)],
      color: blend3(c.left, c.right, px / (px + py || 1)),
    })
  }
  sides.sort((s, t) => s.depth - t.depth)
  for (const s of sides) poly(ctx, s.quad, s.color)
  poly(ctx, pts.map(([x, y]) => P(v, x, y, z + h)), c.top)
}

/** Blander to farger som kan være hex eller rgb(). */
function blend3(a: string, b: string, t: number): string {
  if (a.startsWith('#') && b.startsWith('#')) return blend(a, b, clamp01(t))
  return t < 0.5 ? a : b
}

/**
 * Et omriss i et loddrett plan trukket ut langs en akse.
 * `axis: 'y'`: omrisset er [x, z] og trekkes fra y0 til y1.
 * `axis: 'x'`: omrisset er [y, z] og trekkes fra x0 til x1.
 */
export function extrude(ctx: Ctx, v: View, axis: 'x' | 'y', profile: V2[], a0: number, a1: number, c: BoxColors): void {
  const lo = Math.min(a0, a1)
  const hi = Math.max(a0, a1)
  const at = (u: number, z: number, a: number): Pt => (axis === 'y' ? P(v, u, a, z) : P(v, a, u, z))
  const ccw = signedArea(profile) > 0
  // Siden som ellers er vegg: mot +x når vi trekker langs y, mot +y når vi trekker langs x
  const wall = axis === 'y' ? c.right : c.left
  const strips: { depth: number; quad: Pt[]; color: string }[] = []
  for (let i = 0; i < profile.length; i++) {
    const p = profile[i]
    const q = profile[(i + 1) % profile.length]
    const du = q[0] - p[0]
    const dz = q[1] - p[1]
    const len = Math.hypot(du, dz) || 1
    const nu = (ccw ? dz : -dz) / len
    const nz = (ccw ? -du : du) / len
    if (nz <= 0.02 && nu <= 0.02) continue
    strips.push({
      depth: p[0] + q[0] + (p[1] + q[1]) * 0.3,
      quad: [at(p[0], p[1], lo), at(q[0], q[1], lo), at(q[0], q[1], hi), at(p[0], p[1], hi)],
      color: blend3(wall, c.top, clamp01(nz)),
    })
  }
  strips.sort((s, t) => s.depth - t.depth)
  for (const s of strips) poly(ctx, s.quad, s.color)
  // Endeflaten mot betrakteren
  poly(ctx, profile.map(([u, z]) => at(u, z, hi)), axis === 'y' ? c.left : c.right)
}

/** Bladverk: tre overlappende klynger med et lyst skjær. */
export function foliage(ctx: Ctx, v: View, x: number, y: number, z: number, r: number, color: string, time: number): void {
  const [px, py] = P(v, x, y, z)
  const R = r * v.tw
  const s = Math.sin(time * 1.1 + x * 3) * R * 0.05
  ctx.fillStyle = color
  // Hver klynge fylles for seg, ellers blir det hakk der sirklene møtes.
  for (const [dx, dy, k] of [[s, 0, 1], [-R * 0.7 + s * 0.6, R * 0.5, 0.72], [R * 0.75 + s * 0.6, R * 0.45, 0.7]]) {
    ctx.beginPath()
    ctx.arc(px + dx, py + dy, R * k, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.fillStyle = 'rgba(255,255,255,0.15)'
  ctx.beginPath()
  ctx.arc(px - R * 0.25 + s, py - R * 0.25, R * 0.45, 0, Math.PI * 2)
  ctx.fill()
}
