import { FURNI } from '@/furni/catalog'
import type { RoomDesign } from '@/furni/designs'
import { liePoint, sitPoint } from '@/furni/geometry'
import { accessTiles, blockedTiles, findPath, reachable, roomShapeFor } from '@/furni/grid'
import { TILE, type V2 } from '@/furni/types'

/**
 * Hvordan figurene på avdelingskartet bruker et innredet beboerrom: hvor
 * senga og stolen er, og hvordan man går mellom møblene. Regnes ut på nytt
 * når spilleren flytter noe.
 */
/** Tingene hovedpersonene selv har med seg. */
const OWN = /^(astrid|halvard|grete)\./

export interface RoomGuide {
  bed: { at: V2; z: number; head: V2 } | null
  chair: { at: V2; z: number } | null
  /** Et sted å stå inne i rommet, helst ved senga. */
  stand: V2
  /** Rutene man går gjennom fra ett punkt til et annet, uten selve målet. */
  walk: (from: V2, to: V2) => V2[]
}

export function roomGuide(bed: number, design: RoomDesign, ox: number, oy: number): RoomGuide {
  const shape = roomShapeFor(bed)
  const blocked = blockedTiles(design.placements, FURNI)
  const open = reachable(shape, blocked, shape.door)
  const center = (t: V2): V2 => [ox + (t[0] + 0.5) * TILE, oy + (t[1] + 0.5) * TILE]
  const access = (uid: number): V2 | null => {
    const p = design.placements.find((q) => q.uid === uid)
    return p ? (accessTiles(shape, FURNI[p.id], p, blocked).find(([x, y]) => open.has(`${x},${y}`)) ?? null) : null
  }
  // Det som kan nås, går foran; ellers brukes møbelet likevel, så beboeren ikke blir borte.
  const best = (kind: 'sit' | 'lie') => {
    const all = design.placements.filter((p) => FURNI[p.id]?.[kind])
    return [...all].sort((a, b) => Number(Boolean(access(b.uid))) - Number(Boolean(access(a.uid))) || Number(OWN.test(b.id)) - Number(OWN.test(a.id)))[0]
  }

  const bedP = best('lie')
  const lie = bedP ? liePoint(FURNI[bedP.id], ox + bedP.x * TILE, oy + bedP.y * TILE, bedP.rot) : null
  const chairP = best('sit')
  const sit = chairP ? sitPoint(FURNI[chairP.id], ox + chairP.x * TILE, oy + chairP.y * TILE, chairP.rot) : null

  const nearest = ([x, y]: V2): V2 => {
    let out: V2 = shape.door
    let dist = Infinity
    for (const key of open) {
      const t = key.split(',').map(Number) as V2
      const [cx, cy] = center(t)
      const d = Math.hypot(cx - x, cy - y)
      if (d < dist) {
        dist = d
        out = t
      }
    }
    return out
  }

  return {
    bed: lie ? { at: [lie.at[0], lie.at[1]], z: lie.at[2], head: lie.head } : null,
    chair: sit ? { at: [sit[0], sit[1]], z: sit[2] } : null,
    stand: center((bedP && access(bedP.uid)) ?? shape.door),
    walk: (from, to) => {
      const a = nearest(from)
      const b = nearest(to)
      const path = findPath(shape, blocked, a, b) ?? []
      return [a, ...path].map(center)
    },
  }
}
