import type { SurfaceDef } from '@/furni/surfaces'
import { checker, planks, type Ctx, type Deco } from '../plan/planKit'

/** Tegner maling, tapet og gulv på en flate. Mål i hundredeler, origo øverst til venstre. */

function flower(c: Ctx, x: number, y: number, r: number, petal: string, eye: string): void {
  c.fillStyle = petal
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 - Math.PI / 2
    c.beginPath()
    c.arc(x + Math.cos(a) * r, y + Math.sin(a) * r, r * 0.72, 0, Math.PI * 2)
    c.fill()
  }
  c.fillStyle = eye
  c.beginPath()
  c.arc(x, y, r * 0.55, 0, Math.PI * 2)
  c.fill()
}

export function surfaceDeco(def: SurfaceDef<string>): Deco {
  const ink = def.ink ?? 'rgba(0,0,0,0.1)'
  const ink2 = def.ink2 ?? ink
  return (c, w, h) => {
    c.fillStyle = def.base
    c.fillRect(0, 0, w, h)
    switch (def.pattern) {
      case 'striper':
        c.fillStyle = ink
        for (let x = 8; x < w; x += 26) c.fillRect(x, 0, 11, h)
        break
      case 'blomster':
        for (let row = 0, y = 14; y < h; y += 26, row++)
          for (let x = row % 2 ? 26 : 10; x < w; x += 32) {
            c.strokeStyle = ink2
            c.lineWidth = 2
            c.beginPath()
            c.moveTo(x, y + 3)
            c.quadraticCurveTo(x + 5, y + 9, x + 1, y + 15)
            c.stroke()
            flower(c, x, y, 3.4, ink, '#F4E3B0')
          }
        break
      case 'panel':
        c.strokeStyle = ink
        c.lineWidth = 2.5
        c.beginPath()
        for (let x = 18; x < w; x += 18) {
          c.moveTo(x, 0)
          c.lineTo(x, h)
        }
        c.stroke()
        c.fillStyle = '#FBFAF6'
        c.fillRect(0, h - 100, w, 7)
        c.fillStyle = ink
        c.fillRect(0, h - 93, w, 2.5)
        break
      case 'ranker':
        c.strokeStyle = ink2
        c.lineWidth = 2.2
        for (let x = 20; x < w + 20; x += 44) {
          c.beginPath()
          c.moveTo(x, -6)
          for (let y = -6; y < h; y += 44) c.bezierCurveTo(x + 18, y + 12, x + 18, y + 14, x, y + 22), c.bezierCurveTo(x - 18, y + 32, x - 18, y + 34, x, y + 44)
          c.stroke()
          c.fillStyle = ink2
          for (let y = 4; y < h; y += 22) {
            const side = Math.round(y / 22) % 2 ? 1 : -1
            c.beginPath()
            c.ellipse(x + side * 16, y + 8, 6, 3, side * 0.7, 0, Math.PI * 2)
            c.fill()
          }
          for (let y = 18; y < h; y += 44) flower(c, x, y, 4.2, ink, '#F7F0E3')
        }
        break
      case 'bord':
        planks(ink)(c, w, h)
        break
      case 'rutete':
        checker(35, ink)(c, w, h)
        break
      case 'fiskebein': {
        c.strokeStyle = ink
        c.lineWidth = 2.5
        const s = 30
        c.beginPath()
        for (let col = 0, x = 0; x < w; x += s, col++) {
          c.moveTo(x, 0)
          c.lineTo(x, h)
          for (let y = -s; y < h + s; y += 14) {
            c.moveTo(x, col % 2 ? y : y + s)
            c.lineTo(x + s, col % 2 ? y + s : y)
          }
        }
        c.stroke()
        break
      }
    }
  }
}
