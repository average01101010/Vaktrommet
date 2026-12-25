import { standardDesign, type RoomDesign } from '@/furni/designs'
import type { WardTypeId } from '@/types'
import { roomGuide, type RoomGuide } from './roomGuide'

/**
 * Planløsningen for én etasje: en korridor med fellesrom i vest og ett rom per
 * beboer i øst. Planen er en ren funksjon av avdelingstype og sengetall, så
 * samme kode kan tegne både avdelingen du leder nå og etasjer du har
 * overlevert. Rom som ikke er bygd ennå står som tomter i enden av fløyen.
 *
 * Koordinater er i meter-aktige enheter: x mot øst, y mot sør.
 */
export type RoomKind =
  | 'beboer'
  | 'tomt'
  | 'vaktrom'
  | 'medisinrom'
  | 'kontor'
  | 'moterom'
  | 'kjokken'
  | 'spisestue'
  | 'stue'

export type CommonRoomKind = Exclude<RoomKind, 'beboer' | 'tomt'>

export type Pt = [number, number]

export interface PlanRoom {
  id: string
  kind: RoomKind
  label: string
  x: number
  y: number
  w: number
  h: number
  /** Nord for korridoren (døra i sørveggen) eller sør (døra i nordveggen). */
  side: 'nord' | 'sor'
  /** Midten av døråpningen, på veggen mot korridoren. */
  door: Pt
  /** Romnummer for beboerrom og tomter. */
  bed?: number
  /** Navngitte plasser i rommet: seng, stol, seter rundt bordet osv. */
  spots: Record<string, Pt>
  /** Innredningen, og hvordan den brukes. Bare beboerrom. */
  design?: RoomDesign
  guide?: RoomGuide
}

export interface FloorPlan {
  wardType: WardTypeId
  beds: number
  w: number
  h: number
  corridor: { x: number; y: number; w: number; h: number }
  /** Hovedinngangen i vestenden av korridoren. */
  entrance: Pt
  rooms: PlanRoom[]
  byId: Record<string, PlanRoom>
  /** Østkanten av det som er bygd – kameraet rammer inn hit. */
  builtW: number
  /** Endres når noe i et rom er flyttet, så kartet vet når det må tegnes på nytt. */
  signature: string
}

/** Så mange beboerrom er det plass til i en fløy. */
export const MAX_BEDS = 14

export const ROOM_DEPTH = 4.2
export const CORRIDOR_H = 2.3
export const BED_ROOM_W = 2.8
export const DOOR_W = 0.95

const COMMON_NORTH: { kind: CommonRoomKind; label: string; w: number }[] = [
  { kind: 'kjokken', label: 'Kjøkken', w: 3.4 },
  { kind: 'spisestue', label: 'Spisestue', w: 4.8 },
  { kind: 'stue', label: 'Stue', w: 4.4 },
]

const COMMON_SOUTH: { kind: CommonRoomKind; label: string; w: number }[] = [
  { kind: 'vaktrom', label: 'Vaktrom', w: 4.4 },
  { kind: 'medisinrom', label: 'Medisinrom', w: 2.4 },
  { kind: 'kontor', label: 'Kontor', w: 2.9 },
  { kind: 'moterom', label: 'Møterom', w: 2.9 },
]

export const COMMON_W = COMMON_NORTH.reduce((n, r) => n + r.w, 0)

/** Antall seter rundt spisebordet og i stua. */
export const DINING_SEATS = MAX_BEDS
export const LOUNGE_SEATS = 6

/**
 * Plasser i et rom, gitt romlokalt: a langs korridoren (øst) og b fra
 * nordveggen og sørover. De følger møblene i plan/planRooms.ts.
 */
function spotsFor(kind: RoomKind): Record<string, Pt> {
  switch (kind) {
    // Beboerrommene følger møblene spilleren har satt ut (se roomGuide.ts).
    case 'beboer':
    case 'tomt':
      return {}
    case 'vaktrom':
      return {
        s1: [1.9, 1.38], s2: [2.7, 1.38], s3: [1.9, 3.05], s4: [2.7, 3.05], s5: [1.15, 2.22], s6: [3.45, 2.22],
        pc: [1.05, 3.25], tavle: [0.95, 1.2], kaffe: [3.5, 1.1],
      }
    case 'medisinrom':
      return { skap: [2.0, 1.0], benk: [1.05, 1.9] }
    case 'kontor':
      return { pult: [1.68, 3.35], gjest: [1.68, 1.75] }
    case 'moterom':
      return { s1: [0.62, 1.9], s2: [2.28, 1.9], s3: [0.62, 2.75], s4: [2.28, 2.75] }
    case 'kjokken':
      return { benk: [1.9, 1.15], tralle: [2.6, 2.7] }
    case 'spisestue': {
      const spots: Record<string, Pt> = { server: [0.6, 3.75] }
      for (let i = 0; i < DINING_SEATS; i++) spots[`sete${i + 1}`] = [0.85 + Math.floor(i / 2) * 0.52, i % 2 === 0 ? 1.72 : 3.1]
      return spots
    }
    case 'stue':
      return {
        sete1: [0.62, 1.8], sete2: [0.62, 2.3], sete3: [0.62, 2.8],
        sete4: [1.6, 1.0], sete5: [2.45, 1.0], sete6: [3.3, 2.75],
      }
  }
}

