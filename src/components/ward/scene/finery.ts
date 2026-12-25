import type { Pattern } from '@/data/wardrobe'
import { roundRect, shade } from './iso'

/** Mønstre og pynt til figurene. Alt er enkle former i samme strek som resten. */

type Ctx = CanvasRenderingContext2D

/** Fyller et rektangel (i figurens egne mål) med et mønster. Kalleren har klippet omrisset. */
export function drawPattern(ctx: Ctx, s: number, pattern: Pattern, color: string, x: number, y: number, w: number, h: number): void {
  ctx.fillStyle = color
  if (pattern === 'striper') {
    for (let yy = y + 2; yy < y + h; yy += 3.4) ctx.fillRect(x * s, yy * s, w * s, 1.3 * s)
    return
  }
  if (pattern === 'strikk') {
    // Bærestykke med tagger over brystet, og småprikker under
    ctx.fillRect(x * s, (y + 2.2) * s, w * s, 1 * s)
    ctx.beginPath()
    for (let xx = x - 1; xx < x + w; xx += 3) {
      ctx.moveTo(xx * s, (y + 7.6) * s)
      ctx.lineTo((xx + 1.5) * s, (y + 4) * s)
      ctx.lineTo((xx + 3) * s, (y + 7.6) * s)
    }
    ctx.fill()
    ctx.fillRect(x * s, (y + 8.4) * s, w * s, 0.9 * s)
  }
  const dx = pattern === 'strikk' ? 3 : 4.4
  const from = pattern === 'strikk' ? y + 11.4 : y + 2
  let row = 0
  for (let yy = from; yy < y + h; yy += pattern === 'strikk' ? 3 : 4) {
    for (let xx = x + (row % 2 ? 0.6 : dx / 2 + 0.6); xx < x + w; xx += dx) dot(ctx, s, pattern, color, xx, yy)
    row++
  }
}

function dot(ctx: Ctx, s: number, pattern: Pattern, color: string, x: number, y: number): void {
  ctx.fillStyle = color
  if (pattern === 'blomster') {
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2
      ctx.beginPath()
      ctx.arc((x + Math.cos(a) * 0.85) * s, (y + Math.sin(a) * 0.85) * s, 0.62 * s, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.fillStyle = '#E0B04A'
    ctx.beginPath()
    ctx.arc(x * s, y * s, 0.5 * s, 0, Math.PI * 2)
    ctx.fill()
    return
  }
  if (pattern === 'snofnugg') {
    ctx.strokeStyle = color
    ctx.lineWidth = 0.45 * s
    ctx.beginPath()
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI
      ctx.moveTo((x - Math.cos(a) * 1.4) * s, (y - Math.sin(a) * 1.4) * s)
      ctx.lineTo((x + Math.cos(a) * 1.4) * s, (y + Math.sin(a) * 1.4) * s)
    }
    ctx.stroke()
    return
  }
  ctx.beginPath()
  ctx.arc(x * s, y * s, (pattern === 'strikk' ? 0.45 : 0.85) * s, 0, Math.PI * 2)
  ctx.fill()
}

function bow(ctx: Ctx, s: number, x: number, y: number, color: string, k = 1): void {
  ctx.fillStyle = color
  ctx.beginPath()
  for (const d of [-1, 1]) {
    ctx.moveTo(x * s, y * s)
    ctx.quadraticCurveTo((x + d * 2 * k) * s, (y - 2.8 * k) * s, (x + d * 4 * k) * s, (y - 1.6 * k) * s)
    ctx.quadraticCurveTo((x + d * 4.4 * k) * s, (y + 1.4 * k) * s, (x + d * 3.4 * k) * s, (y + 2 * k) * s)
    ctx.closePath()
  }
  ctx.fill()
  ctx.fillStyle = shade(color, -0.2)
  ctx.beginPath()
  ctx.arc(x * s, y * s, 1.05 * k * s, 0, Math.PI * 2)
  ctx.fill()
}

