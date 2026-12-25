import { CARE, CARE_ORDER, MEMORIES } from '@/data/care'
import { CAT_COATS, COLLAR_BY_ID, WARDROBE_KEYS, wardrobeItem, wardrobeKey } from '@/data/wardrobe'
import { RESIDENT_FEMALE_NAMES } from '@/data/residents'
import { ROOM_WISHES, ROOM_WISH_BY_ID, type RoomWish } from '@/data/roomWishes'
import { CATALOG, FURNI } from '@/furni/catalog'
import { roomShapeFor } from '@/furni/grid'
import { priceOf, surfacePrice } from '@/furni/prices'
import { ROOM_FLOORS, WALLS } from '@/furni/surfaces'
import type { CareKind, CareState, CareTask, CatState, GameState, Resident, Reward } from '@/types'
import { applyReward, type ActionResult } from './actions'
import { pick, seedFrom, type RngHolder } from './rng'
import { storyPhase, wishMet } from './rooms'
import { cloneState } from './simulation'
import { cleanName, ownsWardrobe } from './wardrobe'

/**
 * Små stunder med beboerne, og katten. Ingenting her kan gå galt eller gå ut
 * på tid: stundene venter til man kommer, og hjertene teller bare oppover.
 */

const fail = (reason: string): { ok: false; reason: string } => ({ ok: false, reason })

const HOUR = 60
const DAY = 24 * HOUR

/** Så mange stunder venter på det meste. */
export const CARE_MAX = 4
/** Spillminutter mellom hver nye stund. */
const CARE_GAP = 2 * HOUR
/** Etter en fullført stund kommer den neste litt fortere, så det alltid er noe å gå til. */
const CARE_NEXT = 45
const CARE_TRIVSEL = 0.4
export const CARE_HEARTS = 2

export const defaultCare = (): CareState => ({ hearts: 0, gifts: 0, tasks: [], nextAt: 0, counter: 0, bonds: {}, wish: null, wishAt: 0, wishes: 0, groomed: {} })

const rngFor = (state: Pick<GameState, 'createdAt'>, salt: number): RngHolder => {
  const h = { rng: seedFrom(state.createdAt + salt * 7919) }
  pick(h, [0])
  return h
}

/** Passer denne stunden for denne beboeren akkurat nå? */
function suits(state: GameState, r: Resident, kind: CareKind, hour: number): boolean {
  const when = CARE[kind].when
  const evening = hour >= 19 || hour < 7
  if (when === 'dag' && evening) return false
  if (when === 'kveld' && !evening) return false
  if (kind === 'negler') return RESIDENT_FEMALE_NAMES.has(r.name) || Boolean(r.story && STORY_FEMALE.has(r.story))
  if (kind === 'haar') return !state.care.groomed[r.id]
  return true
}
const STORY_FEMALE = new Set(['astrid', 'grete'])

/** Ett steg: nye stunder dukker opp når det er ledig plass. Muterer utkastet. */
export function stepCare(d: GameState): void {
  const c = d.care
  if (c.tasks.some((t) => !d.residents.some((r) => r.id === t.residentId))) c.tasks = c.tasks.filter((t) => d.residents.some((r) => r.id === t.residentId))
  for (const [id, g] of Object.entries(c.groomed)) if (g.until <= d.minute) delete c.groomed[id]
  stepWish(d)
  if (c.tasks.length >= CARE_MAX) {
    c.nextAt = d.minute + CARE_GAP
    return
  }
  if (d.minute < c.nextAt) return
  c.nextAt = d.minute + CARE_GAP
  spawn(d)
}

// ---------------------------------------------------------------------------
// Romønsker: de andre beboerne vil også ha det fint
// ---------------------------------------------------------------------------

export const WISH_HEARTS = 5
/** Spillminutter fra et ønske er oppfylt til noen andre kommer på noe. */
const WISH_GAP = DAY

const metIn = (d: Pick<GameState, 'home'>, r: Resident, id: string): boolean => {
  const room = d.home.rooms[r.room]
  return !room || wishMet(ROOM_WISH_BY_ID[id].wish, roomShapeFor(r.room), room.placements)
}

function stepWish(d: GameState): void {
  const c = d.care
  if (c.wish && !d.residents.some((r) => r.id === c.wish!.residentId)) c.wish = null
  // De andre begynner å ønske seg ting når de har sett hvordan det gikk med Astrid.
  if (c.wish || d.minute < c.wishAt || d.stories.astrid.chapter < 2) return
  const h = rngFor(d, 90_000 + c.wishes * 13 + Math.floor(c.wishAt / HOUR))
  const people = d.residents.filter((r) => !r.story && d.home.rooms[r.room])
  if (people.length === 0) return
  const r = pick(h, people)
  const open = ROOM_WISHES.filter((w) => !metIn(d, r, w.id))
  if (open.length > 0) c.wish = { residentId: r.id, id: pick(h, open).id }
  else c.wishAt = d.minute + HOUR
}

