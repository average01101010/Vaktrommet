import { STORIES, STORY_ORDER, type After, type FurniMatch, type Wish } from '@/data/stories'
import { FURNI } from '@/furni/catalog'
import { standardDesign, type RoomDesign } from '@/furni/designs'
import { blockedTiles, canGetTo, isDoorway, isFloor, roomShapeFor, sanitize, tilesOf, type RoomShape } from '@/furni/grid'
import { FLOOR_BY_ID, FREE_SURFACES, WALL_BY_ID } from '@/furni/surfaces'
import type { Placement, V2 } from '@/furni/types'
import type { GameState, HomeState, StoryId, StoryProgress } from '@/types'

/** Rommene som en del av spilltilstanden: hva som finnes, og om et ønske er oppfylt. */

export const defaultHome = (): HomeState => ({ rooms: {}, storage: {}, surfaces: [...FREE_SURFACES], me: null, uniform: 'standard', wardrobe: [], cat: null })

const unread = (): StoryProgress => ({ chapter: 0, started: false, readyAt: 0, done: [] })
export const defaultStories = (): Record<StoryId, StoryProgress> => ({ astrid: unread(), halvard: unread(), grete: unread() })

const reached = (state: Pick<GameState, 'stories'>, after: After | undefined): boolean => !after || state.stories[after.story].chapter >= after.chapters

/** Har hovedpersonen flyttet inn? */
export const storyUnlocked = (state: Pick<GameState, 'stories'>, id: StoryId): boolean => reached(state, STORIES[id].after)

/** Historien kapitlet venter på, når det er en annen som må komme lenger først. */
export function waitsFor(state: Pick<GameState, 'stories'>, id: StoryId): StoryId | null {
  const after = STORIES[id].chapters[state.stories[id].chapter]?.after
  return after && !reached(state, after) ? after.story : null
}

/** Langt nok fram til at en som bor fast, aldri skrives ut. */
export const LIVES_HERE = 1e12

/** Sørger for at alle rom med seng har en innredning. Muterer utkastet. */
export function syncRooms(d: Pick<GameState, 'home'>, beds: number): void {
  for (let bed = 1; bed <= beds; bed++) d.home.rooms[bed] ??= standardDesign(bed)
}

/**
 * Flytter hovedpersonene inn på rommene sine når det er deres tur. Den som
 * bodde der, får et ledig rom, eller reiser hjem. Muterer utkastet.
 */
export function settleStoryResidents(d: GameState): void {
  for (const id of STORY_ORDER) {
    const def = STORIES[id]
    if (!storyUnlocked(d, id) || d.residents.some((r) => r.story === id)) continue
    const before = d.residents.find((r) => r.room === def.room)
    // Navnet er opptatt av hovedpersonen; en annen med samme navn bytter med den som gir plass.
    const other = d.residents.find((r) => r.name === def.name && r !== before)
    if (other && before) other.name = before.name
    if (before) {
      const vacant = Object.keys(d.home.rooms).map(Number).find((bed) => !d.residents.some((r) => r.room === bed) && !STORY_ORDER.some((s) => STORIES[s].room === bed))
      if (vacant) before.room = vacant
      else d.residents = d.residents.filter((r) => r !== before)
    }
    d.ward.residentCounter++
    d.residents.push({
      id: d.ward.residentCounter,
      name: def.name,
      room: def.room,
      profile: def.profile,
      tyngde: 1,
      admittedAt: d.minute,
      dischargeAt: LIVES_HERE,
      story: id,
    })
  }
  d.residents.sort((a, b) => a.room - b.room)
}

