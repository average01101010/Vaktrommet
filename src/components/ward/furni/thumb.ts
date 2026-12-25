import { P, poly, quad, Scene, type Ctx } from '../plan/planKit'
import { drawFigure } from '../scene/character'
import { lighting } from '../scene/draw'
import type { View } from '../scene/iso'
import { STORY_STYLES } from '../scene/storyStyles'
import { footprintOf, liePoint, sitPoint } from '@/furni/geometry'
import { emitFurni, LIFT } from './render'
import { TILE, type FurniDef, type Rot } from '@/furni/types'

/**
 * Miniatyrer og kontaktark. Begge tegnes av spillet selv, med samme kode som
 * rommet, så bildet i butikken alltid er det møbelet man får, og nye møbler
 * kan kontrolleres i alle retninger uten at noen lager grafikk for hånd.
 */
const RESIDENT_STYLE = STORY_STYLES.astrid

interface CellOptions {
  night?: boolean
  figure?: boolean
  /** Fast målestokk (piksler per enhet). Uten den fylles ruta. */
  scale?: number
}

/** Tegner ett møbel midt i en rute på (x, y) med sidelengde `size`. */
export function drawFurniCell(ctx: Ctx, def: FurniDef, rot: Rot, x: number, y: number, size: number, opts: CellOptions = {}): void {
  const [fw, fd] = footprintOf(def, rot).map((n) => n * TILE)
  const tall = Math.max(def.height, opts.figure && (def.sit || def.lie) ? 1.25 : 0.3)
  const span = (fw + fd) / 2
  const rise = (fw + fd) / 4 + tall * 0.56
  const tw = opts.scale ?? Math.min((size * 0.88) / span, (size * 0.88) / rise)
  const v: View = {
    tw,
    th: tw / 2,
    zh: tw * 0.56,
    s: tw / 50,
    ox: x + size / 2 - ((fw - fd) * tw) / 4,
    oy: y + (size - rise * tw) / 2 + tall * 0.56 * tw,
    width: 100000,
    height: 100000,
  }
  const sc = new Scene(ctx, v, 0, lighting(opts.night ? 23 * 60 : 12 * 60))
  ctx.save()
  ctx.beginPath()
  ctx.rect(x, y, size, size)
  ctx.clip()
  // Gulvet under, så fotavtrykket synes
  poly(ctx, quad(v, 0, 0, fw, fd, 0), 'rgba(201,157,107,0.28)', 'rgba(140,105,60,0.35)', 1)
  emitFurni(sc, def, 0, 0, rot)
  if (opts.figure) {
    const seat = sitPoint(def, 0, 0, rot)
    const bed = liePoint(def, 0, 0, rot)
    if (seat) {
      sc.add(seat[0] + seat[1] + seat[2] * LIFT + 0.06, () => {
        const [sx, sy] = P(v, seat[0], seat[1], seat[2])
        drawFigure(ctx, v, RESIDENT_STYLE, { sx, sy, flip: 1, away: false, sitting: true, walking: false, phase: 0, time: 0, alpha: 1, tired: false, hurry: 0, carry: null, aid: null, anim: null })
      })
    } else if (bed) {
      const hx = bed.at[0] + bed.head[0] * 0.78
      const hy = bed.at[1] + bed.head[1] * 0.78
      sc.add(hx + hy + 0.3 + bed.at[2] * LIFT, () => {
        const [sx, sy] = P(v, hx, hy, bed.at[2] + 0.06)
        ctx.beginPath()
        ctx.arc(sx, sy - tw * 0.035, tw * 0.125, 0, Math.PI * 2)
        ctx.fillStyle = RESIDENT_STYLE.hair
        ctx.fill()
        ctx.beginPath()
        ctx.arc(sx + tw * 0.015, sy + tw * 0.02, tw * 0.105, 0, Math.PI * 2)
        ctx.fillStyle = RESIDENT_STYLE.skin
        ctx.fill()
      })
    }
  }
  sc.flush()
  if (opts.night) {
    // Mørke over det som er tegnet, og varmt skjær fra lampa om møbelet har en
    ctx.globalCompositeOperation = 'source-atop'
    ctx.fillStyle = 'rgba(14,22,48,0.5)'
    ctx.fillRect(x, y, size, size)
    for (const lamp of sc.lamps) {
      const [lx, ly] = P(v, lamp.x, lamp.y, lamp.z)
      const g = ctx.createRadialGradient(lx, ly, 0, lx, ly, tw * lamp.r * 0.7)
      g.addColorStop(0, `rgba(255,214,150,${0.75 * lamp.power})`)
      g.addColorStop(1, 'rgba(255,214,150,0)')
      ctx.fillStyle = g
      ctx.fillRect(x, y, size, size)
    }
    ctx.globalCompositeOperation = 'source-over'
  }
  ctx.restore()
}

