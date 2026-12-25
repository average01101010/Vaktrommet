import { applyLighting } from '../plan/drawPlan'
import { FLOOR_BY_ID, WALL_BY_ID, type FloorId, type WallId } from '@/furni/surfaces'
import { BATH, drawBath } from '../plan/bath'
import { box, C, darken, drawPicture, drawWindow, onFloor, onPlaneX, onPlaneY, P, poly, quad, roundRect, Scene, T, WALL_H, type Ctx } from '../plan/planKit'
import { drawCat } from '../scene/cat'
import { drawFigure, type FigureStyle } from '../scene/character'
import { lighting } from '../scene/draw'
import type { View } from '../scene/iso'
import { footprintOf } from '@/furni/geometry'
import { emitFurni, LIFT } from './render'
import { surfaceDeco } from './surfaces'
import type { RoomResident } from './resident'
import { tilesOf, type Defs, type RoomShape } from '@/furni/grid'
import type { CatState } from '@/types'
import { TILE, type FurniDef, type Placement, type Rot, type V2 } from '@/furni/types'

/**
 * Tegner ett beboerrom på nært hold: et diorama med to bakvegger, badet, rutenettet på gulvet,
 * møblene som står der, møbelet man holder, og beboeren.
 */
export interface HeldFurni {
  id: string
  x: number
  y: number
  rot: Rot
  valid: boolean
  /** Satt når man har løftet opp et møbel som allerede stod i rommet. */
  uid?: number
}

export interface RoomDrawState {
  room: RoomShape
  /** Romnummeret avgjør hvilken side av korridoren rommet ligger på. */
  bed: number
  wall: WallId
  floor: FloorId
  defs: Defs
  placements: Placement[]
  held: HeldFurni | null
  editing: boolean
  resident: RoomResident | null
  style: FigureStyle
  /** Spilleren selv, når hun er på rommet. */
  me?: { figure: RoomResident; style: FigureStyle } | null
  /** En av de andre hovedpersonene på besøk. */
  guest?: { figure: RoomResident; style: FigureStyle } | null
  cat?: { figure: RoomResident; cat: Pick<CatState, 'coat' | 'collar'>; happy?: boolean } | null
  /** Hvem hjertene stiger fra, når det ikke er beboeren. */
  joyAt?: RoomResident
  /** Zoomer inn på et punkt i rommet: `k` er forstørrelsen, `at` hvor på skjermen (0–1). */
  focus?: { x: number; y: number; z: number; k: number; at: V2 }
  /** Beboeren koser seg og lukker øynene. */
  happy?: boolean
  /** Fyret på Skarvøya svarer om natta. */
  beacon: boolean
  /** Sekunder siden noen begynte å signalisere med lampa: på og av tre ganger. */
  signal: number | null
  /** Uåpnede flytteesker ved døra. */
  boxes: number
  /** Sekunder siden noe gjorde beboeren glad, ellers `null`. */
  joy: number | null
  minuteOfDay: number
  time: number
}

const zc = (z: number) => (WALL_H - z) * 100

/** Utsnittet som viser hele rommet midt i bildet. */
export function roomView(room: RoomShape, width: number, height: number): View {
  const W = room.cols * TILE
  const D = room.rows * TILE
  const wallPx = (WALL_H + 0.45) * 0.56
  const tw = Math.max(1, Math.min((width - 12) / ((W + D) / 2 + 0.35), (height - 10) / ((W + D) / 4 + wallPx + 0.4)))
  const total = ((W + D) / 4 + wallPx + 0.4) * tw
  return {
    tw,
    th: tw / 2,
    zh: tw * 0.56,
    s: tw / 50,
    ox: width / 2 - ((W - D) * tw) / 4,
    oy: (height - total) / 2 + wallPx * tw,
    width,
    height,
  }
}

/** Skjermpunkt → punkt på gulvet, i enheter. */
export function floorPoint(v: View, sx: number, sy: number): V2 {
  const a = (sx - v.ox) / (v.tw / 2)
  const b = (sy - v.oy) / (v.th / 2)
  return [(a + b) / 2, (b - a) / 2]
}

/** Omsluttende rektangel på skjermen for en kloss på gulvet. */
export function screenBox(v: View, x: number, y: number, w: number, d: number, h: number): [number, number, number, number] {
  const pts = [P(v, x, y, 0), P(v, x + w, y, 0), P(v, x, y + d, 0), P(v, x + w, y + d, 0), P(v, x, y, h), P(v, x + w, y, h), P(v, x, y + d, h), P(v, x + w, y + d, h)]
  const xs = pts.map((p) => p[0])
  const ys = pts.map((p) => p[1])
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]
}