/** Rydder i lagrede rom: ukjente møbler og flater faller bort, resten beholdes. Muterer utkastet. */
export function repairHome(home: HomeState): void {
  home.surfaces = [...new Set([...FREE_SURFACES, ...home.surfaces.filter((s) => s in WALL_BY_ID || s in FLOOR_BY_ID)])]
  for (const [id, n] of Object.entries(home.storage)) {
    if (!FURNI[id] || !Number.isFinite(n) || n <= 0) delete home.storage[id]
    else home.storage[id] = Math.floor(n)
  }
  for (const [bed, room] of Object.entries(home.rooms)) {
    const nr = Number(bed)
    if (!Number.isInteger(nr) || nr < 1 || typeof room !== 'object' || room === null || !Array.isArray(room.placements)) {
      delete home.rooms[bed]
      continue
    }
    const kept = sanitize(roomShapeFor(nr), room.placements, FURNI)
    // Det som ikke får plass, er fortsatt ditt: det legges på lageret.
    for (const p of room.placements) if (FURNI[p?.id] && !kept.includes(p)) home.storage[p.id] = (home.storage[p.id] ?? 0) + 1
    home.rooms[bed] = {
      wall: room.wall in WALL_BY_ID ? room.wall : 'krem',
      floor: room.floor in FLOOR_BY_ID ? room.floor : 'eik',
      placements: kept,
    }
  }
}

// ---------------------------------------------------------------------------
// Ønsker
// ---------------------------------------------------------------------------

const matches = (p: Placement, m: FurniMatch): boolean => {
  const def = FURNI[p.id]
  return Boolean(def) && (m.id === undefined || p.id === m.id) && (m.kind === undefined || def.kind === m.kind) && (m.family === undefined || def.family === m.family)
}

const gap = (a: V2[], b: V2[]): number => {
  let best = Infinity
  for (const [ax, ay] of a) for (const [bx, by] of b) best = Math.min(best, Math.abs(ax - bx) + Math.abs(ay - by))
  return best
}

const tiles = (p: Placement): V2[] => tilesOf(FURNI[p.id], p.x, p.y, p.rot)

/** Er ønsket oppfylt i rommet slik det står nå? */
export function wishMet(wish: Wish, shape: RoomShape, placements: Placement[]): boolean {
  const items = placements.filter((p) => matches(p, wish.item))
  if (items.length === 0) return false
  switch (wish.k) {
    case 'vindu':
      return items.some((p) => gap(tiles(p), shape.window ?? []) <= 1)
    case 'inntil':
      return items.some((p) => placements.some((q) => q.uid !== p.uid && matches(q, wish.by) && gap(tiles(p), tiles(q)) === 1))
    case 'langvegg':
      return items.some((p) => tiles(p).every(([x]) => x === wish.col))
    case 'antall':
      return items.length >= wish.n
    case 'gulvplass': {
      const blocked = blockedTiles(placements, FURNI)
      const free = (x: number, y: number) => isFloor(shape, x, y) && !isDoorway(shape, x, y) && !blocked.has(`${x},${y}`)
      for (let x = 0; x < shape.cols; x++)
        for (let y = 0; y < shape.rows; y++) {
          let ok = true
          for (let i = 0; i < wish.w && ok; i++) for (let j = 0; j < wish.d && ok; j++) ok = free(x + i, y + j)
          if (ok) return true
        }
      return false
    }
  }
}

/** Tingen ønsket gjelder, helst en man kommer fram til. */
export function wishTarget(wish: Wish, shape: RoomShape, placements: Placement[]): { item: Placement; reachable: boolean } | null {
  const items = placements.filter((p) => matches(p, wish.item))
  const near = items.find((p) => canGetTo(shape, placements, FURNI, p))
  return near ? { item: near, reachable: true } : items.length > 0 ? { item: items[0], reachable: false } : null
}

export type StoryPhase = 'venter' | 'ny' | 'onske' | 'ferdig'

/** Hvor i historien man er. */
export function storyPhase(state: Pick<GameState, 'stories' | 'minute'>, id: StoryId): StoryPhase {
  const p = state.stories[id]
  if (p.chapter >= STORIES[id].chapters.length) return 'ferdig'
  if (p.started) return 'onske'
  if (!storyUnlocked(state, id) || waitsFor(state, id)) return 'venter'
  return state.minute < p.readyAt ? 'venter' : 'ny'
}

export const designOf = (state: Pick<GameState, 'home'>, bed: number): RoomDesign => state.home.rooms[bed] ?? standardDesign(bed)