/** Ønsket til den som bor på rommet, om det er ett. */
export function roomWishIn(state: Pick<GameState, 'care' | 'residents'>, room: number): RoomWish | null {
  const w = state.care.wish
  return w && state.residents.some((r) => r.id === w.residentId && r.room === room) ? (ROOM_WISH_BY_ID[w.id] ?? null) : null
}

export function roomWishMet(state: Pick<GameState, 'care' | 'residents' | 'home'>): boolean {
  const w = state.care.wish
  const r = w && state.residents.find((x) => x.id === w.residentId)
  return Boolean(w && r) && metIn(state, r!, w!.id)
}

/** Viser fram rommet: ønsket er oppfylt. */
export function finishRoomWish(state: GameState): ActionResult<{ hearts: number; thanks: string; giftReady: boolean }> {
  const w = state.care.wish
  if (!w) return fail('Ingen har bedt om noe akkurat nå.')
  if (!roomWishMet(state)) return fail('Rommet er ikke helt slik ønsket var.')
  const d = cloneState(state)
  const before = giftsWaiting(state)
  d.care.hearts += WISH_HEARTS
  d.care.wishes++
  d.care.bonds[w.residentId] = (d.care.bonds[w.residentId] ?? 0) + 2
  d.care.wish = null
  d.care.wishAt = d.minute + WISH_GAP
  applyReward(d, { budgetHours: 1.5 })
  return { ok: true, state: d, hearts: WISH_HEARTS, thanks: ROOM_WISH_BY_ID[w.id].thanks, giftReady: giftsWaiting(d) > before }
}

function spawn(d: GameState): void {
  const c = d.care
  const h = rngFor(d, ++c.counter)
  const hour = Math.floor((((d.minute % DAY) + DAY) % DAY) / HOUR)
  const free = d.residents.filter((r) => !c.tasks.some((t) => t.residentId === r.id) && !(r.story && storyPhase(d, r.story) === 'ny'))
  if (free.length === 0) return
  const r = pick(h, free)
  const recent = c.tasks.map((t) => t.kind)
  const kinds = CARE_ORDER.filter((k) => suits(d, r, k, hour))
  const fresh = kinds.filter((k) => !recent.includes(k))
  c.tasks.push({ id: c.counter, residentId: r.id, kind: pick(h, fresh.length ? fresh : kinds) })
}

export const careTaskIn = (state: Pick<GameState, 'care' | 'residents'>, room: number): CareTask | null => {
  const r = state.residents.find((x) => x.room === room)
  return r ? (state.care.tasks.find((t) => t.residentId === r.id) ?? null) : null
}

// ---------------------------------------------------------------------------
// Vennskap: beboeren forteller mer etter hvert
// ---------------------------------------------------------------------------

const BOND_STEPS = [2, 5, 9, 14, 20]

/** Det beboeren har fortalt til nå. */
export function memoriesOf(residentId: number, bond: number): string[] {
  return BOND_STEPS.filter((n) => bond >= n).map((_, i) => MEMORIES[(residentId * 7 + i * 5) % MEMORIES.length])
}

export interface CareOutcome {
  hearts: number
  /** Noe nytt beboeren forteller fordi dere er blitt bedre kjent. */
  memory: string | null
  giftReady: boolean
}

/** Fullfører en stund. */
export function finishCare(state: GameState, taskId: number): ActionResult<CareOutcome> {
  const task = state.care.tasks.find((t) => t.id === taskId)
  const resident = task && state.residents.find((r) => r.id === task.residentId)
  if (!task || !resident) return fail('Noen andre rakk det før deg.')
  const d = cloneState(state)
  const c = d.care
  const before = giftsWaiting(state)
  c.tasks = c.tasks.filter((t) => t.id !== taskId)
  c.hearts += CARE_HEARTS
  const bond = (c.bonds[resident.id] ?? 0) + 1
  c.bonds[resident.id] = bond
  // Bare de som bor her nå, tar plass i lagringen.
  for (const id of Object.keys(c.bonds)) if (!d.residents.some((r) => String(r.id) === id)) delete c.bonds[id]
  if (task.kind === 'haar') c.groomed[resident.id] = { extra: 'ingen', until: d.minute + DAY }
  d.ward.trivsel = Math.min(100, d.ward.trivsel + CARE_TRIVSEL)
  c.nextAt = Math.min(c.nextAt, d.minute + CARE_NEXT)
  const told = memoriesOf(resident.id, bond)
  return {
    ok: true,
    state: d,
    hearts: CARE_HEARTS,
    memory: told.length > memoriesOf(resident.id, bond - 1).length ? told[told.length - 1] : null,
    giftReady: giftsWaiting(d) > before,
  }
}