/** Hvor stor del av `b` som dekkes av `a` (0–1). */
const covers = (a: number[], b: number[]): number => {
  const w = Math.min(a[2], b[2]) - Math.max(a[0], b[0])
  const h = Math.min(a[3], b[3]) - Math.max(a[1], b[1])
  return w <= 0 || h <= 0 ? 0 : (w * h) / ((b[2] - b[0]) * (b[3] - b[1]) || 1)
}

/** Halve bredden av døråpningen, og hvor den er midt på veggen mot korridoren. */
const DOOR_HALF = 0.475
const doorCenter = (room: RoomShape): number => ((room.clear ?? [room.door]).reduce((n, t) => n + t[0] + 0.5, 0) / (room.clear?.length ?? 1)) * TILE

function drawShell(sc: Scene, st: RoomDrawState): void {
  const { ctx, v } = sc
  const { room } = st
  const W = room.cols * TILE
  const D = room.rows * TILE
  const north = st.bed % 2 === 1
  const wallDeco = surfaceDeco(WALL_BY_ID[st.wall])

  // Myk skygge under dioramaet
  const [cx, cy] = P(v, W / 2, D / 2, -0.3)
  const r = v.tw * (W + D) * 0.42
  const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r)
  g.addColorStop(0, 'rgba(28,37,38,0.2)')
  g.addColorStop(1, 'rgba(28,37,38,0)')
  ctx.save()
  ctx.translate(cx, cy + v.tw * 0.5)
  ctx.scale(1, 0.5)
  ctx.translate(-cx, -cy)
  ctx.fillStyle = g
  ctx.fillRect(cx - r, cy - r, r * 2, r * 2)
  ctx.restore()

  const base = FLOOR_BY_ID[st.floor].base
  box(ctx, v, 0, 0, -0.2, W, D, 0.2, { top: base, left: darken(base, 0.3), right: darken(base, 0.42) })
  sc.floor(0, 0, W, D, surfaceDeco(FLOOR_BY_ID[st.floor]))

  if (st.editing) {
    // Rutenettet vises bare mens man møblerer
    onFloor(ctx, v, 0.004, () => {
      ctx.strokeStyle = 'rgba(30,77,64,0.24)'
      ctx.lineWidth = 2
      ctx.beginPath()
      for (let i = 1; i < room.cols; i++) {
        ctx.moveTo(i * TILE * 100, 0)
        ctx.lineTo(i * TILE * 100, D * 100)
      }
      for (let j = 1; j < room.rows; j++) {
        ctx.moveTo(0, j * TILE * 100)
        ctx.lineTo(W * 100, j * TILE * 100)
      }
      ctx.stroke()
    })
  }

  // Dørmatta ligger der det må være fritt
  const mid = doorCenter(room)
  onFloor(ctx, v, 0.005, () => {
    const x = mid * 100 - 44
    const y = north ? D * 100 - 54 : 10
    ctx.fillStyle = '#8E7B63'
    roundRect(ctx, x, y, 88, 44, 6)
    ctx.fill()
    ctx.strokeStyle = 'rgba(40,30,20,0.3)'
    ctx.lineWidth = 3
    for (let i = 0; i < 4; i++) {
      ctx.beginPath()
      ctx.moveTo(x + 9, y + 9 + i * 9)
      ctx.lineTo(x + 79, y + 9 + i * 9)
      ctx.stroke()
    }
  })

  // Bakveggene, med tykkelse og veggen spilleren har valgt
  box(ctx, v, -T, -T, 0, W + T, T, WALL_H, { top: C.wallTop, left: C.wall, right: '#D2C6B0' })
  box(ctx, v, -T, -T, 0, T, D + T, WALL_H, { top: C.wallTop, left: '#D2C6B0', right: C.wallSide })
  const shadeWall = (w: number, dark: number) => {
    const gr = ctx.createLinearGradient(0, 0, 0, WALL_H * 100)
    gr.addColorStop(0, `rgba(90,70,40,${0.12 + dark})`)
    gr.addColorStop(0.55, `rgba(90,70,40,${dark})`)
    ctx.fillStyle = gr
    ctx.fillRect(0, 0, w, WALL_H * 100)
    ctx.fillStyle = dark ? '#E4DCCB' : '#F1EBDD'
    ctx.fillRect(0, zc(0.13), w, 13)
    ctx.fillStyle = 'rgba(90,70,40,0.25)'
    ctx.fillRect(0, zc(0.13), w, 2)
  }
  const clipped = (w: number, fn: () => void) => {
    ctx.save()
    ctx.beginPath()
    ctx.rect(0, 0, w, WALL_H * 100)
    ctx.clip()
    fn()
    ctx.restore()
  }
  onPlaneY(ctx, v, 0, WALL_H, () => {
    clipped(W * 100, () => wallDeco(ctx, W * 100, WALL_H * 100))
    shadeWall(W * 100, 0)
    if (north) drawWindow(ctx, sc.L, sc.time, 20, zc(1.95), 105, 100, '#E7C9AE', { fjord: true, beacon: st.beacon })
    else {
      // Døra ut til korridoren
      const x = (mid - DOOR_HALF) * 100
      ctx.fillStyle = C.white
      ctx.fillRect(x - 8, zc(2.03), DOOR_HALF * 200 + 16, 203)
      ctx.fillStyle = '#C99D6B'
      ctx.fillRect(x, zc(1.95), DOOR_HALF * 200, 195)
      ctx.strokeStyle = 'rgba(90,55,25,0.3)'
      ctx.lineWidth = 2.5
      ctx.strokeRect(x + 11, zc(1.86), DOOR_HALF * 200 - 22, 84)
      ctx.strokeRect(x + 11, zc(0.92), DOOR_HALF * 200 - 22, 78)
      ctx.fillStyle = '#E9C46A'
      ctx.fillRect(x + DOOR_HALF * 200 - 13, zc(1.05), 8, 22)
    }
  })
  if (north) box(ctx, v, 0.1, 0, 0.9, 1.25, 0.12, 0.05, { top: C.white, left: '#E6DFD0', right: '#EFE8DA' })
  onPlaneX(ctx, v, 0, WALL_H, () => {
    clipped(D * 100, () => wallDeco(ctx, D * 100, WALL_H * 100))
    shadeWall(D * 100, 0.07)
    drawPicture(ctx, 250, zc(1.72), 48, 36, st.bed)
    drawPicture(ctx, 318, zc(1.62), 27, 33, st.bed + 1)
  })

  drawBath(sc, W - BATH, north ? 0 : D - BATH, north, st.bed % 2 ? '#C9A0A8' : '#8FB3A2')
  for (const deco of sc.wallDecor) deco()
  sc.wallDecor.length = 0

  // Veggene foran er skåret helt ned; på nordrom er det en åpning der døra er
  const low = 0.16
  const color = WALL_BY_ID[st.wall].base
  sc.box(W - 0.05, 0, 0, 0.05, D, low, color, { bias: 0.02 })
  if (north) {
    sc.box(0, D - 0.05, 0, mid - DOOR_HALF, 0.05, low, color, { bias: 0.02 })
    sc.box(mid + DOOR_HALF, D - 0.05, 0, W - mid - DOOR_HALF, 0.05, low, color, { bias: 0.02 })
  } else sc.box(0, D - 0.05, 0, W, 0.05, low, color, { bias: 0.02 })
}

