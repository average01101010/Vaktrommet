import { FURNI } from './catalog'
import type { FloorId, WallId } from './surfaces'
import type { Placement, Rot } from './types'

/** Innredningen av ett rom. */
export interface RoomDesign {
  wall: WallId
  floor: FloorId
  placements: Placement[]
}

type Item = [id: string, x: number, y: number, rot?: Rot]
const lay = (items: Item[]): Placement[] => items.map(([id, x, y, rot = 0], i) => ({ uid: i + 1, id, x, y, rot }))

/** Rommet Astrid kommer til: kommunens standard, og senga langt fra vinduet. */
const BARE = lay([
  ['kommunal.seng', 3, 2, 0],
  ['kommunal.nattbord', 2, 2, 0],
  ['kommunal.stol', 0, 1, 3],
  ['kommunal.skap', 0, 5, 3],
])

/** Slik de andre rommene står: beboerne har fått det litt mer hjemlig. */
function lived(north: boolean, family: 'furu' | 'teak' | 'bestemor', variant: number): Placement[] {
  const chest = `${family}.kommode`
  if (north) {
    return lay([
      ['felles.fillerye', 1, 2],
      ['kommunal.seng', 0, 0],
      [`${family}.nattbord`, 1, 0],
      [variant % 2 ? `${family}.lampe` : 'kommunal.lampe', 3, 2],
      [`${family}.stol`, 3, 3, 1],
      variant % 3 === 0 ? [chest, 0, 4, 3] : ['kommunal.skap', 0, 5, 3],
      ['felles.plante', 3, 5],
    ])
  }
  return lay([
    ['felles.fillerye', 1, 1],
    ['kommunal.seng', 0, 1],
    [`${family}.nattbord`, 1, 1],
    [variant % 2 ? `${family}.lampe` : 'kommunal.lampe', 3, 1],
    [`${family}.stol`, 3, 2, 1],
    variant % 3 === 0 ? [chest, 0, 4, 3] : ['kommunal.skap', 3, 0, 1],
    ['felles.plante', 1, 5],
  ])
}

const WALLS: WallId[] = ['krem', 'salvie', 'fersken', 'himmel', 'krem', 'lavendel', 'striper']
const FAMILIES = ['furu', 'teak', 'bestemor'] as const

/** Rommet slik det står når det tas i bruk. */
export function standardDesign(bed: number): RoomDesign {
  if (bed === 1) return { wall: 'krem', floor: 'lys', placements: structuredClone(BARE) }
  return {
    wall: WALLS[bed % WALLS.length],
    floor: bed % 3 === 0 ? 'lys' : 'eik',
    placements: lived(bed % 2 === 1, FAMILIES[bed % FAMILIES.length], bed),
  }
}

/** Hvor mange det står av hvert møbel. */
export function countFurni(placements: Placement[]): Record<string, number> {
  const out: Record<string, number> = {}
  for (const p of placements) if (FURNI[p.id]) out[p.id] = (out[p.id] ?? 0) + 1
  return out
}
