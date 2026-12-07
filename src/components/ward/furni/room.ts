import { footprintOf, placer } from './render'
import type { FurniDef, Placement, Rot, V2 } from './types'

/**
 * Rutenettet i et rom: hva som står hvor, om et møbel får plass, hvor en
 * figur kan gå, og om rommet fortsatt virker. Alt her er rene funksjoner
 * uten tegning, så reglene kan testes for seg.
 */
export interface RoomShape {
  cols: number
  rows: number
  /** Ruta innenfor døra. Den må alltid stå fri. */
  door: V2
}

/** Prøverommet: fire ruter bredt og seks dypt, med døra i vestveggen. */
export const PROTO_ROOM: RoomShape = { cols: 4, rows: 6, door: [0, 4] }

export type Defs = Record<string, FurniDef>

const key = (x: number, y: number) => `${x},${y}`

/** Rutene et møbel dekker. */
export function tilesOf(def: FurniDef, x: number, y: number, rot: Rot): V2[] {
  const [w, d] = footprintOf(def, rot)
  const out: V2[] = []
  for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) out.push([x + i, y + j])
  return out
}

/** Rutene som er opptatt av møbler man ikke kan gå gjennom (tepper teller ikke). */
export function blockedTiles(placements: Placement[], defs: Defs, skipUid?: number): Map<string, number> {
  const blocked = new Map<string, number>()
  for (const p of placements) {
    const def = defs[p.id]
    if (!def || def.layer === 'gulv' || p.uid === skipUid) continue
    for (const [x, y] of tilesOf(def, p.x, p.y, p.rot)) blocked.set(key(x, y), p.uid)
  }
  return blocked
}

/** Får møbelet plass her? Det må ligge innenfor veggene, ikke sperre døra og ikke overlappe noe i samme lag. */
export function canPlace(room: RoomShape, def: FurniDef, x: number, y: number, rot: Rot, placements: Placement[], defs: Defs, skipUid?: number): boolean {
  const [w, d] = footprintOf(def, rot)
  if (x < 0 || y < 0 || x + w > room.cols || y + d > room.rows) return false
  const mine = tilesOf(def, x, y, rot)
  const rug = def.layer === 'gulv'
  if (!rug && mine.some(([tx, ty]) => tx === room.door[0] && ty === room.door[1])) return false
  const taken = new Set<string>()
  for (const p of placements) {
    const other = defs[p.id]
    if (!other || p.uid === skipUid || (other.layer === 'gulv') !== rug) continue
    for (const [tx, ty] of tilesOf(other, p.x, p.y, p.rot)) taken.add(key(tx, ty))
  }
  return !mine.some(([tx, ty]) => taken.has(key(tx, ty)))
}

/** Første ledige plass for et nytt møbel, forfra og bakover, i den rotasjonen som passer. */
export function firstFreeSpot(room: RoomShape, def: FurniDef, placements: Placement[], defs: Defs): { x: number; y: number; rot: Rot } | null {
  for (const rot of [0, 1, 2, 3] as Rot[]) {
    for (let y = room.rows - 1; y >= 0; y--) for (let x = room.cols - 1; x >= 0; x--) if (canPlace(room, def, x, y, rot, placements, defs)) return { x, y, rot }
  }
  return null
}

const STEPS: V2[] = [[0, 1], [1, 0], [0, -1], [-1, 0]]

/** Korteste vei mellom to ruter, eller `null` om det ikke finnes noen. Veien inkluderer målet, ikke starten. */
export function findPath(room: RoomShape, blocked: Map<string, number>, from: V2, to: V2): V2[] | null {
  if (from[0] === to[0] && from[1] === to[1]) return []
  const inside = (x: number, y: number) => x >= 0 && y >= 0 && x < room.cols && y < room.rows
  if (!inside(to[0], to[1]) || blocked.has(key(to[0], to[1]))) return null
  const prev = new Map<string, V2 | null>([[key(from[0], from[1]), null]])
  const queue: V2[] = [from]
  while (queue.length) {
    const [x, y] = queue.shift()!
    for (const [dx, dy] of STEPS) {
      const nx = x + dx
      const ny = y + dy
      const k = key(nx, ny)
      if (!inside(nx, ny) || blocked.has(k) || prev.has(k)) continue
      prev.set(k, [x, y])
      if (nx === to[0] && ny === to[1]) {
        const path: V2[] = [[nx, ny]]
        let at: V2 | null = [x, y]
        while (at && !(at[0] === from[0] && at[1] === from[1])) {
          path.unshift(at)
          at = prev.get(key(at[0], at[1])) ?? null
        }
        return path
      }
      queue.push([nx, ny])
    }
  }
  return null
}

