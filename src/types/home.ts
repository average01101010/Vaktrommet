import type { RoomDesign } from '@/furni/designs'

/** Rommene slik spilleren har innredet dem, og det spilleren eier. Følger med ved overlevering. */
export interface HomeState {
  /** Romnummer → innredning. */
  rooms: Record<string, RoomDesign>
  /** Møbler som er eid, men ikke satt ut: møbel-ID → antall. */
  storage: Record<string, number>
  /** Maling, tapet og gulv som er låst opp. */
  surfaces: string[]
}

export type StoryId = 'astrid'

export interface StoryProgress {
  /** Kapitlet som venter eller er i gang (0-basert). */
  chapter: number
  /** Kapitlet er åpnet: ønsket er fortalt, og eskene er pakket ut. */
  started: boolean
  /** Spillminuttet neste kapittel kan åpnes. */
  readyAt: number
  /** Spillminuttet hvert kapittel ble fullført, i rekkefølge. */
  done: number[]
}

export type { RoomDesign }
