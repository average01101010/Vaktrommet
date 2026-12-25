import { COLLAR_BY_ID, DEFAULT_LOOK, EXTRA_BY_ID, UNIFORM_BY_ID, WEAR_BY_ID, wardrobeItem, wardrobeKey, type Slot } from '@/data/wardrobe'
import type { GameState, PlayerLook } from '@/types'
import type { ActionResult } from './actions'
import { canPay } from './home'
import { cloneState } from './simulation'

/** Garderoben: figuren din, arbeidstøyet på avdelingen og kattens halsbånd. Bare pynt. */

const fail = (reason: string): { ok: false; reason: string } => ({ ok: false, reason })

export const NAME_MAX = 14
export const cleanName = (name: string): string => name.replace(/\s+/g, ' ').trim().slice(0, NAME_MAX)

export function ownsWardrobe(state: Pick<GameState, 'home'>, key: string): boolean {
  const item = wardrobeItem(key)
  return Boolean(item) && (item!.price === null || state.home.wardrobe.includes(key))
}

export function buyWardrobe(state: GameState, key: string): ActionResult {
  const item = wardrobeItem(key)
  if (!item) return fail('Ukjent plagg.')
  if (ownsWardrobe(state, key)) return fail('Du har det allerede.')
  const price = item.price!
  if (!canPay(state, price)) return fail(price.kaffekopper ? 'Ikke nok Kaffekopper.' : 'Ikke nok budsjettmidler.')
  const d = cloneState(state)
  d.resources.budget -= price.budget ?? 0
  d.resources.kaffekopper -= price.kaffekopper ?? 0
  d.home.wardrobe.push(key)
  return { ok: true, state: d }
}

const owned = (state: GameState, slot: Slot, id: string, known: Record<string, unknown>): boolean => id in known && ownsWardrobe(state, wardrobeKey(slot, id))

/** Lagrer figuren slik spilleren har laget den. */
export function setLook(state: GameState, look: PlayerLook): ActionResult {
  if (!owned(state, 'plagg', look.wear, WEAR_BY_ID) || !owned(state, 'pynt', look.extra, EXTRA_BY_ID)) return fail('Det plagget er ikke ditt ennå.')
  const d = cloneState(state)
  d.home.me = { ...look, name: cleanName(look.name) }
  return { ok: true, state: d }
}

export function setUniform(state: GameState, id: string): ActionResult {
  if (!owned(state, 'uniform', id, UNIFORM_BY_ID)) return fail('Det arbeidstøyet er ikke kjøpt inn ennå.')
  const d = cloneState(state)
  d.home.uniform = id
  return { ok: true, state: d }
}

export function dressCat(state: GameState, collar: string): ActionResult {
  if (!state.home.cat) return fail('Det bor ingen katt her ennå.')
  if (!owned(state, 'katt', collar, COLLAR_BY_ID)) return fail('Den er ikke din ennå.')
  const d = cloneState(state)
  d.home.cat!.collar = collar
  return { ok: true, state: d }
}

/** Rydder i en lagret figur: ukjente valg faller tilbake til standarden. */
export function repairLook(raw: unknown): PlayerLook | null {
  if (typeof raw !== 'object' || raw === null) return null
  const r = raw as Record<string, unknown>
  const num = (v: unknown, fallback: number) => (typeof v === 'number' && Number.isInteger(v) && v >= 0 && v < 20 ? v : fallback)
  return {
    name: typeof r.name === 'string' ? cleanName(r.name) : '',
    skin: num(r.skin, DEFAULT_LOOK.skin),
    hair: num(r.hair, DEFAULT_LOOK.hair),
    hairStyle: num(r.hairStyle, DEFAULT_LOOK.hairStyle),
    glasses: num(r.glasses, 0),
    beard: num(r.beard, 0),
    wear: typeof r.wear === 'string' && r.wear in WEAR_BY_ID ? r.wear : DEFAULT_LOOK.wear,
    color: num(r.color, DEFAULT_LOOK.color),
    trousers: num(r.trousers, DEFAULT_LOOK.trousers),
    extra: typeof r.extra === 'string' && r.extra in EXTRA_BY_ID ? r.extra : 'ingen',
  }
}