function flower(ctx: Ctx, s: number, x: number, y: number, petal: string, r = 1.3): void {
  ctx.fillStyle = petal
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2
    ctx.beginPath()
    ctx.arc((x + Math.cos(a) * r) * s, (y + Math.sin(a) * r) * s, r * 0.72 * s, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.fillStyle = '#E9C46A'
  ctx.beginPath()
  ctx.arc(x * s, y * s, r * 0.66 * s, 0, Math.PI * 2)
  ctx.fill()
}

/** Det man har på hodet eller rundt halsen. `hy` er midten av hodet, `bodyTop` toppen av overkroppen. */
export function drawExtra(ctx: Ctx, s: number, id: string, hy: number, bodyTop: number, away: boolean): void {
  const h = hy / s
  const b = bodyTop / s
  switch (id) {
    case 'sloyfe':
      bow(ctx, s, away ? 0 : -4.2, h - 7.2, '#D9607A', 1.05)
      break
    case 'blomst':
      flower(ctx, s, away ? 5.6 : -6.4, h - 4.6, '#F3B6C4', 1.5)
      break
    case 'harband':
      ctx.strokeStyle = '#C2566A'
      ctx.lineWidth = 2 * s
      ctx.beginPath()
      ctx.arc(0, hy, 7.5 * s, Math.PI * 1.14, Math.PI * 1.86)
      ctx.stroke()
      break
    case 'perler':
      ctx.fillStyle = '#FBF7EE'
      for (let i = 0; i < 7; i++) {
        const a = Math.PI * (0.12 + (i / 6) * 0.76)
        ctx.beginPath()
        ctx.arc(Math.cos(a) * 4.4 * s, (b + 0.2 + Math.sin(a) * 2.6) * s, 0.85 * s, 0, Math.PI * 2)
        ctx.fill()
      }
      if (!away)
        for (const x of [-7.4, 7.4]) {
          ctx.beginPath()
          ctx.arc(x * s, (h + 3.4) * s, 1 * s, 0, Math.PI * 2)
          ctx.fill()
        }
      break
    case 'stetoskop':
      ctx.strokeStyle = '#33454B'
      ctx.lineWidth = 1.1 * s
      ctx.beginPath()
      ctx.arc(0, (b + 0.6) * s, 4.6 * s, away ? Math.PI : 0, away ? 0 : Math.PI)
      if (!away) {
        ctx.moveTo(0, (b + 5.2) * s)
        ctx.quadraticCurveTo(0.4 * s, (b + 9) * s, 3 * s, (b + 10) * s)
      }
      ctx.stroke()
      if (!away) {
        ctx.fillStyle = '#C9D2D4'
        ctx.beginPath()
        ctx.arc(3.6 * s, (b + 10.4) * s, 1.5 * s, 0, Math.PI * 2)
        ctx.fill()
      }
      break
    case 'skjerf':
      ctx.fillStyle = '#C2453B'
      roundRect(ctx, -6 * s, (b - 2) * s, 12 * s, 4.4 * s, 2.2 * s)
      ctx.fill()
      roundRect(ctx, 2 * s, (b + 0.6) * s, 3.6 * s, 10 * s, 1.4 * s)
      ctx.fill()
      ctx.fillStyle = '#F4E3C8'
      ctx.fillRect(2 * s, (b + 6.6) * s, 3.6 * s, 1 * s)
      ctx.fillRect(2 * s, (b + 8.4) * s, 3.6 * s, 1 * s)
      break
    case 'lue':
      ctx.fillStyle = '#3F6F8C'
      ctx.beginPath()
      ctx.moveTo(-8.4 * s, (h - 2.4) * s)
      ctx.bezierCurveTo(-8.8 * s, (h - 13.4) * s, 8.8 * s, (h - 13.4) * s, 8.4 * s, (h - 2.4) * s)
      ctx.closePath()
      ctx.fill()
      ctx.fillStyle = '#F4EEE2'
      roundRect(ctx, -8.8 * s, (h - 4.6) * s, 17.6 * s, 3.2 * s, 1.5 * s)
      ctx.fill()
      ctx.beginPath()
      ctx.arc(0, (h - 11.6) * s, 2.4 * s, 0, Math.PI * 2)
      ctx.fill()
      break
    case 'nisselue':
      ctx.fillStyle = '#B4372F'
      ctx.beginPath()
      ctx.moveTo(-8.4 * s, (h - 3) * s)
      ctx.quadraticCurveTo(-6 * s, (h - 15) * s, 3 * s, (h - 14) * s)
      ctx.quadraticCurveTo(10 * s, (h - 13) * s, 12.4 * s, (h - 5.4) * s)
      ctx.quadraticCurveTo(9 * s, (h - 8.6) * s, 7 * s, (h - 8) * s)
      ctx.lineTo(8.4 * s, (h - 3) * s)
      ctx.closePath()
      ctx.fill()
      ctx.fillStyle = '#FFFDF8'
      roundRect(ctx, -8.8 * s, (h - 4.8) * s, 17.6 * s, 3.2 * s, 1.6 * s)
      ctx.fill()
      ctx.beginPath()
      ctx.arc(12.4 * s, (h - 4.4) * s, 2 * s, 0, Math.PI * 2)
      ctx.fill()
      break
    case 'krans': {
      const petals = ['#F3B6C4', '#FFFDF8', '#E9A35B', '#C9B6E4', '#F3B6C4', '#FFFDF8']
      ctx.strokeStyle = '#5F8F5B'
      ctx.lineWidth = 1.6 * s
      ctx.beginPath()
      ctx.arc(0, hy, 7.8 * s, Math.PI * 1.1, Math.PI * 1.9)
      ctx.stroke()
      petals.forEach((c, i) => {
        const a = Math.PI * (1.12 + (i / 5) * 0.76)
        flower(ctx, s, Math.cos(a) * 8, h + Math.sin(a) * 8, c, 1.15)
      })
      break
    }
  }
}
