import type { RoomDesign } from '@/furni/designs'

/** Rommene slik spilleren har innredet dem, og det spilleren eier. Følger med ved overlevering. */
export interface HomeState {
  /** Romnummer → innredning. */
  rooms: Record<string, RoomDesign>
  /** Møbler som er eid, men ikke satt ut: møbel-ID → antall. */
  storage: Record<string, number>
  /** Maling, tapet og gulv som er låst opp. */
  surfaces: string[]
  /** Spilleren selv, eller `null` før figuren er laget. */
  me: PlayerLook | null
  /** Arbeidstøyet på avdelingen (se data/wardrobe.ts). */
  uniform: string
  /** Klær, pynt og arbeidstøy som er kjøpt. */
  wardrobe: string[]
  /** Avdelingskatten, når den har flyttet inn. */
  cat: CatState | null
}

/** Slik spilleren har laget seg selv. Tallene er plasser i fargelistene. */
export interface PlayerLook {
  /** Fornavnet beboerne bruker. Lagres bare på enheten. */
  name: string
  skin: number
  hair: number
  hairStyle: number
  glasses: number
  beard: number
  /** Plagg-ID, se data/wardrobe.ts. */
  wear: string
  /** Fargen på plagget og på buksa. */
  color: number
  trousers: number
  /** Pynt-ID, se data/wardrobe.ts. */
  extra: string
}

export interface CatState {
  name: string
  coat: number
  /** Pynt-ID til katten. */
  collar: string
  /** Spillminuttet katten sist ble klødd og matet. */
  petAt: number
  fedAt: number
  /** Hvor mange ganger katten har kommet med noe. */
  finds: number
}

/** Små stunder med en beboer. */
export type CareKind = 'haar' | 'te' | 'teppe' | 'negler' | 'krem' | 'prat'

export interface CareTask {
  id: number
  residentId: number
  kind: CareKind
}

export interface CareState {
  /** Alle hjerter noen gang. Teller bare oppover, og følger med til neste avdeling. */
  hearts: number
  /** Gaver som er pakket opp. */
  gifts: number
  tasks: CareTask[]
  /** Spillminuttet neste stund dukker opp. */
  nextAt: number
  counter: number
  /** Beboer-ID → hvor mange stunder dere har hatt. */
  bonds: Record<string, number>
  /** Ønsket en vanlig beboer har for rommet sitt nå, og når det neste kan komme. */
  wish: { residentId: number; id: string } | null
  wishAt: number
  /** Ønsker som er oppfylt. */
  wishes: number
  /** Beboer-ID → pynt i håret, og spillminuttet den tas ut. */
  groomed: Record<string, { extra: string; until: number }>
}

export type StoryId = 'astrid' | 'halvard' | 'grete'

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
