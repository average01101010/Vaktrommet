import { STORIES } from '@/data/stories'
import { FURNI } from '@/furni/catalog'
import { countFurni, type RoomDesign } from '@/furni/designs'
import { roomShapeFor, sanitize } from '@/furni/grid'
import { priceOf, surfacePrice, type Price } from '@/furni/prices'
import { FLOOR_BY_ID, WALL_BY_ID } from '@/furni/surfaces'
import type { GameState, Reward, StoryId } from '@/types'
import { applyReward, type ActionResult } from './actions'
import { designOf, settleStoryResidents, storyPhase, wishMet } from './rooms'
import { cloneState, pushEvent } from './simulation'

/** Handlingene rundt rommene og hovedpersonene: kjøpe, innrede, og følge en historie. */

const fail = (reason: string): { ok: false; reason: string } => ({ ok: false, reason })

export const canPay = (state: GameState, price: Price): boolean =>
  state.resources.budget >= (price.budget ?? 0) && state.resources.kaffekopper >= (price.kaffekopper ?? 0)

function pay(d: GameState, price: Price): void {
  d.resources.budget -= price.budget ?? 0
  d.resources.kaffekopper -= price.kaffekopper ?? 0
}

/** Kjøper et møbel. Det havner på lageret og er ditt for alltid. */
export function buyFurni(state: GameState, id: string): ActionResult {
  const def = FURNI[id]
  const price = priceOf(id)
  if (!def || !price) return fail('Dette er ikke til salgs.')
  if (!canPay(state, price)) return fail(price.kaffekopper ? 'Ikke nok Kaffekopper.' : 'Ikke nok budsjettmidler.')
  const d = cloneState(state)
  pay(d, price)
  d.home.storage[id] = (d.home.storage[id] ?? 0) + 1
  return { ok: true, state: d }
}

/** Låser opp maling, tapet eller gulv til bruk i alle rom. */
export function buySurface(state: GameState, id: string): ActionResult {
  if (!(id in WALL_BY_ID) && !(id in FLOOR_BY_ID)) return fail('Ukjent mønster.')
  if (state.home.surfaces.includes(id)) return fail('Du har den allerede.')
  const price = surfacePrice(id)
  if (!price) return fail('Dette er ikke til salgs.')
  if (!canPay(state, price)) return fail(price.kaffekopper ? 'Ikke nok Kaffekopper.' : 'Ikke nok budsjettmidler.')
  const d = cloneState(state)
  pay(d, price)
  d.home.surfaces.push(id)
  return { ok: true, state: d }
}

/**
 * Lagrer innredningen av et rom. Møbler som er satt ut hentes fra lageret, og
 * det som er tatt bort legges tilbake. Man kan aldri sette ut mer enn man eier.
 */
export function furnishRoom(state: GameState, bed: number, design: RoomDesign): ActionResult {
  const before = state.home.rooms[bed]
  if (!before) return fail('Rommet er ikke bygd ennå.')
  if (!state.home.surfaces.includes(design.wall) && design.wall !== before.wall) return fail('Den veggen er ikke låst opp.')
  if (!state.home.surfaces.includes(design.floor) && design.floor !== before.floor) return fail('Det gulvet er ikke låst opp.')
  const placements = sanitize(roomShapeFor(bed), design.placements, FURNI)
  if (placements.length !== design.placements.length) return fail('Noe får ikke plass der.')
  const storage = { ...state.home.storage }
  for (const [id, n] of Object.entries(countFurni(before.placements))) storage[id] = (storage[id] ?? 0) + n
  for (const [id, n] of Object.entries(countFurni(placements))) storage[id] = (storage[id] ?? 0) - n
  const short = Object.keys(storage).find((id) => storage[id] < 0)
  if (short) return fail(`Du har ikke flere av ${FURNI[short].name.toLowerCase()}.`)
  for (const id of Object.keys(storage)) if (storage[id] === 0) delete storage[id]
  const d = cloneState(state)
  d.home.storage = storage
  d.home.rooms[bed] = { wall: design.wall, floor: design.floor, placements }
  return { ok: true, state: d }
}

const addAll = (d: GameState, items: Record<string, number> | undefined): void => {
  for (const [id, n] of Object.entries(items ?? {})) d.home.storage[id] = (d.home.storage[id] ?? 0) + n
}

/** Åpner neste kapittel: ønsket er fortalt, og det som lå i esken havner på lageret. */
export function startChapter(state: GameState, id: StoryId): ActionResult {
  if (storyPhase(state, id) !== 'ny') return fail('Det er ikke noe nytt å fortelle ennå.')
  const d = cloneState(state)
  const p = d.stories[id]
  p.started = true
  addAll(d, STORIES[id].chapters[p.chapter].brings)
  return { ok: true, state: d }
}

/** Er ønsket i kapitlet som pågår oppfylt i rommet slik det er lagret? */
export function chapterWishMet(state: GameState, id: StoryId): boolean {
  if (storyPhase(state, id) !== 'onske') return false
  const def = STORIES[id]
  return wishMet(def.chapters[state.stories[id].chapter].wish, roomShapeFor(def.room), designOf(state, def.room).placements)
}

/** Viser fram rommet: ønsket er oppfylt, og historien går videre. */
export function finishChapter(state: GameState, id: StoryId): ActionResult<{ reward: Reward; last: boolean }> {
  if (storyPhase(state, id) !== 'onske') return fail('Det er ikke noe å vise fram ennå.')
  if (!chapterWishMet(state, id)) return fail('Rommet er ikke helt slik ønsket var.')
  const def = STORIES[id]
  const chapter = def.chapters[state.stories[id].chapter]
  const d = cloneState(state)
  const p = d.stories[id]
  const reward = applyReward(d, chapter.reward)
  addAll(d, chapter.gifts)
  p.done.push(d.minute)
  p.chapter++
  p.started = false
  p.readyAt = d.minute + chapter.waitMin
  pushEvent(d, 'takk', `${def.name}: «${chapter.memory.title}».`)
  // Noen historier begynner der andre er kommet et stykke på vei.
  const known = new Set(d.residents.map((r) => r.story))
  settleStoryResidents(d)
  for (const r of d.residents) if (r.story && !known.has(r.story)) pushEvent(d, 'avdeling', `${r.name} flyttet inn på rom ${r.room}.`)
  return { ok: true, state: d, reward, last: p.chapter >= def.chapters.length }
}