function makeRoom(
  id: string,
  kind: RoomKind,
  label: string,
  x: number,
  w: number,
  side: 'nord' | 'sor',
  bed?: number,
): PlanRoom {
  const y = side === 'nord' ? 0 : ROOM_DEPTH + CORRIDOR_H
  const h = ROOM_DEPTH
  const spots: Record<string, Pt> = {}
  for (const [name, [a, b]] of Object.entries(spotsFor(kind))) spots[name] = [x + a, y + b]
  const doorX = kind === 'beboer' || kind === 'tomt' ? x + w * 0.5 : x + Math.min(w - 0.9, Math.max(0.9, w * 0.5))
  return {
    id,
    kind,
    label,
    x,
    y,
    w,
    h,
    side,
    door: [doorX, side === 'nord' ? y + h : y],
    spots,
    ...(bed !== undefined ? { bed } : {}),
  }
}

export const bedRoomId = (bed: number): string => `rom${bed}`

export function buildFloorPlan(wardType: WardTypeId, beds: number, designs: Record<string, RoomDesign> = {}): FloorPlan {
  const built = Math.max(0, Math.min(MAX_BEDS, Math.round(beds)))
  const rooms: PlanRoom[] = []
  let x = 0
  for (const r of COMMON_NORTH) {
    rooms.push(makeRoom(r.kind, r.kind, r.label, x, r.w, 'nord'))
    x += r.w
  }
  x = 0
  for (const r of COMMON_SOUTH) {
    rooms.push(makeRoom(r.kind, r.kind, r.label, x, r.w, 'sor'))
    x += r.w
  }
  // Oddetall mot nord, partall mot sør, så rom 1 og 2 ligger nærmest fellesrommene.
  for (let bed = 1; bed <= MAX_BEDS; bed++) {
    const col = Math.floor((bed - 1) / 2)
    const side = bed % 2 === 1 ? 'nord' : 'sor'
    const isBuilt = bed <= built
    const room = makeRoom(bedRoomId(bed), isBuilt ? 'beboer' : 'tomt', isBuilt ? `Rom ${bed}` : 'Byggetomt', COMMON_W + col * BED_ROOM_W, BED_ROOM_W, side, bed)
    if (isBuilt) {
      room.design = designs[bed] ?? standardDesign(bed)
      room.guide = roomGuide(bed, room.design, room.x, room.y)
      if (room.guide.bed) room.spots.seng = room.guide.bed.at
      if (room.guide.chair) room.spots.stol = room.guide.chair.at
      room.spots.inne = room.guide.stand
    }
    rooms.push(room)
  }
  const w = COMMON_W + (MAX_BEDS / 2) * BED_ROOM_W
  const builtCols = Math.ceil(built / 2)
  return {
    wardType,
    beds: built,
    w,
    h: ROOM_DEPTH * 2 + CORRIDOR_H,
    corridor: { x: 0, y: ROOM_DEPTH, w, h: CORRIDOR_H },
    entrance: [-0.6, ROOM_DEPTH + CORRIDOR_H / 2],
    rooms,
    byId: Object.fromEntries(rooms.map((r) => [r.id, r])),
    builtW: COMMON_W + builtCols * BED_ROOM_W,
    signature: rooms.map((r) => (r.design ? `${r.design.wall}.${r.design.floor}.${r.design.placements.map((p) => `${p.id}${p.x}${p.y}${p.rot}`).join('')}` : '')).join('|'),
  }
}

/** Rommet et punkt ligger i, eller `null` for korridoren og utendørs. */
export function roomAt(plan: FloorPlan, x: number, y: number): PlanRoom | null {
  return plan.rooms.find((r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) ?? null
}

/** Punktet rett innenfor døra og punktet i korridoren utenfor. */
export function doorPoints(plan: FloorPlan, room: PlanRoom, lane = 0): { inside: Pt; outside: Pt } {
  const mid = plan.corridor.y + plan.corridor.h / 2
  const inward = room.side === 'nord' ? -0.55 : 0.55
  return { inside: [room.door[0], room.door[1] + inward], outside: [room.door[0], mid + lane] }
}

/**
 * Gangveien mellom to plasser: ut døra, langs korridoren og inn neste dør.
 * `lane` forskyver figuren litt sidelengs i korridoren, så ikke alle går på én linje.
 */
export function routeBetween(plan: FloorPlan, from: Pt, fromRoom: string | null, to: Pt, toRoom: string | null, lane = 0): Pt[] {
  const a = fromRoom ? plan.byId[fromRoom] : null
  const b = toRoom ? plan.byId[toRoom] : null
  if (fromRoom === toRoom) return [...(a?.guide?.walk(from, to) ?? []), to]
  const path: Pt[] = []
  if (a) {
    const d = doorPoints(plan, a, lane)
    path.push(...(a.guide?.walk(from, d.inside) ?? []), d.inside, d.outside)
  }
  if (b) {
    const d = doorPoints(plan, b, lane)
    path.push(d.outside, d.inside, ...(b.guide?.walk(d.inside, to) ?? []))
  }
  path.push(to)
  // Punktet vi allerede står på trenger vi ikke gå til.
  return path.filter((p, i) => i > 0 || Math.hypot(p[0] - from[0], p[1] - from[1]) > 0.05)
}

/** Hva hvert fellesrom brukes til – vist når spilleren trykker på rommet. */
export const ROOM_INFO: Record<CommonRoomKind, string> = {
  vaktrom: 'Her går rapporten ved vaktskifte, og her henger korktavla med sakene som venter på deg.',
  medisinrom: 'Legemidler istandgjøres og dobbeltkontrolleres her før de deles ut.',
  kontor: 'Avdelingslederens kontor. Herfra følger du opp avvik og bemanning.',
  moterom: 'Rommet for pårørendesamtaler, kurs og møter med tilsynet.',
  kjokken: 'Postkjøkkenet lager frokost og kvelds, og tar imot middagen.',
  spisestue: 'Beboerne spiser frokost, middag og kvelds sammen her.',
  stue: 'Fellesstua med TV, sofa og plass til en prat. Hit går mange mellom måltidene.',
}
