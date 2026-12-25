import type { FurniDef, Part } from '@/furni/types'
import { emitFurni } from '../furni/render'
import type { View } from '../scene/iso'
import type { FloorPlan } from './floorPlan'
import { ARCH, BATHING, BENCH, BIRDBATH, BIRDHOUSE, BRIDGE, car, CHESS, COOP, FIREPIT, GAZEBO, GNOME, GREENHOUSE, HIVES, LANTERN, PARASOL, PLANTERS, STONE_CAT, SUNDIAL, SWING, URNS, WHEELBARROW } from './gardenPieces'
import { GARDEN_D, GARDEN_EDGE, GARDEN_FULL, PARKING, pathY, type Garden, type GardenItem, type GardenKind, type Season } from './gardenPlan'
import { blend, box, darken, faces, lighten, onFloor, P, poly, quad, type Ctx, type Scene } from './planKit'

/**
 * Hagen rundt huset, i samme strek som rommene. Plenen, stien og vannet tegnes
 * rett på bakken; alt som står, går inn i den samme dybdesorterte scenen som
 * møblene, så folk kan gå bak benker og busker.
 */

interface SeasonLook {
  grass: string
  soil: string
  path: string
  pathEdge: string
  water: string
  /** Løvet på trær og busker. */
  leaf: [string, string, string]
  /** Fargene i bedene. */
  flowers: [string, string][]
  /** Løvtrærne står nakne. */
  bare: boolean
}

const LOOK: Record<Season, SeasonLook> = {
  vinter: {
    grass: '#E3ECF0', soil: '#8C745C', path: '#D6CDBD', pathEdge: '#F7FAFB', water: '#C3DCE6', leaf: ['#4F7D68', '#5F8F78', '#416B59'], bare: true,
    flowers: [['#C4648A', '#E3A0B9'], ['#B4303A', '#D9534F'], ['#FFFDF8', '#E8C9D2']],
  },
  var: {
    grass: '#A9C97F', soil: '#8A6A4C', path: '#E0D2B4', pathEdge: '#C4B288', water: '#8FC1D1', leaf: ['#8FBF6A', '#A8CF7E', '#6FA75C'], bare: false,
    flowers: [['#E9647A', '#F6C945'], ['#A98BD0', '#FBF8F1'], ['#F2A9B8', '#FBF8F1'], ['#F6C945', '#FBF8F1']],
  },
  sommer: {
    grass: '#92BD6E', soil: '#85644A', path: '#E0D2B4', pathEdge: '#BCAB80', water: '#7DB6CB', leaf: ['#5E9C5A', '#7BB36B', '#4A854E'], bare: false,
    flowers: [['#E25A4B', '#F2C879'], ['#6E8FC9', '#FBF8F1'], ['#D96FA0', '#B889C0'], ['#F2A93B', '#FBF8F1'], ['#C2453B', '#F2A9B8']],
  },
  host: {
    grass: '#B2B968', soil: '#7E5F45', path: '#DDCDAE', pathEdge: '#B5A074', water: '#86AEBB', leaf: ['#D9913B', '#E5B04C', '#B9652F'], bare: false,
    flowers: [['#D97736', '#E9B44C'], ['#9C5A8C', '#D98CB0'], ['#B4303A', '#E9B44C']],
  },
}

/** Farger som får snø på seg: tak, duker og blader. */
const SNOWED: Record<string, string> = { '#7FA99B': '#EEF4F6', '#4F6F63': '#EEF4F6', '#CFE6E4': '#E6F0F3', '#D9826B': '#E9D9D4', '#F6E3D2': '#F4F6F6', '#9CC7D3': '#EEF4F6' }

const frac = (n: number) => n - Math.floor(n)
/** Stabil tilfeldighet: hagen ser lik ut hver gang den tegnes. */
const rnd = (i: number, salt = 0) => frac(Math.sin(i * 127.1 + salt * 311.7 + 7.3) * 43758.5453)

const seasoned = new Map<string, FurniDef>()
function inSeason(id: string, def: FurniDef, season: Season): FurniDef {
  if (season === 'sommer') return def
  const key = `${id}|${season}`
  let out = seasoned.get(key)
  if (!out) {
    const L = LOOK[season]
    const parts = def.parts.map((p, i): Part => {
      if (p.t === 'leaf') {
        if (p.r < 0.1) return { ...p, color: L.flowers[i % L.flowers.length][i % 2] }
        return { ...p, color: season === 'vinter' ? blend(L.leaf[i % 3], '#F2F7F9', i % 2 ? 0.55 : 0.25) : blend(p.color, L.leaf[i % 3], 0.55) }
      }
      const snow = season === 'vinter' ? SNOWED[p.color] : undefined
      return snow ? { ...p, color: snow } : p
    })
    seasoned.set(key, (out = { ...def, parts }))
  }
  return out
}

/** Verdenspunktet for noe i hagen. */
const at = (plan: FloorPlan, it: { x: number; y: number }): [number, number] => [it.x, plan.h + it.y]

// ---------------------------------------------------------------------------
// Bakken
// ---------------------------------------------------------------------------

export interface Grounds {
  x0: number
  y0: number
  x1: number
  y1: number
  /** Vannet ved badeplassen stikker ut fra tomta mot vest. */
  water: boolean
}

export function groundsOf(plan: FloorPlan, garden: Garden): Grounds {
  return { x0: -GARDEN_EDGE, y0: -GARDEN_EDGE, x1: plan.w + GARDEN_EDGE, y1: plan.h + GARDEN_D, water: garden.items.some((i) => i.kind === 'bad') }
}

const SHADOW: Partial<Record<GardenKind, number>> = {
  benk: 0.7, lykt: 0.14, busk: 0.42, fuglehus: 0.16, drivhus: 1.5, honer: 1.1, epletre: 0.95, lysthus: 1.45, bjork: 0.75, parasoll: 0.9, flagg: 0.12, fuglebad: 0.32,
  nisse: 0.14, trillebar: 0.55, huske: 0.95, solur: 0.26, krukke: 0.45, grill: 0.5, statue: 0.24, bikuber: 0.65, solsikker: 0.5, sjakk: 0.6,
}

const SKEW = 0.18