/** Pynten man kan sette i håret til en beboer. Det du eier selv, kan du låne bort. */
export const hairExtras = (state: Pick<GameState, 'home'>): string[] =>
  ['ingen', 'sloyfe', 'harband', 'blomst', 'perler', 'skjerf', 'lue', 'nisselue', 'krans'].filter((id) => id === 'blomst' || ownsWardrobe(state, wardrobeKey('pynt', id)))

/** Pynter håret etter stellet. Beboeren har det på seg resten av døgnet. */
export function styleHair(state: GameState, residentId: number, extra: string): ActionResult {
  const g = state.care.groomed[residentId]
  if (!g) return fail('Håret må gres først.')
  if (!hairExtras(state).includes(extra)) return fail('Den har du ikke ennå.')
  const d = cloneState(state)
  d.care.groomed[residentId] = { ...g, extra }
  return { ok: true, state: d }
}

// ---------------------------------------------------------------------------
// Gaver: hjertene blir til ting, uten noe siste nivå
// ---------------------------------------------------------------------------

/** Hjerter fra gave nummer `n` (0-basert) til den neste. */
export const heartsPerGift = (n: number): number => Math.min(10 + 2 * n, 30)

const heartsUpTo = (n: number): number => {
  const ramp = Math.min(n, 10)
  return ramp * 10 + ramp * (ramp - 1) + Math.max(0, n - 10) * 30
}

/** Antall gaver hjertene har rukket til. */
export function giftsEarned(hearts: number): number {
  let n = hearts >= heartsUpTo(10) ? 10 + Math.floor((hearts - heartsUpTo(10)) / 30) : 0
  while (hearts >= heartsUpTo(n + 1)) n++
  return n
}

export const giftsWaiting = (state: Pick<GameState, 'care'>): number => giftsEarned(state.care.hearts) - state.care.gifts

/** Hvor langt det er til neste gave. */
export function giftProgress(state: Pick<GameState, 'care'>): { have: number; need: number } {
  const n = giftsEarned(state.care.hearts)
  return { have: state.care.hearts - heartsUpTo(n), need: heartsPerGift(n) }
}

export interface Gift {
  furni?: string
  wardrobe?: string
  surface?: string
}

/** Hva som ligger i neste pakke. Ting bare beboerne lager, kommer først. */
export function nextGift(state: GameState): Gift {
  const n = state.care.gifts
  const h = rngFor(state, 5000 + n)
  const owns = (id: string) => (state.home.storage[id] ?? 0) > 0 || Object.values(state.home.rooms).some((r) => r.placements.some((p) => p.id === id))
  if (n % 4 === 3) {
    const clothes = WARDROBE_KEYS.filter((k) => wardrobeItem(k)!.price?.budget && !state.home.wardrobe.includes(k) && (state.home.cat || !k.startsWith('katt.')))
    const surfaces = [...WALLS, ...ROOM_FLOORS].filter((s) => surfacePrice(s.id)?.budget && !state.home.surfaces.includes(s.id)).map((s) => s.id as string)
    const all: Gift[] = [...clothes.map((wardrobe) => ({ wardrobe })), ...surfaces.map((surface) => ({ surface }))]
    if (all.length > 0) return pick(h, all)
  }
  const made = CATALOG.filter((f) => f.family === 'gave')
  const missing = made.filter((f) => !owns(f.id))
  if (missing.length > 0) return { furni: missing[0].id }
  return { furni: pick(h, CATALOG.filter((f) => f.family !== 'kommunal' && (f.family === 'gave' || priceOf(f.id)?.budget))).id }
}

/** Pakker opp neste gave. */
export function openGift(state: GameState): ActionResult<{ gift: Gift }> {
  if (giftsWaiting(state) <= 0) return fail('Det ligger ingen pakker her ennå.')
  const gift = nextGift(state)
  const d = cloneState(state)
  d.care.gifts++
  if (gift.furni && FURNI[gift.furni]) d.home.storage[gift.furni] = (d.home.storage[gift.furni] ?? 0) + 1
  if (gift.wardrobe) d.home.wardrobe.push(gift.wardrobe)
  if (gift.surface) d.home.surfaces.push(gift.surface)
  return { ok: true, state: d, gift }
}