const thumbs = new Map<string, string>()

/** Miniatyr av et møbel, som bilde-URL. Lages første gang den trengs. */
export function thumbURL(def: FurniDef, px = 132): string {
  const cached = thumbs.get(def.id)
  if (cached) return cached
  const canvas = document.createElement('canvas')
  canvas.width = px
  canvas.height = px
  const ctx = canvas.getContext('2d')
  if (!ctx) return ''
  drawFurniCell(ctx, def, 0, 0, 0, px)
  const url = canvas.toDataURL('image/png')
  thumbs.set(def.id, url)
  return url
}

export const SHEET_CELL = 170
const LABEL_W = 150
const HEAD_H = 30
const COLUMNS = ['Forfra', 'Snudd 90°', 'Bakfra', 'Snudd 270°', 'Med figur', 'Natt']

/** Kontaktarket: hvert møbel i fire retninger, med figur, og om natta. Returnerer arkets størrelse. */
export function renderContactSheet(canvas: HTMLCanvasElement, defs: FurniDef[], dpr = 2): { width: number; height: number } {
  const width = LABEL_W + COLUMNS.length * SHEET_CELL
  const height = HEAD_H + defs.length * SHEET_CELL
  canvas.width = width * dpr
  canvas.height = height * dpr
  const ctx = canvas.getContext('2d')
  if (!ctx) return { width, height }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.fillStyle = '#FBF7EE'
  ctx.fillRect(0, 0, width, height)
  ctx.textBaseline = 'middle'
  ctx.fillStyle = '#5A6462'
  ctx.font = '700 11px Inter, system-ui, sans-serif'
  COLUMNS.forEach((name, i) => {
    ctx.textAlign = 'center'
    ctx.fillText(name, LABEL_W + i * SHEET_CELL + SHEET_CELL / 2, HEAD_H / 2)
  })
  const scale = SHEET_CELL / 2.25
  defs.forEach((def, row) => {
    const y = HEAD_H + row * SHEET_CELL
    ctx.fillStyle = row % 2 ? '#F6F0E2' : '#FBF7EE'
    ctx.fillRect(0, y, width, SHEET_CELL)
    ctx.textAlign = 'left'
    ctx.fillStyle = '#1C2526'
    ctx.font = '800 13px Inter, system-ui, sans-serif'
    ctx.fillText(def.name, 10, y + SHEET_CELL / 2 - 16, LABEL_W - 16)
    ctx.fillStyle = '#5A6462'
    ctx.font = '500 11px ui-monospace, monospace'
    ctx.fillText(def.id, 10, y + SHEET_CELL / 2 + 2)
    ctx.fillText(`${def.size[0]}×${def.size[1]} ruter · ${def.parts.length} deler`, 10, y + SHEET_CELL / 2 + 18)
    for (let i = 0; i < COLUMNS.length; i++) {
      const cx = LABEL_W + i * SHEET_CELL
      if (i === 5) {
        ctx.fillStyle = '#2A3350'
        ctx.fillRect(cx, y, SHEET_CELL, SHEET_CELL)
      }
      drawFurniCell(ctx, def, (i < 4 ? i : 0) as Rot, cx, y, SHEET_CELL, { scale, figure: i === 4, night: i === 5 })
    }
  })
  return { width, height }
}