export function drawGround(ctx: Ctx, v: View, plan: FloorPlan, garden: Garden): void {
  const L = LOOK[garden.season]
  const g = groundsOf(plan, garden)
  const W = g.x1 - g.x0
  const D = g.y1 - g.y0
  const winter = garden.season === 'vinter'

  if (g.water) {
    // Bukta ved badeplassen, med strandkant
    const wx = g.x0 - 2.9
    const wy = plan.h + 1.9
    const wd = g.y1 - wy
    box(ctx, v, wx, wy, -0.42, 2.9, wd, 0.3, { top: L.water, left: darken(L.water, 0.18), right: darken(L.water, 0.24) })
    onFloor(ctx, v, -0.12, () => {
      ctx.strokeStyle = 'rgba(255,255,255,0.55)'
      ctx.lineWidth = 3
      for (let i = 0; i < 12; i++) {
        const x = (wx + 0.2 + rnd(i, 1) * 2) * 100
        const y = (wy + 0.3 + rnd(i, 2) * (wd - 0.6)) * 100
        ctx.beginPath()
        ctx.moveTo(x, y)
        ctx.quadraticCurveTo(x + 14, y - 8, x + 28, y)
        ctx.stroke()
      }
    })
  }

  // Torvkanten som bærer hele tomta
  poly(ctx, [P(v, g.x0, g.y1, -0.4), P(v, g.x1, g.y1, -0.4), P(v, g.x1, g.y1, 0), P(v, g.x0, g.y1, 0)], L.soil)
  poly(ctx, [P(v, g.x1, g.y0, -0.4), P(v, g.x1, g.y1, -0.4), P(v, g.x1, g.y1, 0), P(v, g.x1, g.y0, 0)], darken(L.soil, 0.16))
  poly(ctx, [P(v, g.x0, g.y1, -0.1), P(v, g.x1, g.y1, -0.1), P(v, g.x1, g.y1, 0), P(v, g.x0, g.y1, 0)], darken(L.grass, 0.14))
  poly(ctx, [P(v, g.x1, g.y0, -0.1), P(v, g.x1, g.y1, -0.1), P(v, g.x1, g.y1, 0), P(v, g.x1, g.y0, 0)], darken(L.grass, 0.24))
  poly(ctx, quad(v, g.x0, g.y0, W, D, 0), L.grass)

  onFloor(ctx, v, 0, () => {
    ctx.save()
    ctx.beginPath()
    ctx.rect(g.x0 * 100, g.y0 * 100, W * 100, D * 100)
    ctx.clip()
    // Myke flekker, og klippestriper når noen steller plenen
    for (let i = 0; i < 26; i++) {
      ctx.fillStyle = i % 2 ? (winter ? 'rgba(255,255,255,0.5)' : 'rgba(255,255,220,0.09)') : winter ? 'rgba(120,150,180,0.09)' : 'rgba(40,80,30,0.06)'
      ctx.beginPath()
      ctx.ellipse((g.x0 + rnd(i, 3) * W) * 100, (plan.h + rnd(i, 4) * GARDEN_D) * 100, 90 + rnd(i, 5) * 150, 60 + rnd(i, 6) * 70, 0, 0, Math.PI * 2)
      ctx.fill()
    }
    if (garden.level >= 5 && !winter) {
      ctx.fillStyle = 'rgba(255,255,230,0.09)'
      for (let y = plan.h + 3; y < g.y1; y += 0.9) ctx.fillRect(g.x0 * 100, y * 100, W * 100, 45)
    }

    // Parkeringsplassen
    const p = { x: PARKING.x * 100, y: (plan.h + PARKING.y) * 100, w: PARKING.w * 100, h: (GARDEN_D - PARKING.y) * 100 }
    ctx.fillStyle = winter ? '#B9BFC2' : '#9A9C98'
    ctx.fillRect(p.x, p.y, p.w, p.h)
    ctx.strokeStyle = winter ? '#D5DBDD' : '#BDBBB2'
    ctx.lineWidth = 9
    ctx.strokeRect(p.x + 4, p.y + 4, p.w - 8, p.h + 20)
    ctx.fillStyle = 'rgba(255,255,255,0.75)'
    for (const y of [0, 1, 2]) for (const x of [0, 1]) ctx.fillRect(p.x + 22 + x * 222, p.y + 18 + y * 118, 196, 6)

    // Grusstien langs huset, fra inngangen og rundt hjørnet
    const walk = (half: number) => {
      ctx.beginPath()
      ctx.moveTo((-0.62 - half) * 100, (plan.corridor.y + 0.5) * 100)
      ctx.lineTo((-0.62 + half) * 100, (plan.corridor.y + 0.5) * 100)
      ctx.lineTo((-0.62 + half) * 100, (plan.h + pathY(0) - half - 0.5) * 100)
      const x1 = g.x1 - 1.1
      for (let x = 0.2; x <= x1; x += 0.35) ctx.lineTo(x * 100, (plan.h + pathY(x) - half) * 100)
      ctx.arc(x1 * 100, (plan.h + pathY(x1)) * 100, half * 100, -Math.PI / 2, Math.PI / 2)
      for (let x = x1; x >= 0.2; x -= 0.35) ctx.lineTo(x * 100, (plan.h + pathY(x) + half) * 100)
      ctx.quadraticCurveTo((-0.62 - half) * 100, (plan.h + pathY(0) + half) * 100, (-0.62 - half) * 100, (plan.h + pathY(0) - 0.7) * 100)
      ctx.closePath()
    }
    walk(0.56)
    ctx.fillStyle = L.pathEdge
    ctx.fill()
    walk(0.45)
    ctx.fillStyle = L.path
    ctx.fill()
    // Avkjøring til parkeringen
    ctx.fillStyle = L.path
    ctx.fillRect(p.x + 178, (plan.h + 2.6) * 100, 88, (PARKING.y - 2.6) * 100)
    ctx.save()
    walk(0.42)
    ctx.clip()
    for (let i = 0; i < 520; i++) {
      const x = -0.9 + rnd(i, 8) * (g.x1 - 0.2)
      const y = plan.h + pathY(x) + (rnd(i, 9) - 0.5) * 0.84
      ctx.fillStyle = i % 3 ? 'rgba(120,95,55,0.22)' : 'rgba(255,255,255,0.5)'
      ctx.fillRect(x * 100, y * 100, 4, 4)
    }
    ctx.restore()

    for (const it of garden.items) {
      const x = it.x * 100
      const y = (plan.h + it.y) * 100
      if (it.kind === 'dam') {
        pondShape(ctx, x, y, 1.16)
        ctx.fillStyle = winter ? '#C9D3D6' : darken(L.grass, 0.2)
        ctx.fill()
        pondShape(ctx, x, y, 1)
        ctx.fillStyle = L.water
        ctx.fill()
        ctx.save()
        ctx.clip()
        ctx.translate(-10, -14)
        pondShape(ctx, x, y, 0.86)
        ctx.fillStyle = winter ? 'rgba(255,255,255,0.5)' : 'rgba(255,255,255,0.16)'
        ctx.fill()
        ctx.restore()
        if (winter) {
          ctx.strokeStyle = 'rgba(255,255,255,0.9)'
          ctx.lineWidth = 2
          for (const [a, b, c, d] of [[-60, 70, 20, 110], [-20, 95, 0, 130], [30, -90, 70, -40], [-70, -70, -30, -100]]) {
            ctx.beginPath()
            ctx.moveTo(x + a, y + b)
            ctx.lineTo(x + c, y + d)
            ctx.stroke()
          }
        }
      }
      if (it.kind === 'honer') {
        ctx.fillStyle = winter ? '#DCD5C6' : '#C9B083'
        ctx.fillRect(x - 92, y + 12, 216, 92)
      }
      const r = SHADOW[it.kind]
      if (r) {
        ctx.fillStyle = winter ? 'rgba(70,100,140,0.16)' : 'rgba(30,55,20,0.17)'
        ctx.beginPath()
        ctx.ellipse(x + r * 100 * SKEW, y + r * 100 * SKEW * 0.4, r * 100, r * 78, 0, 0, Math.PI * 2)
        ctx.fill()
      }
    }
    ctx.restore()
  })

  // Tuster og løvetann. Jo mer hagen stelles, desto færre.
  const wild = Math.round(230 - Math.min(130, garden.level * 9))
  ctx.lineWidth = Math.max(0.8, 1.1 * v.s)
  for (let i = 0; i < wild; i++) {
    const x = g.x0 + 0.3 + rnd(i, 11) * (W - 0.6)
    const y = plan.h + 0.3 + rnd(i, 12) * (GARDEN_D - 0.5)
    if (blocked(garden, plan, x, y - plan.h)) continue
    const [sx, sy] = P(v, x, y, 0)
    const s = v.s * (0.8 + rnd(i, 13) * 0.7)
    ctx.strokeStyle = winter ? 'rgba(150,140,100,0.55)' : darken(L.grass, 0.16 + rnd(i, 14) * 0.16)
    ctx.beginPath()
    for (const dx of [-2.6, 0, 2.6]) {
      ctx.moveTo(sx + dx * 0.4 * s, sy)
      ctx.lineTo(sx + dx * s, sy - (3.4 + (dx === 0 ? 1.8 : 0)) * s)
    }
    ctx.stroke()
    if (!winter && i % 5 === 0) {
      ctx.fillStyle = garden.season === 'host' ? L.leaf[i % 3] : i % 2 ? '#F6D23F' : '#FFFFFF'
      ctx.beginPath()
      ctx.ellipse(sx + 2 * s, sy - 4 * s, 1.7 * s, 1.3 * s, 0, 0, Math.PI * 2)
      ctx.fill()
    }
  }
}

