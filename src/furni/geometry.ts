import { TILE, type FurniDef, type Rot, type V2, type V3 } from './types'

/** Hvordan et møbel snus og legges ut i et rom. Ren geometri, uten tegning. */

/** Fotavtrykket i ruter etter rotasjon. */
export const footprintOf = (def: FurniDef, rot: Rot): V2 => (rot % 2 === 0 ? def.size : [def.size[1], def.size[0]])

/** Fra oppskriftens egne mål til verden, for et møbel med hjørnet i (ox, oy). */
export function placer(def: FurniDef, ox: number, oy: number, rot: Rot) {
  const W = def.size[0] * TILE
  const D = def.size[1] * TILE
  const pt = (x: number, y: number): V2 =>
    rot === 0 ? [ox + x, oy + y] : rot === 1 ? [ox + D - y, oy + x] : rot === 2 ? [ox + W - x, oy + D - y] : [ox + y, oy + W - x]
  const dir = (dx: number, dy: number): V2 => (rot === 0 ? [dx, dy] : rot === 1 ? [-dy, dx] : rot === 2 ? [-dx, -dy] : [dy, -dx])
  return { pt, dir }
}

/** Hvor en figur sitter på møbelet, i verdenskoordinater. */
export function sitPoint(def: FurniDef, ox: number, oy: number, rot: Rot): V3 | null {
  if (!def.sit) return null
  const [x, y] = placer(def, ox, oy, rot).pt(def.sit.at[0], def.sit.at[1])
  return [x, y, def.sit.z]
}

/** Hvor en figur ligger, og hvilken vei hodet peker. */
export function liePoint(def: FurniDef, ox: number, oy: number, rot: Rot): { at: V3; head: V2 } | null {
  if (!def.lie) return null
  const p = placer(def, ox, oy, rot)
  const [x, y] = p.pt(def.lie.at[0], def.lie.at[1])
  return { at: [x, y, def.lie.z], head: p.dir(def.lie.head[0], def.lie.head[1]) }
}
