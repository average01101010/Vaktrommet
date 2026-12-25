import type { RoomDesign } from '@/furni/designs'
import { ROOM_NORTH } from '@/furni/grid'

/** Garderoben: rommet man står i når man kler på seg selv eller koser med katten. */
export const WARDROBE_SHAPE = ROOM_NORTH
export const WARDROBE_BED = 1
export const WARDROBE_ROOM: RoomDesign = {
  wall: 'fersken',
  floor: 'eik',
  placements: [
    { uid: 1, id: 'felles.fillerye', x: 1, y: 2, rot: 0 },
    { uid: 2, id: 'bestemor.stol', x: 0, y: 0, rot: 0 },
    { uid: 3, id: 'bestemor.lampe', x: 0, y: 2, rot: 0 },
    { uid: 4, id: 'furu.kommode', x: 0, y: 3, rot: 3 },
    { uid: 5, id: 'felles.plante', x: 3, y: 2, rot: 0 },
  ],
}