/** Flytteeske. Et rekvisitt i historien, ikke et møbel man eier. */
const eske = (w: number, h: number, tape: string): FurniDef => ({
  id: 'rekvisitt.eske',
  name: 'Eske',
  family: 'felles',
  kind: 'pynt',
  size: [1, 1],
  height: h,
  palette: { card: '#C9A06C', tape },
  parts: [
    { t: 'box', at: [0, 0, 0], size: [w, w * 0.8, h], color: '$card', front: { k: 'panel', margin: 5, line: 'rgba(90,60,25,0.25)' }, right: { k: 'panel', margin: 5, line: 'rgba(90,60,25,0.25)' } },
    { t: 'box', at: [w / 2 - 0.035, 0, h], size: [0.07, w * 0.8, 0.004], color: '$tape', bias: 0.01 },
    { t: 'box', at: [w / 2 - 0.035, w * 0.8, h - 0.12], size: [0.07, 0.004, 0.12], color: '$tape', bias: 0.02 },
  ],
})
const ESKER: [def: FurniDef, dx: number, dy: number][] = [
  [eske(0.62, 0.46, '#E8D9BD'), 0, 0],
  [eske(0.5, 0.36, '#C2566A'), 0.08, 0.62],
  [eske(0.4, 0.28, '#E8D9BD'), 0.66, 0.36],
]