/** Dammen: en skjev, avlang form i plankoordinater. */
function pondShape(ctx: Ctx, x: number, y: number, k: number): void {
  const pts = [[0, -138], [70, -118], [108, -52], [94, 26], [112, 88], [58, 140], [-22, 146], [-88, 104], [-98, 28], [-114, -44], [-72, -116]]
  ctx.beginPath()
  pts.forEach(([px, py], i) => {
    const [nx, ny] = pts[(i + 1) % pts.length]
    if (i === 0) ctx.moveTo(x + ((px + pts[pts.length - 1][0]) / 2) * k, y + ((py + pts[pts.length - 1][1]) / 2) * k)
    ctx.quadraticCurveTo(x + px * k, y + py * k, x + ((px + nx) / 2) * k, y + ((py + ny) / 2) * k)
  })
  ctx.closePath()
}

/** Er stedet opptatt av sti, parkering eller vann? y regnes fra veggen. */
function blocked(garden: Garden, plan: FloorPlan, x: number, y: number): boolean {
  if (x < -0.1 && y < 2.6) return true
  if (Math.abs(y - pathY(x)) < 0.66 && x < plan.w + 0.8) return true
  if (x > PARKING.x - 0.15 && x < PARKING.x + PARKING.w + 0.15 && y > 2.6) return true
  return garden.items.some((i) => (i.kind === 'dam' && Math.hypot(x - i.x, (y - i.y) * 0.85) < 1.45) || (i.kind === 'honer' && Math.abs(x - i.x) < 1.4 && Math.abs(y - i.y) < 1.2))
}

// ---------------------------------------------------------------------------
// Trær og busker
// ---------------------------------------------------------------------------

/** En trekrone av mange små klaser: mørk under, lys mot sola. */
function crown(ctx: Ctx, cx: number, cy: number, R: number, base: string, seed: number, flat = 0.82): void {
  const blob = (n: number, spread: number, r: number, dy: number, color: string, salt: number) => {
    ctx.fillStyle = color
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + rnd(seed + i, salt) * 0.8
      const d = R * spread * (0.75 + rnd(seed + i, salt + 1) * 0.35)
      ctx.beginPath()
      ctx.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d * flat + dy * R, R * r * (0.85 + rnd(seed + i, salt + 2) * 0.3), 0, Math.PI * 2)
      ctx.fill()
    }
  }
  blob(8, 0.62, 0.44, 0.1, darken(base, 0.24), 21)
  ctx.beginPath()
  ctx.ellipse(cx, cy, R * 0.8, R * 0.72 * flat, 0, 0, Math.PI * 2)
  ctx.fillStyle = base
  ctx.fill()
  blob(8, 0.55, 0.36, -0.05, base, 24)
  blob(6, 0.4, 0.26, -0.24, lighten(base, 0.16), 27)
  blob(5, 0.42, 0.11, -0.34, lighten(base, 0.34), 30)
}

/** Nakne greiner med snø på. */
function branches(ctx: Ctx, x: number, y: number, len: number, ang: number, w: number, color: string, snow: boolean, seed: number, depth = 0): void {
  const ex = x + Math.cos(ang) * len
  const ey = y + Math.sin(ang) * len
  ctx.strokeStyle = color
  ctx.lineWidth = w
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(x, y)
  ctx.lineTo(ex, ey)
  ctx.stroke()
  if (snow && depth > 0) {
    ctx.strokeStyle = '#FFFFFF'
    ctx.lineWidth = w * 0.7
    ctx.beginPath()
    ctx.moveTo(x, y - w * 0.6)
    ctx.lineTo(ex, ey - w * 0.6)
    ctx.stroke()
  }
  if (depth >= 4) return
  for (const side of [-1, 1]) branches(ctx, ex, ey, len * (0.68 + rnd(seed, depth * 3 + side) * 0.14), ang + side * (0.36 + rnd(seed, depth + side * 5) * 0.28), w * 0.66, color, snow, seed + side * 13 + depth, depth + 1)
}

function trunk(ctx: Ctx, v: View, x: number, y: number, h: number, r: number, color: string): void {
  const [bx, by] = P(v, x, y, 0)
  const [tx, ty] = P(v, x, y, h)
  const w = r * v.tw
  const g = ctx.createLinearGradient(bx - w, 0, bx + w, 0)
  g.addColorStop(0, lighten(color, 0.12))
  g.addColorStop(1, darken(color, 0.25))
  ctx.fillStyle = g
  ctx.beginPath()
  ctx.moveTo(bx - w * 1.25, by)
  ctx.quadraticCurveTo(bx - w * 0.8, by - w, tx - w * 0.6, ty)
  ctx.lineTo(tx + w * 0.6, ty)
  ctx.quadraticCurveTo(bx + w * 0.8, by - w, bx + w * 1.25, by)
  ctx.quadraticCurveTo(bx, by + w * 0.7, bx - w * 1.25, by)
  ctx.fill()
}

function birch(ctx: Ctx, v: View, x: number, y: number, h: number, L: SeasonLook, seed: number): void {
  const [bx, by] = P(v, x, y, 0)
  if (L.bare) {
    branches(ctx, bx, by - v.zh * h * 0.3, v.zh * h * 0.24, -Math.PI / 2, v.tw * 0.06, '#C9C4BA', true, seed)
  }
  trunk(ctx, v, x, y, h * (L.bare ? 0.42 : 0.62), 0.06, '#EFEBE2')
  ctx.fillStyle = 'rgba(40,36,32,0.65)'
  for (let i = 0; i < 6; i++) {
    const z = h * (0.05 + i * 0.075)
    const [, sy] = P(v, x, y, z)
    ctx.fillRect(bx - v.tw * 0.045 + (i % 2) * v.tw * 0.03, sy, v.tw * (0.03 + rnd(seed, i) * 0.025), Math.max(1, v.tw * 0.014))
  }
  if (L.bare) return
  const R = v.tw * h * 0.13
  const [, ty] = P(v, x, y, h * 0.78)
  crown(ctx, bx - R * 0.55, ty + R * 0.75, R * 0.8, L.leaf[2], seed + 1, 1.1)
  crown(ctx, bx + R * 0.6, ty + R * 0.6, R * 0.78, L.leaf[0], seed + 2, 1.1)
  crown(ctx, bx, ty - R * 0.45, R, L.leaf[1], seed + 3, 1.15)
}

function spruce(ctx: Ctx, v: View, x: number, y: number, h: number, snow: boolean, tint: string, seed: number): void {
  const [bx] = P(v, x, y, 0)
  trunk(ctx, v, x, y, h * 0.16, 0.06, '#7A5A40')
  const tiers = 6
  for (let i = 0; i < tiers; i++) {
    const z0 = h * (0.1 + (i * 0.8) / tiers)
    const z1 = h * (0.1 + (i * 0.8) / tiers + 0.32 - i * 0.022)
    const [, y0] = P(v, x, y, z0)
    const [, y1] = P(v, x, y, Math.min(z1, h))
    const R = v.tw * h * 0.16 * (1 - i / (tiers + 0.7))
    const n = 7
    const skirt = (k: number) => {
      ctx.beginPath()
      ctx.moveTo(bx, y1)
      ctx.lineTo(bx - R * k, y0 - R * 0.12)
      for (let j = 0; j < n; j++) {
        const t = (j + 0.5) / n
        ctx.quadraticCurveTo(bx - R * k + 2 * R * k * t, y0 + R * (0.34 - Math.abs(t - 0.5) * 0.4) * k, bx - R * k + (2 * R * k * (j + 1)) / n, y0 + R * (0.14 - Math.abs((j + 1) / n - 0.5) * 0.52))
      }
      ctx.closePath()
    }
    skirt(1)
    ctx.fillStyle = darken(tint, 0.18 - i * 0.02 + rnd(seed, i) * 0.04)
    ctx.fill()
    ctx.save()
    skirt(1)
    ctx.clip()
    ctx.fillStyle = snow ? 'rgba(250,253,255,0.92)' : lighten(tint, 0.12)
    ctx.beginPath()
    ctx.moveTo(bx - R * 0.1, y1)
    ctx.lineTo(bx - R * 0.95, y0 - R * 0.04)
    ctx.quadraticCurveTo(bx - R * 0.4, y0 - R * (snow ? 0.3 : 0.1), bx - R * 0.08, y0 - R * 0.02)
    ctx.closePath()
    ctx.fill()
    if (snow) {
      ctx.beginPath()
      ctx.moveTo(bx, y1)
      ctx.lineTo(bx + R * 0.6, y0 - R * 0.35)
      ctx.lineTo(bx + R * 0.05, y0 - R * 0.42)
      ctx.closePath()
      ctx.fill()
    }
    ctx.restore()
  }
}

