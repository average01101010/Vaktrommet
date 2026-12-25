/**
 * Hagen rundt huset. Hvert nivå i prosjektet «Hagen rundt huset» setter én ny
 * ting ut på plenen, og hver etappe begynner med noe stort. Her ligger bare
 * hva som står hvor; tegningen er i drawGarden.ts.
 *
 * Koordinater: x følger bygget mot øst, y regnes fra sørveggen og utover.
 */
export type Season = 'vinter' | 'var' | 'sommer' | 'host'

export type GardenKind =
  | 'bed' | 'benk' | 'lykt' | 'busk' | 'baer' | 'fuglehus' | 'dam' | 'drivhus' | 'honer' | 'epletre' | 'lysthus' | 'bad'
  | 'bjork' | 'blomster' | 'parasoll' | 'flagg' | 'fuglebad' | 'nisse' | 'trillebar' | 'huske' | 'snor' | 'solur' | 'krukke' | 'hekk' | 'kasser' | 'grill' | 'statue' | 'bikuber' | 'solsikker' | 'portal' | 'sjakk'

export interface GardenItem {
  kind: GardenKind
  name: string
  x: number
  y: number
  /** Lengde langs x for bed og hekker. */
  w?: number
  /** Nivået som setter den ut. */
  level: number
}

export interface GardenSeat {
  at: [number, number]
  z: number
}

export interface Garden {
  level: number
  season: Season
  items: GardenItem[]
  /** Benker og stoler ute, i plankoordinater. */
  seats: GardenSeat[]
  /** Steder å stå og se på noe. */
  views: [number, number][]
}

/** Dybden på hagen foran huset, og stripa rundt de andre sidene. */
export const GARDEN_D = 6.4
export const GARDEN_EDGE = 1.7

/** Parkeringsplassen utenfor rom 2. Halvard fører logg over den. */
export const PARKING = { x: 12.7, y: 3.75, w: 4.5, d: 2.45 }

/** Midten av grusstien, som bukter seg langs huset. */
export const pathY = (x: number): number => 2.35 + 0.3 * Math.sin(x * 0.55)

export function seasonOf(date: Date): Season {
  const m = date.getMonth()
  return m === 11 || m < 2 ? 'vinter' : m < 5 ? 'var' : m < 8 ? 'sommer' : 'host'
}

/** Årstida ute akkurat nå. Kan låses i konsollen for utprøving. */
let locked: Season | null = null
export const lockSeason = (s: Season | null): void => void (locked = s)
export const currentSeason = (): Season => locked ?? seasonOf(new Date())

type Entry = Omit<GardenItem, 'level'>

/** Det store som begynner hver etappe. Rekkefølgen følger etappene i data/house.ts. */
const MAJOR: Entry[][] = [
  [{ kind: 'bed', name: 'Blomsterbed og en benk', x: 0.5, y: 0.3, w: 3.4 }, { kind: 'benk', name: '', x: 2.2, y: 1.35 }],
  [{ kind: 'baer', name: 'Bærbusker', x: 5.2, y: 5.75, w: 2.4 }, { kind: 'fuglehus', name: '', x: 4.9, y: 3.6 }],
  [{ kind: 'dam', name: 'Dam med bru', x: 8.6, y: 4.4 }],
  [{ kind: 'drivhus', name: 'Drivhus', x: 19.3, y: 4.5 }],
  [{ kind: 'honer', name: 'Hønsehus', x: 22.6, y: 4.6 }],
  [{ kind: 'epletre', name: 'Epletrær', x: 25.2, y: 4.2 }, { kind: 'epletre', name: '', x: 27, y: 5.3 }, { kind: 'epletre', name: '', x: 28.6, y: 3.9 }],
  [{ kind: 'lysthus', name: 'Lysthus', x: 2.3, y: 4.6 }],
  [{ kind: 'bad', name: 'Badeplass med rampe', x: -1.7, y: 4.2 }],
]

