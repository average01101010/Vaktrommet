import { applyLighting, drawPendants } from '../plan/drawPlan'
import { box, C, drawPicture, drawWindow, onFloor, onPlaneX, onPlaneY, P, planks, poly, quad, roundRect, Scene, T, WALL_H, type Ctx } from '../plan/planKit'
import { drawFigure, type FigureStyle } from '../scene/character'
import { lighting } from '../scene/draw'
import type { View } from '../scene/iso'
import { emitFurni, footprintOf, LIFT } from './render'
import type { RoomResident } from './resident'
import { tilesOf, type Defs, type RoomShape } from './room'
import { TILE, type FurniDef, type Placement, type Rot, type V2 } from './types'

/**
 * Tegner prøverommet: et diorama med to bakvegger, rutenettet på gulvet,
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
  defs: Defs
  placements: Placement[]
  held: HeldFurni | null
  editing: boolean
  resident: RoomResident | null
  minuteOfDay: number
  time: number
}

const zc = (z: number) => (WALL_H - z) * 100

/** Utsnittet som viser hele rommet midt i bildet. */
export function roomView(room: RoomShape, width: number, height: number): View {
  const W = room.cols * TILE
  const D = room.rows * TILE
  const wallPx = (WALL_H + 0.45) * 0.56
  const tw = Math.min((width - 12) / ((W + D) / 2 + 0.35), (height - 10) / ((W + D) / 4 + wallPx + 0.4))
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

export const RESIDENT_STYLE: FigureStyle = {
  top: '#8E6F8B',
  inner: '#F1E9DA',
  trousers: '#6B6470',
  skin: '#EDC3A2',
  hair: '#D9D6D0',
  hairStyle: 3,
  accessory: 1,
  staff: false,
  garment: 'cardigan',
  shoes: '#7A6652',
  elderly: true,
}

function drawShell(sc: Scene, st: RoomDrawState): void {
  const { ctx, v } = sc
  const { room } = st
  const W = room.cols * TILE
  const D = room.rows * TILE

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

  box(ctx, v, 0, 0, -0.2, W, D, 0.2, { top: '#D9B98C', left: '#A9824F', right: '#93703F' })
  sc.floor(0, 0, W, D, planks())

  if (st.editing) {
    // Rutenettet vises bare mens man møblerer
    onFloor(ctx, v, 0.004, () => {
      ctx.strokeStyle = 'rgba(30,77,64,0.22)'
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
  // Dørmatta markerer ruta som må stå fri
  onFloor(ctx, v, 0.005, () => {
    const [dx, dy] = room.door
    ctx.fillStyle = '#8E7B63'
    roundRect(ctx, dx * TILE * 100 + 6, dy * TILE * 100 + 9, 44, 52, 6)
    ctx.fill()
    ctx.strokeStyle = 'rgba(40,30,20,0.3)'
    ctx.lineWidth = 3
    for (let i = 0; i < 3; i++) {
      ctx.beginPath()
      ctx.moveTo(dx * TILE * 100 + 17 + i * 11, dy * TILE * 100 + 15)
      ctx.lineTo(dx * TILE * 100 + 17 + i * 11, dy * TILE * 100 + 55)
      ctx.stroke()
    }
  })

  // Bakveggene, med tykkelse
  box(ctx, v, -T, -T, 0, W + T, T, WALL_H, { top: C.wallTop, left: C.wall, right: '#D2C6B0' })
  box(ctx, v, -T, -T, 0, T, D + T, WALL_H, { top: C.wallTop, left: '#D2C6B0', right: C.wallSide })
  onPlaneY(ctx, v, 0, WALL_H, () => {
    const gr = ctx.createLinearGradient(0, 0, 0, WALL_H * 100)
    gr.addColorStop(0, 'rgba(120,96,60,0.12)')
    gr.addColorStop(0.5, 'rgba(120,96,60,0)')
    ctx.fillStyle = gr
    ctx.fillRect(0, 0, W * 100, WALL_H * 100)
    ctx.fillStyle = '#C6B79C'
    ctx.fillRect(0, zc(0.11), W * 100, 11)
    drawWindow(ctx, sc.L, sc.time, 95, zc(1.95), 110, 100, '#E7C9AE')
    drawPicture(ctx, 232, zc(1.72), 30, 36, 2)
  })
  box(ctx, v, 0.85, 0, 0.9, 1.3, 0.12, 0.05, { top: C.white, left: '#E6DFD0', right: '#EFE8DA' })
  onPlaneX(ctx, v, 0, WALL_H, () => {
    const gr = ctx.createLinearGradient(0, 0, 0, WALL_H * 100)
    gr.addColorStop(0, 'rgba(100,80,50,0.14)')
    gr.addColorStop(0.6, 'rgba(100,80,50,0.02)')
    ctx.fillStyle = gr
    ctx.fillRect(0, 0, D * 100, WALL_H * 100)
    ctx.fillStyle = '#B9AA8E'
    ctx.fillRect(0, zc(0.11), D * 100, 11)
    // Døra ut til korridoren
    const y0 = room.door[1] * TILE * 100 - 8
    ctx.fillStyle = C.white
    ctx.fillRect(y0 - 7, zc(2.02), 100, 202)
    ctx.fillStyle = '#C99D6B'
    ctx.fillRect(y0, zc(1.95), 86, 195)
    ctx.strokeStyle = 'rgba(90,55,25,0.3)'
    ctx.lineWidth = 2.5
    ctx.strokeRect(y0 + 9, zc(1.86), 68, 84)
    ctx.strokeRect(y0 + 9, zc(0.92), 68, 80)
    ctx.fillStyle = '#E9C46A'
    ctx.fillRect(y0 + 70, zc(1.05), 8, 22)
    drawPicture(ctx, 120, zc(1.7), 46, 34, 0)
    drawPicture(ctx, 186, zc(1.62), 26, 32, 1)
  })
}

function highlightTiles(sc: Scene, tiles: V2[], fill: string, stroke: string): void {
  for (const [x, y] of tiles) {
    poly(sc.ctx, quad(sc.v, x * TILE + 0.03, y * TILE + 0.03, TILE - 0.06, TILE - 0.06, 0.006), fill, stroke, Math.max(1.5, sc.v.tw * 0.035))
  }
}

function addResident(sc: Scene, r: RoomResident, time: number): void {
  const { ctx, v } = sc
  if (r.pose === 'ligger') {
    const hx = r.x + r.head[0] * 0.78
    const hy = r.y + r.head[1] * 0.78
    sc.add(hx + hy + 0.3 + r.z * LIFT, () => {
      const [sx, sy] = P(v, hx, hy, r.z + 0.06)
      ctx.beginPath()
      ctx.arc(sx, sy - v.tw * 0.035, v.tw * 0.125, 0, Math.PI * 2)
      ctx.fillStyle = RESIDENT_STYLE.hair
      ctx.fill()
      ctx.beginPath()
      ctx.arc(sx + v.tw * 0.015, sy + v.tw * 0.02, v.tw * 0.105, 0, Math.PI * 2)
      ctx.fillStyle = RESIDENT_STYLE.skin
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
    drawFigure(ctx, v, RESIDENT_STYLE, {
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
      hurry: 0,
      carry: null,
      aid: null,
      anim: null,
    })
  })
}

export function drawRoom(ctx: Ctx, width: number, height: number, dpr: number, st: RoomDrawState, light: HTMLCanvasElement, lctx: Ctx): View {
  const v = roomView(st.room, width, height)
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
  if (r) addResident(sc, r, st.time)

  // Taklyset er dempet om kvelden, så lampene man setter ut faktisk betyr noe.
  sc.pendants.push({ x: (st.room.cols * TILE) / 2, y: (st.room.rows * TILE) / 2, on: 0.3 })
  sc.flush()
  drawPendants(sc)
  applyLighting(sc, light, lctx)
  return v
}