// ---------------------------------------------------------------------------
// Katten
// ---------------------------------------------------------------------------

/** En katt sitter utenfor kjøkkendøra når den første gaven er pakket opp. */
export const catWaiting = (state: Pick<GameState, 'home' | 'care'>): boolean => !state.home.cat && state.care.gifts >= 1

export const PET_GAP = 4 * HOUR
export const FEED_GAP = DAY

export function adoptCat(state: GameState, name: string, coat: number): ActionResult {
  if (state.home.cat) return fail('Det bor en katt her fra før.')
  const clean = cleanName(name)
  if (!clean) return fail('Katten må ha et navn.')
  if (!CAT_COATS[coat]) return fail('Ukjent katt.')
  const d = cloneState(state)
  d.home.cat = { name: clean, coat, collar: 'katt.ingen', petAt: -PET_GAP, fedAt: -FEED_GAP, finds: 0 }
  return { ok: true, state: d }
}

/** Klør katten bak øret. Man kan alltid kose; hjertet kommer noen timer imellom. */
export function petCat(state: GameState): ActionResult<{ hearts: number }> {
  const cat = state.home.cat
  if (!cat) return fail('Det bor ingen katt her ennå.')
  if (state.minute - cat.petAt < PET_GAP) return { ok: true, state, hearts: 0 }
  const d = cloneState(state)
  d.home.cat!.petAt = d.minute
  d.care.hearts += 1
  return { ok: true, state: d, hearts: 1 }
}

export const catHungry = (state: Pick<GameState, 'home' | 'minute'>): boolean => Boolean(state.home.cat) && state.minute - state.home.cat!.fedAt >= FEED_GAP

/** Mater katten. Den kommer med noe tilbake. */
export function feedCat(state: GameState): ActionResult<{ reward: Reward }> {
  if (!state.home.cat) return fail('Det bor ingen katt her ennå.')
  if (!catHungry(state)) return fail('Skåla er full.')
  const d = cloneState(state)
  const cat = d.home.cat!
  cat.fedAt = d.minute
  cat.finds++
  const reward = applyReward(d, cat.finds % 4 === 0 ? { kaffekopper: 1 } : { budgetHours: 1 })
  return { ok: true, state: d, reward }
}

// ---------------------------------------------------------------------------
// Lagring
// ---------------------------------------------------------------------------

const count = (v: unknown, fallback = 0): number => (typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.floor(v)) : fallback)

export function repairCare(raw: unknown): CareState {
  const c = defaultCare()
  if (typeof raw !== 'object' || raw === null) return c
  const r = raw as Partial<Record<keyof CareState, unknown>>
  c.hearts = count(r.hearts)
  c.gifts = Math.min(count(r.gifts), giftsEarned(c.hearts))
  c.counter = count(r.counter)
  c.nextAt = count(r.nextAt)
  c.wishAt = count(r.wishAt)
  c.wishes = count(r.wishes)
  const w = r.wish as CareState['wish'] | undefined
  if (w && typeof w.residentId === 'number' && w.id in ROOM_WISH_BY_ID) c.wish = { residentId: w.residentId, id: w.id }
  if (Array.isArray(r.tasks)) c.tasks = (r.tasks as CareTask[]).filter((t) => t && typeof t.id === 'number' && typeof t.residentId === 'number' && t.kind in CARE).slice(0, CARE_MAX)
  if (typeof r.bonds === 'object' && r.bonds !== null) for (const [id, n] of Object.entries(r.bonds)) c.bonds[id] = count(n)
  if (typeof r.groomed === 'object' && r.groomed !== null)
    for (const [id, g] of Object.entries(r.groomed as CareState['groomed'])) if (g && typeof g.extra === 'string' && typeof g.until === 'number') c.groomed[id] = { extra: g.extra, until: g.until }
  return c
}

export function repairCat(raw: unknown): CatState | null {
  if (typeof raw !== 'object' || raw === null) return null
  const r = raw as Partial<CatState>
  const name = typeof r.name === 'string' ? cleanName(r.name) : ''
  if (!name) return null
  const time = (v: unknown, gap: number) => (typeof v === 'number' && Number.isFinite(v) ? v : -gap)
  return {
    name,
    coat: CAT_COATS[r.coat as number] ? (r.coat as number) : 0,
    collar: typeof r.collar === 'string' && r.collar in COLLAR_BY_ID ? r.collar : 'katt.ingen',
    petAt: time(r.petAt, PET_GAP),
    fedAt: time(r.fedAt, FEED_GAP),
    finds: count(r.finds),
  }
}