/** De små tingene, i den rekkefølgen de kommer. */
const SMALL: Entry[] = [
  { kind: 'bed', name: 'Bed foran medisinrommet', x: 4.9, y: 0.3, w: 3.6 },
  { kind: 'lykt', name: 'Lykt ved stien', x: 4.4, y: 1.55 },
  { kind: 'bjork', name: 'Bjørk', x: 0.4, y: 5.4 },
  { kind: 'benk', name: 'Benk foran kontoret', x: 7.2, y: 1.35 },
  { kind: 'blomster', name: 'Markblomster', x: 5.9, y: 3.35 },
  { kind: 'bed', name: 'Bed foran møterommet', x: 9.3, y: 0.3, w: 2.9 },
  { kind: 'flagg', name: 'Flaggstang', x: 11.9, y: 3.3 },
  { kind: 'krukke', name: 'Krukker ved døra', x: 9.9, y: 1.3 },
  { kind: 'lykt', name: 'Lykt ved benken', x: 9.1, y: 1.5 },
  { kind: 'busk', name: 'Rosenbusk', x: 11.7, y: 5.8 },
  { kind: 'parasoll', name: 'Bord med parasoll', x: 5.6, y: 4.7 },
  { kind: 'blomster', name: 'Krokus i plenen', x: 1.6, y: 3.3 },
  { kind: 'fuglebad', name: 'Fuglebad', x: 0.6, y: 3.6 },
  { kind: 'bed', name: 'Bed foran rom 2', x: 13.1, y: 0.3, w: 1.9 },
  { kind: 'lykt', name: 'Lykt ved parkeringen', x: 12.2, y: 1.6 },
  { kind: 'nisse', name: 'Hagenisse', x: 4.1, y: 5.9 },
  { kind: 'benk', name: 'Benk i sola', x: 14.2, y: 1.35 },
  { kind: 'busk', name: 'Syrin', x: 17.9, y: 3.4 },
  { kind: 'trillebar', name: 'Trillebår med blomster', x: 10.9, y: 4 },
  { kind: 'bed', name: 'Bed foran rom 4', x: 15.8, y: 0.3, w: 2 },
  { kind: 'solsikker', name: 'Solsikker', x: 18.6, y: 0.5 },
  { kind: 'lykt', name: 'Lykt lenger bort', x: 16.7, y: 1.55 },
  { kind: 'huske', name: 'Hammock', x: 3.9, y: 3.7 },
  { kind: 'blomster', name: 'Blåklokker', x: 7.1, y: 5.9 },
  { kind: 'hekk', name: 'Hekk mot parkeringen', x: 12.7, y: 3.45, w: 1.9 },
  { kind: 'kasser', name: 'Kjøkkenhage i kasser', x: 20.6, y: 1.05 },
  { kind: 'bjork', name: 'Enda en bjørk', x: 11.4, y: 6 },
  { kind: 'solur', name: 'Solur', x: 6.5, y: 3.7 },
  { kind: 'bed', name: 'Bed foran rom 6', x: 21.4, y: 0.3, w: 2 },
  { kind: 'benk', name: 'Benk ved kjøkkenhagen', x: 19.6, y: 1.35 },
  { kind: 'lykt', name: 'Lykt ved drivhuset', x: 21.9, y: 1.55 },
  { kind: 'krukke', name: 'Pelargonier i krukker', x: 17.5, y: 1.25 },
  { kind: 'grill', name: 'Bålpanne', x: 7, y: 5 },
  { kind: 'snor', name: 'Klessnor', x: 18.4, y: 6 },
  { kind: 'blomster', name: 'Prestekrager', x: 20.9, y: 5.8 },
  { kind: 'portal', name: 'Rosenportal', x: 11, y: 2.35 },
  { kind: 'busk', name: 'Hortensia', x: 0.2, y: 1.4 },
  { kind: 'sjakk', name: 'Sjakkbord ute', x: 16.2, y: 1.5 },
  { kind: 'statue', name: 'Granittkatt', x: 8.4, y: 3.05 },
  { kind: 'bikuber', name: 'Bikuber', x: 25.6, y: 1.3 },
  { kind: 'hekk', name: 'Hekken helt ferdig', x: 15.2, y: 3.45, w: 1.9 },
  { kind: 'fuglehus', name: 'Fuglehus nummer to', x: 10.4, y: 5.7 },
  { kind: 'blomster', name: 'Tulipaner', x: 3.4, y: 6 },
  { kind: 'lykt', name: 'Lykt ved lysthuset', x: 1.1, y: 1.6 },
  { kind: 'busk', name: 'Buksbom', x: 24, y: 1.2 },
  { kind: 'krukke', name: 'Lavendel i krukker', x: 6.1, y: 1.25 },
  { kind: 'benk', name: 'Benk ved vannet', x: 6.3, y: 3.05 },
  { kind: 'blomster', name: 'Forglemmegei', x: 9.8, y: 5.95 },
]

const PER_STAGE = 10
const FLOWERS = ['Valmuer', 'Kornblomster', 'Ringblomster', 'Løytnantshjerter', 'Perleblomster', 'Hvitveis', 'Stemorsblomster', 'Kattehale']