function highlightTiles(sc: Scene, tiles: V2[], fill: string, stroke: string): void {
  for (const [x, y] of tiles) {
    poly(sc.ctx, quad(sc.v, x * TILE + 0.03, y * TILE + 0.03, TILE - 0.06, TILE - 0.06, 0.006), fill, stroke, Math.max(1.5, sc.v.tw * 0.035))
  }
}

function addResident(sc: Scene, r: RoomResident, style: FigureStyle, time: number, happy = false): void {
  const { ctx, v } = sc
  if (r.pose === 'ligger') {
    const hx = r.x + r.head[0] * 0.78
    const hy = r.y + r.head[1] * 0.78
    sc.add(hx + hy + 0.3 + r.z * LIFT, () => {
      const [sx, sy] = P(v, hx, hy, r.z + 0.06)
      ctx.beginPath()
      ctx.arc(sx, sy - v.tw * 0.035, v.tw * 0.125, 0, Math.PI * 2)
      ctx.fillStyle = style.hair
      ctx.fill()
      ctx.beginPath()
      ctx.arc(sx + v.tw * 0.015, sy + v.tw * 0.02, v.tw * 0.105, 0, Math.PI * 2)
      ctx.fillStyle = style.skin
      ctx.fill()
    })
    return
  }
  const sitting = r.pose === 'sitter'
  sc.add(r.x + r.y + r.z * LIFT + (sitting ? 0.06 : 0.03), () => {
    const [sx, sy] = P(v, r.x, r.y, r.z)
    if (!sitting) {
      ctx.beginPath()
      ctx.ellipse(sx, sy, v.tw * 0.2, v.tw * 0.09, 0, 0, Math.PI * 2)
      ctx.fillStyle = 'rgba(28,37,38,0.18)'
      ctx.fill()
    }
    drawFigure(ctx, v, style, {
      sx,
      sy,
      flip: r.flip,
      away: false,
      sitting,
      walking: r.pose === 'gaar',
      phase: r.phase,
      time,
      alpha: 1,
      tired: false,
      happy,
      hurry: 0,
      carry: null,
      aid: null,
      anim: null,
    })
  })
}

/** Katten finner seg til rette der det er mykt. */
function addCat(sc: Scene, r: RoomResident, cat: Pick<CatState, 'coat' | 'collar'>, time: number, happy = false): void {
  const { ctx, v } = sc
  const lying = r.pose === 'ligger'
  const asleep = lying || r.pose === 'sitter'
  // I senga legger den seg i fotenden
  const x = r.x - (lying ? r.head[0] * 0.5 : 0)
  const y = r.y - (lying ? r.head[1] * 0.5 : 0)
  sc.add(x + y + r.z * LIFT + (asleep ? 0.32 : 0.02), () => {
    const [sx, sy] = P(v, x, y, r.z)
    drawCat(ctx, v.s, cat, { sx, sy, flip: r.flip, walking: r.pose === 'gaar', asleep, phase: r.phase, time, happy })
  })
}

/** Små hjerter som stiger opp når beboeren blir glad. */
function drawJoy(ctx: Ctx, v: View, r: RoomResident, t: number): void {
  const lying = r.pose === 'ligger'
  const [x, y] = P(v, r.x + (lying ? r.head[0] * 0.78 : 0), r.y + (lying ? r.head[1] * 0.78 : 0), r.z + (lying ? 0.35 : 1.35))
  for (let i = 0; i < 7; i++) {
    const age = t - i * 0.45
    if (age < 0 || age > 2.6) continue
    const k = age / 2.6
    const s = v.tw * (0.09 + 0.05 * (i % 3)) * Math.min(1, age * 5)
    const px = x + Math.sin(age * 2.4 + i * 2) * v.tw * 0.14 + ((i % 3) - 1) * v.tw * 0.18
    const py = y - k * v.tw * 1.1
    ctx.globalAlpha = Math.min(1, (1 - k) * 1.6)
    ctx.fillStyle = ['#D9534F', '#E9897A', '#E9C46A'][i % 3]
    ctx.beginPath()
    ctx.moveTo(px, py + s * 0.8)
    ctx.bezierCurveTo(px - s * 1.5, py - s * 0.25, px - s * 0.65, py - s * 1.25, px, py - s * 0.4)
    ctx.bezierCurveTo(px + s * 0.65, py - s * 1.25, px + s * 1.5, py - s * 0.25, px, py + s * 0.8)
    ctx.fill()
  }
  ctx.globalAlpha = 1
}