function appleTree(ctx: Ctx, v: View, x: number, y: number, L: SeasonLook, season: Season, seed: number): void {
  const [bx, by] = P(v, x, y, 0)
  if (L.bare) {
    branches(ctx, bx, by - v.zh * 0.55, v.zh * 0.5, -Math.PI / 2, v.tw * 0.09, '#8A7260', true, seed)
    trunk(ctx, v, x, y, 0.75, 0.085, '#8A7260')
    return
  }
  trunk(ctx, v, x, y, 0.95, 0.085, '#8A6A4E')
  const [, cy] = P(v, x, y, 1.55)
  const R = v.tw * 0.62
  const leaf = season === 'var' ? '#EFC3CF' : L.leaf[0]
  crown(ctx, bx, cy, R, leaf, seed, 0.78)
  if (season === 'var') return
  for (let i = 0; i < 13; i++) {
    const a = rnd(seed + i, 41) * Math.PI * 2
    const d = Math.sqrt(rnd(seed + i, 42)) * R * 0.86
    const ax = bx + Math.cos(a) * d
    const ay = cy + Math.sin(a) * d * 0.74 + R * 0.08
    ctx.fillStyle = season === 'host' ? '#C2352F' : '#D9534F'
    ctx.beginPath()
    ctx.arc(ax, ay, v.tw * 0.052, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = 'rgba(255,255,255,0.55)'
    ctx.beginPath()
    ctx.arc(ax - v.tw * 0.017, ay - v.tw * 0.017, v.tw * 0.015, 0, Math.PI * 2)
    ctx.fill()
  }
}

/** Busk med blomster eller bær. */
function shrub(ctx: Ctx, v: View, x: number, y: number, r: number, leaf: string, dots: string | null, winter: boolean, seed: number): void {
  const [sx, sy] = P(v, x, y, r * 1.05)
  const R = r * v.tw
  crown(ctx, sx, sy, R, winter ? blend(leaf, '#F4F8FA', 0.35) : leaf, seed, 0.8)
  if (winter) {
    ctx.fillStyle = 'rgba(252,254,255,0.95)'
    ctx.beginPath()
    ctx.ellipse(sx - R * 0.08, sy - R * 0.5, R * 0.62, R * 0.26, 0, 0, Math.PI * 2)
    ctx.ellipse(sx + R * 0.4, sy - R * 0.2, R * 0.3, R * 0.15, 0, 0, Math.PI * 2)
    ctx.fill()
  }
  if (!dots) return
  for (let i = 0; i < 12; i++) {
    const a = rnd(seed + i, 51) * Math.PI * 2
    const d = Math.sqrt(rnd(seed + i, 52)) * R * 0.85
    const q = Math.max(1, v.tw * (0.03 + rnd(seed + i, 53) * 0.018))
    ctx.fillStyle = i % 4 === 0 ? lighten(dots, 0.35) : dots
    ctx.beginPath()
    ctx.arc(sx + Math.cos(a) * d, sy + Math.sin(a) * d * 0.72 + R * 0.05, q, 0, Math.PI * 2)
    ctx.fill()
  }
}

// ---------------------------------------------------------------------------
// Blomster
// ---------------------------------------------------------------------------

type Bloom = 'tulipan' | 'prest' | 'aks' | 'rose' | 'klokke' | 'lyng'
const BLOOMS: Record<Season, Bloom[]> = {
  vinter: ['lyng', 'rose', 'prest'],
  var: ['tulipan', 'klokke', 'tulipan', 'prest'],
  sommer: ['rose', 'aks', 'prest', 'klokke', 'tulipan'],
  host: ['prest', 'aks', 'rose', 'lyng'],
}

/** Én plante med stilk, blad og hode. Ulike sorter har ulik form. */
function flower(ctx: Ctx, v: View, x: number, y: number, z: number, bloom: Bloom, color: string, leaf: string, seed: number, scale = 1): void {
  const [sx, sy] = P(v, x, y, z)
  const s = v.s * scale * (0.9 + rnd(seed, 61) * 0.3)
  const h = (bloom === 'aks' ? 13 : bloom === 'lyng' ? 6 : 9) * s
  const lean = (rnd(seed, 62) - 0.5) * 3 * s
  if (bloom === 'rose' || bloom === 'lyng') {
    ctx.fillStyle = darken(leaf, 0.12)
    ctx.beginPath()
    ctx.ellipse(sx, sy - 3.4 * s, 6.4 * s, 5 * s, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = leaf
    ctx.beginPath()
    ctx.ellipse(sx - 1.2 * s, sy - 4.8 * s, 4.8 * s, 3.6 * s, 0, 0, Math.PI * 2)
    ctx.fill()
    const n = bloom === 'rose' ? 5 : 11
    for (let i = 0; i < n; i++) {
      const a = rnd(seed + i, 63) * Math.PI * 2
      const d = Math.sqrt(rnd(seed + i, 64)) * 5.4 * s
      ctx.fillStyle = i % 3 === 0 ? lighten(color, 0.25) : color
      ctx.beginPath()
      ctx.arc(sx + Math.cos(a) * d, sy - 4.6 * s + Math.sin(a) * d * 0.72, (bloom === 'rose' ? 2 : 1.1) * s, 0, Math.PI * 2)
      ctx.fill()
    }
    return
  }
  ctx.strokeStyle = darken(leaf, 0.1)
  ctx.lineWidth = Math.max(0.7, 1.1 * s)
  ctx.beginPath()
  ctx.moveTo(sx, sy)
  ctx.quadraticCurveTo(sx, sy - h * 0.6, sx + lean, sy - h)
  ctx.moveTo(sx, sy)
  ctx.quadraticCurveTo(sx - 2.6 * s, sy - 3 * s, sx - 3.6 * s, sy - 5.5 * s)
  ctx.moveTo(sx, sy)
  ctx.quadraticCurveTo(sx + 2.4 * s, sy - 3 * s, sx + 3.2 * s, sy - 4.6 * s)
  ctx.stroke()
  const hx = sx + lean
  const hy = sy - h
  ctx.fillStyle = color
  if (bloom === 'tulipan') {
    ctx.beginPath()
    ctx.moveTo(hx - 2.7 * s, hy - 3.4 * s)
    ctx.lineTo(hx - 1.2 * s, hy - 2 * s)
    ctx.lineTo(hx, hy - 3.9 * s)
    ctx.lineTo(hx + 1.2 * s, hy - 2 * s)
    ctx.lineTo(hx + 2.7 * s, hy - 3.4 * s)
    ctx.quadraticCurveTo(hx + 3.1 * s, hy + 1.6 * s, hx, hy + 1.7 * s)
    ctx.quadraticCurveTo(hx - 3.1 * s, hy + 1.6 * s, hx - 2.7 * s, hy - 3.4 * s)
    ctx.fill()
  } else if (bloom === 'prest') {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2
      ctx.beginPath()
      ctx.ellipse(hx + Math.cos(a) * 2.1 * s, hy + Math.sin(a) * 1.7 * s, 1.6 * s, 1.35 * s, 0, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.fillStyle = '#F2B93B'
    ctx.beginPath()
    ctx.arc(hx, hy, 1.4 * s, 0, Math.PI * 2)
    ctx.fill()
  } else if (bloom === 'aks') {
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = i % 2 ? color : lighten(color, 0.2)
      ctx.beginPath()
      ctx.arc(hx + (i % 2 ? 0.9 : -0.9) * s, hy + i * 1.45 * s, (0.9 + i * 0.17) * s, 0, Math.PI * 2)
      ctx.fill()
    }
  } else {
    for (const [dx, dy] of [[-2, 1.4], [2, 0.6], [0, -1.2]]) {
      ctx.beginPath()
      ctx.arc(hx + dx * s, hy + dy * s, 1.75 * s, 0, Math.PI * 2)
      ctx.fill()
    }
  }
}

function bed(sc: Scene, x: number, y: number, w: number, L: SeasonLook, season: Season, seed: number, level: number): void {
  const { ctx, v } = sc
  const d = 0.72
  const winter = season === 'vinter'
  // Steinkanten, og jord eller snø inni
  sc.box(x, y, 0, w, d, 0.09, winter ? '#D3D9DB' : '#B9A78C', { bias: -0.4 })
  sc.box(x + 0.07, y + 0.07, 0.09, w - 0.14, d - 0.14, 0.015, winter ? '#F4F8FA' : '#5E4636', { bias: -0.38 })
  const blooms = BLOOMS[season]
  const lap = Math.max(0, level - GARDEN_FULL)
  const pair = L.flowers[(seed + lap) % L.flowers.length]
  const second = L.flowers[(seed + 1 + lap) % L.flowers.length]
  const kinds = [blooms[seed % blooms.length], blooms[(seed + 1) % blooms.length], blooms[(seed + 2) % blooms.length]]
  const cols = Math.max(4, Math.round(w / (level > 40 ? 0.21 : level > 12 ? 0.25 : 0.3)))
  for (let row = 0; row < 3; row++) {
    for (let i = 0; i < cols; i++) {
      const id = seed * 100 + row * 31 + i
      const fx = x + 0.17 + ((i + (row % 2) * 0.5) / cols) * (w - 0.3) + (rnd(id, 71) - 0.5) * 0.07
      const fy = y + 0.15 + row * 0.21 + (rnd(id, 72) - 0.5) * 0.06
      const kind = kinds[row]
      const color = (row === 1 ? second : pair)[(i + row) % 2]
      sc.add(fx + fy + 0.02, () => sc.near(fx, fy) && flower(ctx, v, fx, fy, 0.1, kind, color, L.leaf[(i + row) % 3], id, row === 0 ? 1.25 : 1), fx, fy)
    }
  }
}

// ---------------------------------------------------------------------------
// Alt som står i hagen
// ---------------------------------------------------------------------------

/** Trærne bak huset. De tegnes før veggene, så bare toppene stikker opp. */
export function drawBackdrop(sc: Scene, plan: FloorPlan, garden: Garden): void {
  const { ctx, v } = sc
  const L = LOOK[garden.season]
  const spots: { x: number; y: number; h: number; kind: number }[] = []
  for (let i = 0; i < 17; i++) spots.push({ x: -0.7 + i * 2.05 + rnd(i, 81) * 0.8, y: -0.75 - rnd(i, 82) * 0.6, h: 3.2 + rnd(i, 83) * 1.2, kind: i % 4 === 2 ? 1 : 0 })
  for (let i = 0; i < 3; i++) spots.push({ x: -1.05, y: 1.1 + i * 1.7 + rnd(i, 84) * 0.5, h: 3 + rnd(i, 85), kind: i === 1 ? 1 : 0 })
  spots.push({ x: -1.1, y: plan.h - 1.8, h: 3.1, kind: 0 })
  spots.sort((a, b) => a.x + a.y - b.x - b.y)
  const green = garden.season === 'vinter' ? '#55806E' : garden.season === 'host' ? '#5C7A54' : '#5A8A62'
  spots.forEach((t, i) => {
    if (!sc.near(t.x, t.y, 2)) return
    if (t.kind) birch(ctx, v, t.x, t.y, t.h, L, 300 + i)
    else spruce(ctx, v, t.x, t.y, t.h, garden.season === 'vinter', blend(green, '#7E9C8C', rnd(i, 86) * 0.4), 200 + i)
  })
}

const PIECES: Partial<Record<GardenKind, FurniDef>> = {
  benk: BENCH, lykt: LANTERN, fuglehus: BIRDHOUSE, parasoll: PARASOL, lysthus: GAZEBO, drivhus: GREENHOUSE, honer: COOP, dam: BRIDGE, nisse: GNOME, fuglebad: BIRDBATH, solur: SUNDIAL,
  trillebar: WHEELBARROW, huske: SWING, grill: FIREPIT, sjakk: CHESS, statue: STONE_CAT, bikuber: HIVES, kasser: PLANTERS, portal: ARCH, krukke: URNS, bad: BATHING,
}

const SHRUBS: Record<string, [string | null, number, string, string]> = {
  // navn: [blomster, størrelse, vår, vinter]
  Rosenbusk: ['#E58FA2', 0.44, '#F2A9B8', '#B4303A'],
  Syrin: ['#B08BD0', 0.56, '#B08BD0', '#FFFFFF'],
  Hortensia: ['#7F9BD6', 0.42, '#C7D6F0', '#E7C9AE'],
  Buksbom: [null, 0.4, '', ''],
}

function cloth(sc: Scene, x: number, y: number, z: number, w: number, h: number, color: string, live = true): void {
  const { ctx, v } = sc
  const draw = () => {
    if (!sc.near(x, y, z)) return
    const n = 5
    const sway = (i: number) => Math.sin(sc.time * 1.6 + x * 2 + i * 0.7) * 0.05
    const top = Array.from({ length: n + 1 }, (_, i) => P(v, x + (w * i) / n, y, z))
    const low = Array.from({ length: n + 1 }, (_, i) => P(v, x + (w * i) / n, y + sway(i), z - h)).reverse()
    poly(ctx, [...top, ...low], color)
    poly(ctx, [P(v, x + w * 0.6, y, z), P(v, x + w, y, z), P(v, x + w, y + sway(n), z - h), P(v, x + w * 0.6, y + sway(3), z - h)], 'rgba(28,37,38,0.06)')
  }
  if (live) sc.live.push(draw)
  else sc.add(x + y, draw, x, y)
}

function emitItem(sc: Scene, plan: FloorPlan, garden: Garden, it: GardenItem, i: number): void {
  const { ctx, v } = sc
  const L = LOOK[garden.season]
  const season = garden.season
  const winter = season === 'vinter'
  const [x, y] = at(plan, it)
  const own = (depth: number, draw: () => void) => sc.add(depth, () => sc.near(x, y, 1) && draw(), x, y)

  const piece = PIECES[it.kind]
  if (piece) emitFurni(sc, inSeason(it.kind, piece, season), x, y, 0)

  switch (it.kind) {
    case 'bed':
      return bed(sc, x, y - 0.12, it.w ?? 2, L, season, i * 3 + 1, garden.level)
    case 'bjork':
      return own(x + y, () => birch(ctx, v, x, y, 3.2, L, 90 + i))
    case 'epletre':
      own(x + y, () => appleTree(ctx, v, x, y, L, season, 120 + i))
      if (season === 'host' || season === 'sommer') own(x + y + 0.5, () => {
        // Kurv med nedfallsfrukt
        const [sx, sy] = P(v, x + 0.38, y + 0.3, 0)
        ctx.fillStyle = '#B98A55'
        ctx.beginPath()
        ctx.ellipse(sx, sy - 3 * v.s, 6 * v.s, 4 * v.s, 0, 0, Math.PI)
        ctx.lineTo(sx - 6 * v.s, sy - 5 * v.s)
        ctx.lineTo(sx + 6 * v.s, sy - 5 * v.s)
        ctx.fill()
        ctx.fillStyle = '#C2352F'
        for (const dx of [-3.4, 0, 3.2]) {
          ctx.beginPath()
          ctx.arc(sx + dx * v.s, sy - 6 * v.s, 2.1 * v.s, 0, Math.PI * 2)
          ctx.fill()
        }
      })
      return
    case 'busk': {
      const [dots, r, spring, cold] = SHRUBS[it.name] ?? [null, 0.4, '', '']
      const color = dots && (winter ? cold : season === 'var' ? spring : dots)
      return own(x + y, () => shrub(ctx, v, x, y, r, dots ? L.leaf[0] : '#4E8A55', color || null, winter, 140 + i))
    }
    case 'baer':
      for (let k = 0; k < 4; k++) {
        const bx = x + 0.3 + k * 0.6
        sc.add(bx + y, () => sc.near(bx, y) && shrub(ctx, v, bx, y, 0.32, L.leaf[k % 2], season === 'var' ? '#FBF8F1' : winter ? null : k % 2 ? '#3E4F8C' : '#C2352F', winter, 160 + k * 7), bx, y)
      }
      return
    case 'hekk': {
      const w = it.w ?? 2
      const green = winter ? blend('#4F7D68', '#F4F8FA', 0.2) : blend('#5E9C5A', L.leaf[0], 0.4)
      sc.box(x, y - 0.17, 0, w, 0.34, 0.5, green)
      if (winter) sc.box(x - 0.01, y - 0.18, 0.5, w + 0.02, 0.36, 0.06, '#F7FBFC', { bias: 0.02 })
      for (let k = 0; k < w / 0.22; k++) {
        const hx = x + 0.1 + k * 0.22
        sc.add(hx + y + 0.2, () => {
          if (!sc.near(hx, y)) return
          ctx.fillStyle = k % 2 ? lighten(green, 0.1) : darken(green, 0.08)
          for (const z of [0.12, 0.34]) {
            const [sx, sy] = P(v, hx + (z > 0.2 ? 0.08 : 0), y + 0.17, z)
            ctx.beginPath()
            ctx.ellipse(sx, sy, 4.2 * v.s, 3.4 * v.s, 0, 0, Math.PI * 2)
            ctx.fill()
          }
        }, hx, y)
      }
      return
    }
    case 'blomster': {
      const blooms = BLOOMS[season]
      const pair = L.flowers[i % L.flowers.length]
      for (let k = 0; k < 13; k++) {
        const a = rnd(i * 50 + k, 91) * Math.PI * 2
        const d = Math.sqrt(rnd(i * 50 + k, 92)) * 0.55
        const fx = x + Math.cos(a) * d
        const fy = y + Math.sin(a) * d
        sc.add(fx + fy, () => sc.near(fx, fy) && flower(ctx, v, fx, fy, 0, blooms[i % blooms.length], pair[k % 2], L.leaf[k % 3], i * 50 + k, 0.95), fx, fy)
      }
      return
    }
    case 'solsikker':
      for (let k = 0; k < 6; k++) {
        const fx = x + k * 0.24
        const fy = y + (k % 2) * 0.16
        const h = 0.85 + rnd(k, 95) * 0.3
        sc.add(fx + fy, () => {
          if (!sc.near(fx, fy, 0.5)) return
          const [bx, by] = P(v, fx, fy, 0)
          const [tx, ty] = P(v, fx, fy, h)
          ctx.strokeStyle = winter ? '#C9A45C' : darken(L.leaf[2], 0.05)
          ctx.lineWidth = 1.8 * v.s
          ctx.beginPath()
          ctx.moveTo(bx, by)
          ctx.lineTo(tx, ty)
          ctx.stroke()
          if (winter) {
            // Julenek til småfuglene
            ctx.fillStyle = k % 2 ? '#D9B25E' : '#C99B47'
            ctx.beginPath()
            ctx.ellipse(tx, ty + 2 * v.s, 3.6 * v.s, 7 * v.s, (k - 2.5) * 0.12, 0, Math.PI * 2)
            ctx.fill()
            return
          }
          ctx.fillStyle = L.leaf[0]
          for (const s of [-1, 1]) {
            ctx.beginPath()
            ctx.ellipse(bx + s * 3.6 * v.s, (by + ty) / 2 + s * 2 * v.s, 3.8 * v.s, 1.8 * v.s, s * -0.5, 0, Math.PI * 2)
            ctx.fill()
          }
          if (season === 'var') return
          ctx.fillStyle = '#F2B52E'
          for (let j = 0; j < 9; j++) {
            const a = (j / 9) * Math.PI * 2
            ctx.beginPath()
            ctx.ellipse(tx + Math.cos(a) * 4.4 * v.s, ty + Math.sin(a) * 4 * v.s, 2.7 * v.s, 1.6 * v.s, a, 0, Math.PI * 2)
            ctx.fill()
          }
          ctx.fillStyle = '#6B4426'
          ctx.beginPath()
          ctx.arc(tx, ty, 3 * v.s, 0, Math.PI * 2)
          ctx.fill()
        }, fx, fy)
      }
      return
    case 'snor': {
      for (const px of [x - 1.1, x + 1.1]) {
        sc.box(px - 0.03, y - 0.03, 0, 0.06, 0.06, 1.3, '#A9764A')
        sc.box(px - 0.03, y - 0.24, 1.26, 0.06, 0.48, 0.05, '#A9764A')
      }
      own(x + y + 0.1, () => {
        ctx.strokeStyle = '#8C857A'
        ctx.lineWidth = Math.max(0.8, 0.9 * v.s)
        const [ax, ay] = P(v, x - 1.1, y, 1.29)
        const [bx, by] = P(v, x + 1.1, y, 1.29)
        ctx.beginPath()
        ctx.moveTo(ax, ay)
        ctx.quadraticCurveTo((ax + bx) / 2, (ay + by) / 2 + 3 * v.s, bx, by)
        ctx.stroke()
      })
      cloth(sc, x - 0.9, y, 1.25, 0.7, 0.62, '#FBF8F1')
      cloth(sc, x - 0.12, y, 1.23, 0.34, 0.44, '#7EA6B8')
      cloth(sc, x + 0.32, y, 1.23, 0.6, 0.56, '#F2D3C6')
      return
    }
    case 'flagg':
      sc.add(x + y, () => {
        if (!sc.near(x, y, 1.5)) return
        box(ctx, v, x - 0.13, y - 0.13, 0, 0.26, 0.26, 0.1, faces('#B9BDB6'))
        trunk(ctx, v, x, y, 3, 0.028, '#F6F3EA')
        const [tx, ty] = P(v, x, y, 3.03)
        ctx.fillStyle = '#D0A548'
        ctx.beginPath()
        ctx.arc(tx, ty, 2.6 * v.s, 0, Math.PI * 2)
        ctx.fill()
      }, x, y)
      sc.live.push(() => sc.near(x, y, 2.5) && drawFlag(sc, x, y))
      return
    case 'dam':
      return pondLife(sc, x, y, season, L)
    case 'honer':
      return hens(sc, x, y)
    case 'grill':
      sc.live.push(() => {
        if (!sc.near(x, y, 0.3)) return
        const [sx, sy] = P(v, x, y + 0.03, 0.12)
        for (let k = 0; k < 4; k++) {
          const t = frac(sc.time * 0.9 + k * 0.27)
          ctx.fillStyle = `rgba(${k % 2 ? '242,130,45' : '250,205,90'},${0.75 * (1 - t)})`
          ctx.beginPath()
          ctx.ellipse(sx + Math.sin(sc.time * 5 + k * 2) * 2.2 * v.s, sy - (4 + t * 15) * v.s, (3.6 - t * 2.4) * v.s, (5 - t * 3) * v.s, 0, 0, Math.PI * 2)
          ctx.fill()
        }
      })
  }
}

function drawFlag(sc: Scene, x: number, y: number): void {
  const { ctx, v, time } = sc
  const W = 0.92
  const H = 0.62
  const top = 2.95
  const at = (u: number, w: number) => {
    const px = x + 0.03 + u * W
    return P(v, px, y + Math.sin(time * 2.4 - u * 5) * 0.09 * u, top - w * H - u * 0.05)
  }
  const band = (u0: number, u1: number, w0: number, w1: number, color: string) => {
    const n = 6
    const a = Array.from({ length: n + 1 }, (_, i) => at(u0 + ((u1 - u0) * i) / n, w0))
    const b = Array.from({ length: n + 1 }, (_, i) => at(u0 + ((u1 - u0) * i) / n, w1)).reverse()
    poly(ctx, [...a, ...b], color)
  }
  band(0, 1, 0, 1, '#C8313A')
  band(0.27, 0.45, 0, 1, '#FFFFFF')
  band(0, 1, 0.38, 0.62, '#FFFFFF')
  band(0.315, 0.405, 0, 1, '#23406E')
  band(0, 1, 0.44, 0.56, '#23406E')
}

function pondLife(sc: Scene, x: number, y: number, season: Season, L: SeasonLook): void {
  const { ctx, v } = sc
  // Steiner rundt kanten og siv i den ene enden
  for (let i = 0; i < 15; i++) {
    const a = (i / 15) * Math.PI * 2
    if (Math.abs(Math.sin(a)) < 0.42) continue
    const px = x + Math.cos(a) * 1.13
    const py = y + Math.sin(a) * 1.5
    const r = 0.09 + rnd(i, 101) * 0.07
    sc.add(px + py - 0.05, () => {
      if (!sc.near(px, py)) return
      const [sx, sy] = P(v, px, py, 0.03)
      ctx.fillStyle = season === 'vinter' ? '#C9D0D3' : i % 2 ? '#B4B6AE' : '#A3A69E'
      ctx.beginPath()
      ctx.ellipse(sx, sy, r * v.tw, r * v.tw * 0.62, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = 'rgba(255,255,255,0.4)'
      ctx.beginPath()
      ctx.ellipse(sx - r * v.tw * 0.2, sy - r * v.tw * 0.2, r * v.tw * 0.55, r * v.tw * 0.28, 0, 0, Math.PI * 2)
      ctx.fill()
    }, px, py)
  }
  sc.add(x - 0.85 + y - 1.1, () => {
    if (!sc.near(x, y)) return
    for (let i = 0; i < 9; i++) {
      const [sx, sy] = P(v, x - 0.95 + rnd(i, 103) * 0.5, y - 1.15 + rnd(i, 104) * 0.35, 0)
      const h = (15 + rnd(i, 105) * 9) * v.s
      ctx.strokeStyle = season === 'vinter' ? '#C2AA74' : L.leaf[i % 3]
      ctx.lineWidth = 1.4 * v.s
      ctx.beginPath()
      ctx.moveTo(sx, sy)
      ctx.quadraticCurveTo(sx, sy - h * 0.6, sx + (rnd(i, 106) - 0.5) * 7 * v.s, sy - h)
      ctx.stroke()
      if (i % 2) {
        ctx.fillStyle = '#7A5230'
        ctx.beginPath()
        ctx.ellipse(sx + (rnd(i, 106) - 0.5) * 6 * v.s, sy - h * 0.92, 1.6 * v.s, 4.2 * v.s, 0, 0, Math.PI * 2)
        ctx.fill()
      }
    }
  }, x - 0.7, y - 1)
  if (season === 'vinter') return
  for (const [dx, dy, pink] of [[-0.5, 0.75, 1], [0.35, 0.95, 0], [0.55, -0.8, 1], [-0.1, 1.15, 0]]) {
    sc.add(x + dx + y + dy - 1, () => {
      if (!sc.near(x, y)) return
      const [sx, sy] = P(v, x + dx, y + dy, 0)
      ctx.fillStyle = '#5E9C5A'
      ctx.beginPath()
      ctx.moveTo(sx, sy)
      ctx.ellipse(sx, sy, 6 * v.s, 3.2 * v.s, 0, 0.35, Math.PI * 2)
      ctx.fill()
      if (!pink) return
      ctx.fillStyle = '#F4B6C8'
      for (const a of [-0.8, 0, 0.8]) {
        ctx.beginPath()
        ctx.ellipse(sx + a * 2.4 * v.s, sy - 2.4 * v.s, 1.5 * v.s, 2.8 * v.s, a, 0, Math.PI * 2)
        ctx.fill()
      }
    }, x, y)
  }
  // To ender som glir rundt på hver sin side av brua
  sc.live.push(() => {
    if (!sc.near(x, y)) return
    for (const [k, cy] of [[0, 0.88], [1, -0.85]]) {
      const t = sc.time * 0.22 + k * 2.4
      const dx = Math.cos(t) * 0.42
      const dy = cy + Math.sin(t) * 0.2
      const [sx, sy] = P(v, x + dx, y + dy, 0.02)
      const dir = -Math.sin(t) - Math.cos(t) * 0.45 > 0 ? 1 : -1
      const s = v.s
      ctx.strokeStyle = 'rgba(255,255,255,0.5)'
      ctx.lineWidth = Math.max(0.7, s)
      ctx.beginPath()
      ctx.ellipse(sx - dir * 3 * s, sy + 1 * s, 8 * s, 3 * s, 0, 0, Math.PI * 2)
      ctx.stroke()
      ctx.fillStyle = k ? '#A8805A' : '#C9C4B6'
      ctx.beginPath()
      ctx.ellipse(sx, sy - 2 * s, 6 * s, 3.6 * s, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.beginPath()
      ctx.moveTo(sx - dir * 4 * s, sy - 3 * s)
      ctx.lineTo(sx - dir * 8.4 * s, sy - 5.4 * s)
      ctx.lineTo(sx - dir * 5 * s, sy)
      ctx.fill()
      ctx.fillStyle = k ? '#8A6642' : '#2F6B54'
      ctx.beginPath()
      ctx.arc(sx + dir * 5 * s, sy - 6.4 * s, 2.7 * s, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#E9A93B'
      ctx.fillRect(dir > 0 ? sx + 7 * s : sx - 10 * s, sy - 6.8 * s, 3 * s, 1.6 * s)
    }
  })
}

function hens(sc: Scene, x: number, y: number): void {
  const { ctx, v } = sc
  sc.live.push(() => {
    if (!sc.near(x, y) || sc.L.night > 0.6) return
    const s = v.s
    const flock = [['#F6F1E6', 0], ['#B5673A', 1.7], ['#E3B271', 3.9]] as const
    const placed = flock
      .map(([color, k]) => {
        // Noen skritt, så en pause med hakking
        const t = sc.time * 0.28 + k
        const leg = Math.floor(t)
        const f = Math.min(1, frac(t) * 2.4)
        const spot = (n: number) => [0.3 + rnd(n, 111 + k) * 0.75, 0.3 + rnd(n, 112 + k) * 0.6]
        const [ax, ay] = spot(leg)
        const [bx, by] = spot(leg + 1)
        const wx = x + ax + (bx - ax) * f
        const wy = y + ay + (by - ay) * f
        return { color, wx, wy, dir: bx - by - (ax - ay) > 0 ? 1 : -1, peck: f >= 1 && frac(sc.time * 1.4 + k) < 0.45 }
      })
      .sort((a, b) => a.wx + a.wy - b.wx - b.wy)
    for (const h of placed) {
      const [sx, sy] = P(v, h.wx, h.wy, 0)
      const d = h.dir
      ctx.strokeStyle = '#D9913B'
      ctx.lineWidth = Math.max(0.8, 1.1 * s)
      ctx.beginPath()
      ctx.moveTo(sx - 1.2 * s, sy - 4 * s)
      ctx.lineTo(sx - 1.2 * s, sy)
      ctx.moveTo(sx + 1.4 * s, sy - 4 * s)
      ctx.lineTo(sx + 1.4 * s, sy)
      ctx.stroke()
      ctx.fillStyle = h.color
      ctx.beginPath()
      ctx.ellipse(sx, sy - 6.4 * s, 5.2 * s, 4 * s, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.beginPath()
      ctx.moveTo(sx - d * 3 * s, sy - 8.6 * s)
      ctx.lineTo(sx - d * 7.6 * s, sy - 12 * s)
      ctx.lineTo(sx - d * 5 * s, sy - 5 * s)
      ctx.fill()
      const hx = sx + d * (h.peck ? 6.4 : 4.6) * s
      const hy = sy - (h.peck ? 3 : 11) * s
      ctx.beginPath()
      ctx.moveTo(sx + d * 1.4 * s, sy - 9.4 * s)
      ctx.lineTo(hx, hy - 2 * s)
      ctx.lineTo(hx, hy + 2 * s)
      ctx.lineTo(sx + d * 4.4 * s, sy - 5 * s)
      ctx.fill()
      ctx.beginPath()
      ctx.arc(hx, hy, 2.4 * s, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#D0413B'
      ctx.beginPath()
      ctx.arc(hx, hy - 2.6 * s, 1.5 * s, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#E9A93B'
      ctx.beginPath()
      ctx.moveTo(hx + d * 2 * s, hy - 0.8 * s)
      ctx.lineTo(hx + d * 4.6 * s, hy + 0.3 * s)
      ctx.lineTo(hx + d * 2 * s, hy + 1.1 * s)
      ctx.fill()
    }
  })
}

/** Sommerfugler om sommeren og snø om vinteren. */
function air(sc: Scene, plan: FloorPlan, garden: Garden): void {
  const { ctx, v } = sc
  if (garden.season === 'vinter') {
    sc.live.push(() => {
      ctx.fillStyle = 'rgba(255,255,255,0.95)'
      for (let i = 0; i < 90; i++) {
        const t = frac(sc.time * (0.07 + rnd(i, 121) * 0.05) + rnd(i, 122))
        const x = -1.4 + rnd(i, 123) * (plan.w + 2.6)
        const y = plan.h + 2.4 + rnd(i, 124) * (GARDEN_D - 2.6)
        const [sx, sy] = P(v, x + Math.sin(sc.time * 0.7 + i) * 0.15, y, 2.4 * (1 - t))
        if (sx < -5 || sx > v.width + 5 || sy < -5 || sy > v.height + 5) continue
        ctx.globalAlpha = Math.min(1, (1 - t) * 5, t * 6)
        ctx.beginPath()
        ctx.arc(sx, sy, Math.max(0.8, (1 + rnd(i, 125)) * v.s), 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.globalAlpha = 1
    })
    return
  }
  if (garden.season === 'host') return
  const spots = garden.items.filter((i) => i.kind === 'bed' || i.kind === 'blomster' || i.kind === 'busk')
  const n = Math.min(9, Math.ceil(spots.length / 2))
  sc.live.push(() => {
    if (sc.L.night > 0.3) return
    for (let i = 0; i < n; i++) {
      const s = spots[(i * 2) % spots.length]
      const t = sc.time * 0.5 + i * 7
      const x = s.x + (s.w ?? 0.4) / 2 + Math.sin(t * 0.9) * 0.9
      const y = plan.h + s.y + 0.3 + Math.cos(t * 0.6) * 0.5
      if (!sc.near(x, y, 0.8)) continue
      const [sx, sy] = P(v, x, y, 0.6 + Math.sin(t * 2.1) * 0.2)
      const flap = Math.abs(Math.sin(sc.time * 9 + i))
      ctx.fillStyle = ['#F2A93B', '#FBF8F1', '#7F9BD6', '#E58FA2'][i % 4]
      for (const d of [-1, 1]) {
        ctx.beginPath()
        ctx.ellipse(sx + d * 1.9 * v.s * (0.35 + flap * 0.65), sy, 2.2 * v.s * (0.3 + flap * 0.7), 2.7 * v.s, d * 0.4, 0, Math.PI * 2)
        ctx.fill()
      }
    }
  })
}

export function furnishGarden(sc: Scene, plan: FloorPlan, garden: Garden, minuteOfDay: number): void {
  garden.items.forEach((it, i) => emitItem(sc, plan, garden, it, i))
  air(sc, plan, garden)
  // Bilene: den grønne Volvoen er bare her på dagtid
  const px = PARKING.x
  const py = plan.h + PARKING.y
  emitFurni(sc, car('#C2453B', false), px + 1.2, py + 0.66, 0)
  if (minuteOfDay >= 7 * 60 && minuteOfDay < 18 * 60) emitFurni(sc, car('#4F7A5C', true), px + 3.45, py + 1.85, 0)
  if (minuteOfDay >= 6 * 60 && minuteOfDay < 22 * 60) emitFurni(sc, car('#E4DFD2', true), px + 3.4, py + 0.66, 0)
  // En gammel gran sto her før huset
  if (!garden.items.some((i) => i.kind === 'bad')) {
    const [x, y] = [-0.95, plan.h + 4.9]
    sc.add(x + y, () => sc.near(x, y, 1.5) && spruce(sc.ctx, sc.v, x, y, 3.4, garden.season === 'vinter', '#5A8A62', 77), x, y)
  }
}

/** Glimt og en ring der noe nettopp er satt opp. `age` i sekunder. */
export function drawSparkle(ctx: Ctx, v: View, plan: FloorPlan, it: GardenItem, age: number): void {
  const t = age / 1.8
  if (t < 0 || t > 1) return
  const [sx, sy] = P(v, it.x + (it.w ?? 0) / 2, plan.h + it.y, 0.3)
  const R = v.tw * (0.5 + t * 1.6)
  ctx.strokeStyle = `rgba(224,166,60,${0.8 * (1 - t)})`
  ctx.lineWidth = Math.max(1.5, v.tw * 0.07 * (1 - t))
  ctx.beginPath()
  ctx.ellipse(sx, sy, R, R / 2, 0, 0, Math.PI * 2)
  ctx.stroke()
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + 0.3
    const d = R * (0.5 + rnd(i, 131) * 0.6)
    const q = Math.max(2, v.tw * 0.1) * (1 - t)
    const x = sx + Math.cos(a) * d
    const y = sy + Math.sin(a) * d * 0.6 - v.tw * t * 1.1
    ctx.fillStyle = i % 2 ? '#F2C04E' : '#FFFDF8'
    ctx.beginPath()
    ctx.moveTo(x, y - q)
    ctx.quadraticCurveTo(x, y, x + q, y)
    ctx.quadraticCurveTo(x, y, x, y + q)
    ctx.quadraticCurveTo(x, y, x - q, y)
    ctx.quadraticCurveTo(x, y, x, y - q)
    ctx.fill()
  }
}

/** Merket plass der det neste kommer, når spilleren vurderer å bygge. */
export function drawNextSpot(ctx: Ctx, v: View, plan: FloorPlan, it: GardenItem, time: number): void {
  const x = it.x + (it.w ?? 0) / 2
  const y = plan.h + it.y + (it.kind === 'bed' ? 0.2 : 0)
  const [sx, sy] = P(v, x, y, 0)
  const r = Math.max(SHADOW[it.kind] ?? 0.4, 0.38) * v.tw * (1.05 + Math.sin(time * 3) * 0.04)
  ctx.save()
  ctx.setLineDash([v.tw * 0.16, v.tw * 0.11])
  ctx.lineDashOffset = -time * v.tw * 0.18
  ctx.lineWidth = Math.max(1.6, v.tw * 0.05)
  ctx.strokeStyle = '#FFFDF8'
  ctx.fillStyle = 'rgba(224,166,60,0.28)'
  if (it.w) poly(ctx, quad(v, it.x, y - 0.4, it.w, 0.8, 0.002), 'rgba(224,166,60,0.28)', '#FFFDF8', Math.max(1.6, v.tw * 0.05))
  else {
    ctx.beginPath()
    ctx.ellipse(sx, sy, r, r / 2, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
  }
  ctx.restore()
  // En pil som dupper over plassen
  const s = Math.max(9, v.tw * 0.2)
  const py = sy - s * 1.4 - Math.abs(Math.sin(time * 2.6)) * s * 0.7
  ctx.beginPath()
  ctx.moveTo(sx - s * 0.8, py - s)
  ctx.lineTo(sx + s * 0.8, py - s)
  ctx.lineTo(sx, py + s * 0.25)
  ctx.closePath()
  ctx.fillStyle = '#E0A63C'
  ctx.strokeStyle = '#FFFDF8'
  ctx.lineWidth = Math.max(1.5, s * 0.16)
  ctx.lineJoin = 'round'
  ctx.stroke()
  ctx.fill()
}
