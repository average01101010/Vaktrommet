/**
 * Maling, tapet og gulv. Et mønster låses opp én gang og kan deretter brukes
 * i alle rom, så spilleren kan bygge opp sin egen stil gjennom huset.
 */
export type WallId = 'krem' | 'salvie' | 'himmel' | 'fersken' | 'lavendel' | 'striper' | 'blomster' | 'panel' | 'fjellblomst'
export type FloorId = 'eik' | 'lys' | 'fiskebein' | 'rutete' | 'malt'

export interface SurfaceDef<T extends string> {
  id: T
  name: string
  base: string
  pattern?: 'striper' | 'blomster' | 'panel' | 'ranker' | 'bord' | 'fiskebein' | 'rutete'
  ink?: string
  ink2?: string
}

export const WALLS: SurfaceDef<WallId>[] = [
  { id: 'krem', name: 'Kremhvit', base: '#F7F0E3' },
  { id: 'salvie', name: 'Salviegrønn', base: '#CBD8C6' },
  { id: 'himmel', name: 'Himmelblå', base: '#C9DCE6' },
  { id: 'fersken', name: 'Fersken', base: '#F3D3BE' },
  { id: 'lavendel', name: 'Lavendel', base: '#DAD2E6' },
  { id: 'striper', name: 'Blå striper', base: '#F4EFE4', pattern: 'striper', ink: '#A9C3D3' },
  { id: 'blomster', name: 'Småblomstret', base: '#F6EBDD', pattern: 'blomster', ink: '#C2566A', ink2: '#7FA08C' },
  { id: 'panel', name: 'Hvitt panel', base: '#F2F0EA', pattern: 'panel', ink: '#D5CFC2' },
  { id: 'fjellblomst', name: 'Fjellblomst', base: '#35564E', pattern: 'ranker', ink: '#E9C46A', ink2: '#8FB3A2' },
]

export const ROOM_FLOORS: SurfaceDef<FloorId>[] = [
  { id: 'eik', name: 'Eikeparkett', base: '#D9B98C', pattern: 'bord', ink: 'rgba(120,78,36,0.2)' },
  { id: 'lys', name: 'Lys ask', base: '#E8D9BD', pattern: 'bord', ink: 'rgba(140,105,60,0.18)' },
  { id: 'fiskebein', name: 'Fiskebein', base: '#C99D6B', pattern: 'fiskebein', ink: 'rgba(90,55,25,0.24)' },
  { id: 'rutete', name: 'Rutete linoleum', base: '#EDE8DC', pattern: 'rutete', ink: '#A9BDB2' },
  { id: 'malt', name: 'Hvitmalte bord', base: '#EFEBE1', pattern: 'bord', ink: 'rgba(90,80,65,0.18)' },
]

export const WALL_BY_ID = Object.fromEntries(WALLS.map((w) => [w.id, w])) as Record<WallId, SurfaceDef<WallId>>
export const FLOOR_BY_ID = Object.fromEntries(ROOM_FLOORS.map((f) => [f.id, f])) as Record<FloorId, SurfaceDef<FloorId>>

/** Det alle har fra start. */
export const FREE_SURFACES: string[] = ['krem', 'salvie', 'eik', 'lys']