export function drawRoom(ctx: Ctx, width: number, height: number, dpr: number, st: RoomDrawState, light: HTMLCanvasElement, lctx: Ctx): View {
  const v = roomView(st.room, width, height)
  if (st.focus && st.focus.k > 1) {
    const f = st.focus
    const from = P(v, f.x, f.y, f.z)
    Object.assign(v, { tw: v.tw * f.k, th: v.th * f.k, zh: v.zh * f.k, s: v.s * f.k })
    const [px, py] = P(v, f.x, f.y, f.z)
    // Punktet glir fra der det er, til der det skal ligge på skjermen.
    const t = Math.min(1, f.k - 1)
    v.ox += from[0] + (f.at[0] * width - from[0]) * t - px
    v.oy += from[1] + (f.at[1] * height - from[1]) * t - py
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.clearRect(0, 0, width, height)
  ctx.lineJoin = 'round'
  const sc = new Scene(ctx, v, st.time, lighting(st.minuteOfDay))
  drawShell(sc, st)

  const held = st.held
  const heldDef = held ? st.defs[held.id] : null
  if (held && heldDef) {
    const ok = held.valid
    highlightTiles(sc, tilesOf(heldDef, held.x, held.y, held.rot), ok ? 'rgba(79,174,123,0.35)' : 'rgba(226,71,60,0.38)', ok ? '#2E8B62' : '#C2453B')
  }

  // Innsyn: høye møbler som står foran beboeren eller møbelet man holder, blir gjennomsiktige.
  const watch: { depth: number; box: number[] }[] = []
  const r = st.resident
  if (r) {
    const [sx, sy] = P(v, r.x, r.y, r.z)
    watch.push({ depth: r.x + r.y, box: [sx - v.tw * 0.3, sy - v.tw * 0.95, sx + v.tw * 0.3, sy + v.tw * 0.05] })
  }
  if (held && heldDef) {
    const [fw, fd] = footprintOf(heldDef, held.rot)
    watch.push({ depth: (held.x + fw / 2 + held.y + fd / 2) * TILE, box: screenBox(v, held.x * TILE, held.y * TILE, fw * TILE, fd * TILE, Math.max(0.3, heldDef.height)) })
  }

  for (const p of st.placements) {
    if (held?.uid === p.uid) continue
    const def: FurniDef | undefined = st.defs[p.id]
    if (!def) continue
    const [fw, fd] = footprintOf(def, p.rot)
    let alpha = 1
    if (def.height >= 0.9) {
      const depth = (p.x + fw / 2 + p.y + fd / 2) * TILE
      const mine = screenBox(v, p.x * TILE, p.y * TILE, fw * TILE, fd * TILE, def.height)
      if (watch.some((w) => depth > w.depth + 0.15 && covers(mine, w.box) > 0.3)) alpha = 0.38
    }
    emitFurni(sc, def, p.x * TILE, p.y * TILE, p.rot, { alpha })
  }
  if (held && heldDef) emitFurni(sc, heldDef, held.x * TILE, held.y * TILE, held.rot, { alpha: 0.82 })
  if (r) addResident(sc, r, st.style, st.time, st.happy)
  if (st.me) addResident(sc, st.me.figure, st.me.style, st.time)
  if (st.guest) addResident(sc, st.guest.figure, st.guest.style, st.time)
  if (st.cat) addCat(sc, st.cat.figure, st.cat.cat, st.time, st.cat.happy)
  // Eskene står innenfor døra til de er pakket ut
  const [bx, by] = st.bed % 2 === 1 ? [2 * TILE + 0.02, 4 * TILE - 0.3] : [2 * TILE, TILE * 0.4]
  for (const [def, dx, dy] of ESKER.slice(0, st.boxes)) emitFurni(sc, def, bx + dx, by + dy, 0)

  if (st.signal !== null && st.signal < 4.2) {
    const on = [0.3, 1.6, 2.9].some((t) => st.signal! > t && st.signal! < t + 0.8)
    for (const lamp of sc.lamps) lamp.power *= on ? 1.25 : 0.06
  }

  // Taklyset er dempet om kvelden, så lampene man setter ut faktisk betyr noe.
  // Selve lampa tegnes ikke: på nært hold ville den hengt foran ansiktet til folk.
  sc.pendants.push({ x: (st.room.cols * TILE) / 2, y: (st.room.rows * TILE) / 2, on: 0.3 })
  sc.flush()
  applyLighting(sc, light, lctx)
  const glad = st.joyAt ?? r
  if (glad && st.joy !== null) drawJoy(ctx, v, glad, st.joy)
  return v
}