/** Alle ruter man kan gå til fra en startrute. */
export function reachable(room: RoomShape, blocked: Map<string, number>, from: V2): Set<string> {
  const seen = new Set<string>()
  if (blocked.has(key(from[0], from[1]))) return seen
  seen.add(key(from[0], from[1]))
  const queue: V2[] = [from]
  while (queue.length) {
    const [x, y] = queue.shift()!
    for (const [dx, dy] of STEPS) {
      const nx = x + dx
      const ny = y + dy
      const k = key(nx, ny)
      if (nx < 0 || ny < 0 || nx >= room.cols || ny >= room.rows || blocked.has(k) || seen.has(k)) continue
      seen.add(k)
      queue.push([nx, ny])
    }
  }
  return seen
}

/**
 * Rutene man kan stå i for å bruke et møbel: de ledige naborutene, med
 * forsiden først. En stol settes man i forfra; en seng fra siden.
 */
export function accessTiles(room: RoomShape, def: FurniDef, p: Placement, blocked: Map<string, number>): V2[] {
  const mine = new Set(tilesOf(def, p.x, p.y, p.rot).map(([x, y]) => key(x, y)))
  const [fx, fy] = placer(def, 0, 0, p.rot).dir(0, 1)
  const out: { tile: V2; front: boolean }[] = []
  const seen = new Set<string>()
  for (const [x, y] of tilesOf(def, p.x, p.y, p.rot)) {
    for (const [dx, dy] of STEPS) {
      const nx = x + dx
      const ny = y + dy
      const k = key(nx, ny)
      if (mine.has(k) || seen.has(k) || blocked.has(k) || nx < 0 || ny < 0 || nx >= room.cols || ny >= room.rows) continue
      seen.add(k)
      out.push({ tile: [nx, ny], front: dx === fx && dy === fy })
    }
  }
  return out.sort((a, b) => Number(b.front) - Number(a.front)).map((o) => o.tile)
}

export interface RoomCheck {
  ok: boolean
  /** Det som gjør at rommet ikke virker, i klartekst. */
  problems: string[]
}

/** Et beboerrom virker når det har en seng man kan komme til fra døra. */
export function checkRoom(room: RoomShape, placements: Placement[], defs: Defs): RoomCheck {
  const blocked = blockedTiles(placements, defs)
  const open = reachable(room, blocked, room.door)
  const canReach = (p: Placement) => accessTiles(room, defs[p.id], p, blocked).some(([x, y]) => open.has(key(x, y)))
  const problems: string[] = []
  const beds = placements.filter((p) => defs[p.id]?.kind === 'seng')
  if (beds.length === 0) problems.push('Rommet mangler seng.')
  else if (!beds.some(canReach)) problems.push('Senga kan ikke nås fra døra.')
  const chairs = placements.filter((p) => defs[p.id]?.kind === 'stol')
  if (chairs.length > 0 && !chairs.some(canReach)) problems.push('Ingen kommer fram til stolen.')
  return { ok: problems.length === 0, problems }
}

/** Fjerner møbler som ikke finnes lenger eller ikke får plass, så et lagret rom alltid kan lastes. */
export function sanitize(room: RoomShape, placements: Placement[], defs: Defs): Placement[] {
  const kept: Placement[] = []
  for (const p of placements) {
    const def = defs[p.id]
    if (!def || ![0, 1, 2, 3].includes(p.rot)) continue
    if (canPlace(room, def, p.x, p.y, p.rot, kept, defs)) kept.push(p)
  }
  return kept
}