/** Tingene nivå `n` (fra 1) setter ut. Tar aldri slutt: etter lista kommer det flere blomster. */
export function gardenStep(n: number): Entry[] {
  const stage = Math.floor((n - 1) / PER_STAGE)
  if ((n - 1) % PER_STAGE === 0 && MAJOR[stage]) return MAJOR[stage]
  const i = n - 2 - Math.min(stage, MAJOR.length - 1)
  if (SMALL[i]) return [SMALL[i]]
  // Spredt utover plenen, men aldri på stien, dammen eller parkeringsplassen.
  const k = i - SMALL.length
  const spots: [number, number][] = [[2.6, 5.95], [19.2, 3.1], [4.8, 5.9], [24.6, 3.2], [29.2, 3.3], [21.2, 3.2], [6.6, 4.1], [26.2, 1.2], [17.7, 4.6], [3.2, 3.2], [23.4, 3.1], [11.1, 5], [29.4, 5.6], [17.6, 5.9]]
  const [x, y] = spots[k % spots.length]
  const lap = Math.floor(k / spots.length)
  return [{ kind: 'blomster', name: FLOWERS[k % FLOWERS.length], x: x + (lap % 3) * 0.32, y: y + (lap % 2) * 0.28 }]
}

/** Etter så mange nivåer er plenen full; nye nivåer bytter farger i bedene i stedet. */
export const GARDEN_FULL = 122

/** Navnet på det neste nivå gir. */
export const nextInGarden = (level: number): string => (level >= GARDEN_FULL ? 'Nye farger i alle bedene' : gardenStep(level + 1)[0].name)

const SEATS: Partial<Record<GardenKind, { dx: number; dy: number; z: number }[]>> = {
  benk: [{ dx: -0.32, dy: 0.02, z: 0.42 }, { dx: 0.32, dy: 0.02, z: 0.42 }],
  huske: [{ dx: 0, dy: 0.02, z: 0.42 }],
  lysthus: [{ dx: -0.4, dy: 0.1, z: 0.44 }, { dx: 0.4, dy: 0.1, z: 0.44 }],
  parasoll: [{ dx: 0.72, dy: 0, z: 0.42 }],
}
const LOOK_AT: GardenKind[] = ['dam', 'honer', 'baer', 'drivhus', 'epletre', 'fuglebad', 'solsikker', 'kasser', 'flagg']

export function buildGarden(level: number, builtW: number, wallY: number, season: Season): Garden {
  const items: GardenItem[] = []
  for (let n = 1; n <= Math.min(level, GARDEN_FULL); n++) for (const e of gardenStep(n)) items.push({ ...e, level: n })
  const seats: GardenSeat[] = []
  const views: [number, number][] = [[1.4, wallY + pathY(1.4)], [builtW - 2, wallY + pathY(builtW - 2)]]
  for (const it of items) {
    if (it.x > builtW - 0.4) continue
    for (const s of SEATS[it.kind] ?? []) seats.push({ at: [it.x + s.dx, wallY + it.y + s.dy], z: s.z })
    if (LOOK_AT.includes(it.kind)) views.push([it.x + (it.w ?? 0) / 2, wallY + pathY(it.x) + 0.1])
  }
  return { level, season, items, seats, views }
}

/** Rommet figurer hører til når de er ute. */
export const OUTSIDE = 'hage'
/** Så langt ut fra vestveggen går stien rundt hjørnet. */
const CORNER_X = -0.62

/** Er punktet på stien bak den høye vestveggen, der ingen ser det? */
export const behindHouse = (x: number, y: number, wallY: number): boolean => x < -0.12 && y < wallY + 0.1

/** Langs stien fra `x0` til `x1`. */
function alongPath(x0: number, x1: number, wallY: number): [number, number][] {
  const n = Math.max(1, Math.ceil(Math.abs(x1 - x0) / 1.4))
  return Array.from({ length: n + 1 }, (_, i): [number, number] => {
    const x = x0 + ((x1 - x0) * i) / n
    return [x, wallY + pathY(x)]
  })
}

/** Fra inngangsdøra, rundt hjørnet og langs stien til et sted i hagen. */
export function wayOut(entranceY: number, wallY: number, to: [number, number]): [number, number][] {
  return [[CORNER_X, entranceY], [CORNER_X, wallY + pathY(0) - 0.4], ...alongPath(0.2, Math.max(0.2, to[0]), wallY), to]
}

/** Samme vei tilbake, fra der man står. */
export function wayIn(entranceY: number, wallY: number, from: [number, number]): [number, number][] {
  const corner: [number, number][] = [[CORNER_X, entranceY]]
  if (from[0] < 0 && from[1] < wallY + 1) return corner
  return [...alongPath(Math.max(0.2, from[0]), 0.2, wallY), [CORNER_X, wallY + pathY(0) - 0.4], ...corner]
}

/** Mellom to steder ute. */
export function wayAcross(wallY: number, from: [number, number], to: [number, number]): [number, number][] {
  const start: [number, number][] = from[0] < 0 && from[1] < wallY + 1 ? [[CORNER_X, wallY + pathY(0) - 0.4]] : []
  if (start.length === 0 && Math.hypot(from[0] - to[0], from[1] - to[1]) < 1.6) return [to]
  return [...start, ...alongPath(Math.max(0.2, from[0]), Math.max(0.2, to[0]), wallY), to]
}
