import { describe, expect, it } from 'vitest'
import { STORIES, STORY_ORDER } from '@/data/stories'
import { FURNI } from '@/furni/catalog'
import { countFurni, standardDesign, type RoomDesign } from '@/furni/designs'
import { canPlace, checkRoom, ROOM_NORTH, roomShapeFor, sanitize } from '@/furni/grid'
import { NOT_FOR_SALE, priceOf, surfacePrice } from '@/furni/prices'
import { FREE_SURFACES, ROOM_FLOORS, WALLS } from '@/furni/surfaces'
import type { Placement, Rot } from '@/furni/types'
import type { GameState } from '@/types'
import { rotateWard } from './actions'
import { buyFurni, buySurface, chapterWishMet, finishChapter, furnishRoom, startChapter } from './home'
import { migrateGameState } from './migrate'
import { upcomingNotifications } from './notifications'
import { storyPhase, wishMet } from './rooms'
import { createInitialState, simulate } from './simulation'

const T0 = Date.UTC(2026, 11, 25, 8)
const fresh = (): GameState => createInitialState(T0, 7)
const ok = <T,>(r: ({ ok: true; state: GameState } & T) | { ok: false; reason: string }): { ok: true; state: GameState } & T => {
  if (!r.ok) throw new Error(r.reason)
  return r
}
const put = (id: string, x: number, y: number, rot: Rot = 0, uid = Math.round(x * 100 + y * 10 + rot + 500)): Placement => ({ uid, id, x, y, rot })
const owned = (s: GameState): Record<string, number> => {
  const total = { ...s.home.storage }
  for (const room of Object.values(s.home.rooms)) for (const [id, n] of Object.entries(countFurni(room.placements))) total[id] = (total[id] ?? 0) + n
  return total
}
/** Flytter møbler i et rom: nøkkelen er møbel-ID, verdien ny plass. */
const move = (design: RoomDesign, moves: Record<string, [number, number, Rot?]>): RoomDesign => ({
  ...design,
  placements: design.placements.map((p) => (moves[p.id] ? { ...p, x: moves[p.id][0], y: moves[p.id][1], rot: moves[p.id][2] ?? p.rot } : p)),
})

describe('standardrommene', () => {
  it('er gyldige i alle fjorten rom: alt får plass, og rommet virker', () => {
    for (let bed = 1; bed <= 14; bed++) {
      const shape = roomShapeFor(bed)
      const { placements } = standardDesign(bed)
      expect(sanitize(shape, placements, FURNI), `rom ${bed}`).toHaveLength(placements.length)
      expect(checkRoom(shape, placements, FURNI), `rom ${bed}`).toEqual({ ok: true, problems: [] })
    }
  })

  it('holder badet og døråpningen fri', () => {
    expect(canPlace(ROOM_NORTH, FURNI['felles.plante'], 3, 0, 0, [], FURNI)).toBe(false)
    expect(canPlace(ROOM_NORTH, FURNI['felles.plante'], 2, 5, 0, [], FURNI)).toBe(false)
    expect(canPlace(ROOM_NORTH, FURNI['felles.plante'], 0, 0, 0, [], FURNI)).toBe(true)
  })
})

describe('eierskap', () => {
  it('kjøper møbler for driftsmidler, og legger dem på lageret', () => {
    const s = fresh()
    s.resources.budget = 10_000
    const r = ok(buyFurni(s, 'teak.stol'))
    expect(r.state.home.storage['teak.stol']).toBe(1)
    expect(r.state.resources.budget).toBe(10_000 - priceOf('teak.stol')!.budget!)
    expect(buyFurni({ ...s, resources: { ...s.resources, budget: 10 } }, 'teak.stol').ok).toBe(false)
  })

  it('selger ikke Astrids egne ting', () => {
    const s = fresh()
    s.resources = { budget: 1e9, fagpoeng: 0, kaffekopper: 1e6 }
    expect(buyFurni(s, 'astrid.gyngestol').ok).toBe(false)
  })

  it('kan ikke sette ut mer enn man eier, og mister aldri noe', () => {
    let s = fresh()
    s.resources.budget = 1e6
    const before = owned(s)
    const design = s.home.rooms[1]
    const chair = put('teak.stol', 2, 4, 0, 90)
    expect(furnishRoom(s, 1, { ...design, placements: [...design.placements, chair] })).toMatchObject({ ok: false })
    s = ok(buyFurni(s, 'teak.stol')).state
    s = ok(furnishRoom(s, 1, { ...design, placements: [...design.placements, chair] })).state
    expect(s.home.storage['teak.stol']).toBeUndefined()
    // Tøm rommet: alt ligger på lageret.
    s = ok(furnishRoom(s, 1, { ...s.home.rooms[1], placements: [] })).state
    expect(s.home.storage['teak.stol']).toBe(1)
    expect(owned(s)).toEqual({ ...before, 'teak.stol': (before['teak.stol'] ?? 0) + 1 })
  })

  it('krever at maling og tapet er låst opp, og lar mønsteret brukes i alle rom etterpå', () => {
    let s = fresh()
    s.resources.budget = 1e6
    const with_ = (bed: number): RoomDesign => ({ ...s.home.rooms[bed], wall: 'panel' })
    expect(furnishRoom(s, 1, with_(1)).ok).toBe(false)
    s = ok(buySurface(s, 'panel')).state
    s = ok(furnishRoom(s, 1, with_(1))).state
    s = ok(furnishRoom(s, 2, with_(2))).state
    expect(s.home.rooms[2].wall).toBe('panel')
    expect(buySurface(s, 'panel').ok).toBe(false)
  })

  it('har pris på alt som ikke er gratis eller en gave', () => {
    for (const def of Object.values(FURNI)) expect(priceOf(def.id) === null, def.id).toBe(NOT_FOR_SALE.has(def.family))
    for (const f of [...WALLS, ...ROOM_FLOORS]) if (!FREE_SURFACES.includes(f.id)) expect(surfacePrice(f.id), f.id).not.toBeNull()
  })

  it('beholder rom, lager og historie når avdelingen overleveres', () => {
    const s = fresh()
    s.tier = 5
    s.home.storage = { 'teak.stol': 2 }
    s.stories.astrid = { chapter: 2, started: false, readyAt: 5, done: [1, 2] }
    const r = ok(rotateWard(s, { wardType: 'demens', keepStaff: [] }))
    expect(r.state.home).toEqual(s.home)
    expect(r.state.stories).toEqual(s.stories)
    expect(r.state.residents.filter((x) => x.story === 'astrid')).toHaveLength(1)
  })
})

describe('ønskene', () => {
  const near = STORIES.astrid.chapters[0].wish
  it('ved vinduet betyr under vinduet eller i ruta foran', () => {
    expect(wishMet(near, ROOM_NORTH, [put('kommunal.seng', 0, 0)])).toBe(true)
    expect(wishMet(near, ROOM_NORTH, [put('kommunal.seng', 0, 1)])).toBe(true)
    expect(wishMet(near, ROOM_NORTH, [put('kommunal.seng', 3, 2)])).toBe(false)
    expect(wishMet(near, ROOM_NORTH, [put('kommunal.stol', 0, 0)])).toBe(false)
  })
  it('inntil betyr i naboruta, ikke på skrå', () => {
    const wish = STORIES.astrid.chapters[1].wish
    expect(wishMet(wish, ROOM_NORTH, [put('astrid.gyngestol', 2, 3), put('kommunal.lampe', 3, 3)])).toBe(true)
    expect(wishMet(wish, ROOM_NORTH, [put('astrid.gyngestol', 2, 3), put('kommunal.lampe', 3, 4)])).toBe(false)
  })
  it('gulvplass teller ikke tepper som hinder, men døråpningen er ikke dansegulv', () => {
    const wish = STORIES.astrid.chapters[3].wish
    const player = put('astrid.platespiller', 3, 5)
    expect(wishMet(wish, ROOM_NORTH, [player, put('felles.fillerye', 1, 2)])).toBe(true)
    const crowded = [player, put('felles.plante', 0, 1), put('felles.plante', 0, 3), put('felles.plante', 2, 3), put('felles.plante', 1, 1), put('felles.plante', 0, 5)]
    expect(wishMet(wish, ROOM_NORTH, crowded)).toBe(false)
  })
})

describe('Astrid', () => {
  it('bor på rom 1 fra start, og blir der', () => {
    const s = fresh()
    const a = s.residents.find((r) => r.story === 'astrid')!
    expect(a).toMatchObject({ name: 'Astrid', room: 1 })
    expect(s.residents.filter((r) => r.name === 'Astrid')).toHaveLength(1)
    const later = simulate(s, 60 * 24 * 80).state
    expect(later.residents.find((r) => r.story === 'astrid')!.id).toBe(a.id)
  })

  it('kan følges fra første eske til siste kapittel uten å bruke én krone', () => {
    let s = fresh()
    s.resources = { budget: 0, fagpoeng: 0, kaffekopper: 0 }
    const plan: ((d: RoomDesign) => RoomDesign)[] = [
      (d) => move(d, { 'kommunal.seng': [0, 0], 'kommunal.nattbord': [3, 2], 'kommunal.stol': [3, 5, 1] }),
      (d) => ({ ...d, placements: [...d.placements, put('astrid.gyngestol', 3, 4, 1, 21), put('kommunal.lampe', 3, 3, 0, 22)] }),
      (d) => ({ ...d, placements: [...d.placements, put('astrid.pelargonia', 1, 0, 0, 23)] }),
      (d) => ({ ...d, placements: [...d.placements.filter((p) => p.id !== 'kommunal.stol'), put('astrid.platespiller', 3, 5, 0, 24)] }),
      (d) => move(d, { 'kommunal.lampe': [1, 1] }),
    ]
    const chapters = STORIES.astrid.chapters
    expect(plan).toHaveLength(chapters.length)
    for (let i = 0; i < chapters.length; i++) {
      expect(storyPhase(s, 'astrid'), `kapittel ${i + 1}`).toBe('ny')
      s = ok(startChapter(s, 'astrid')).state
      expect(chapterWishMet(s, 'astrid')).toBe(false)
      expect(finishChapter(s, 'astrid').ok).toBe(false)
      // Lampa er den eneste tingen som må kjøpes, og belønningen for kapittel 1 dekker den.
      if (i === 1) s = ok(buyFurni(s, 'kommunal.lampe')).state
      s = ok(furnishRoom(s, 1, plan[i](s.home.rooms[1]))).state
      const r = ok(finishChapter(s, 'astrid'))
      s = r.state
      expect(r.last).toBe(i === chapters.length - 1)
      expect(s.stories.astrid.done).toHaveLength(i + 1)
      if (i < chapters.length - 1) expect(storyPhase(s, 'astrid')).toBe('venter')
      s = { ...s, minute: s.minute + chapters[i].waitMin }
    }
    expect(storyPhase(s, 'astrid')).toBe('ferdig')
    expect(owned(s)['astrid.teppe']).toBe(1)
    expect(owned(s)['astrid.pelargonia']).toBe(2)
    expect(checkRoom(ROOM_NORTH, s.home.rooms[1].placements, FURNI).ok).toBe(true)
  })

  it('har tekst, minne og hint i alle kapitler, og belønninger som følger inntjeningen', () => {
    for (const id of STORY_ORDER)
      for (const c of STORIES[id].chapters) {
        expect(c.intro.length).toBeGreaterThan(1)
        expect(c.reaction.length).toBeGreaterThan(1)
        expect(c.hint.length).toBeGreaterThan(10)
        expect(c.memory.text.length).toBeGreaterThan(20)
        for (const item of [...Object.keys(c.brings ?? {}), ...Object.keys(c.gifts ?? {})]) expect(FURNI[item], item).toBeDefined()
      }
  })
})

describe('eldre lagringer', () => {
  it('får rom, startflater og Astrid, uten at andre beboere forsvinner', () => {
    const old = JSON.parse(JSON.stringify(fresh()))
    old.version = 9
    delete old.home
    delete old.stories
    old.residents = old.residents.map((r: { story?: string }, i: number) => ({ ...r, story: undefined, name: i === 0 ? 'Rolf' : i === 3 ? 'Astrid' : `Beboer ${i}` }))
    const m = migrateGameState(old, T0)
    expect(m.residents).toHaveLength(8)
    expect(m.residents[0]).toMatchObject({ name: 'Astrid', story: 'astrid', room: 1 })
    expect(m.residents.filter((r) => r.name === 'Astrid')).toHaveLength(1)
    expect(Object.keys(m.home.rooms)).toHaveLength(8)
    expect(storyPhase(m, 'astrid')).toBe('ny')
  })

  it('beholder innredning og lager, og redder møbler fra et ødelagt rom', () => {
    const s = fresh()
    s.home.storage = { 'teak.stol': 3, 'finnes.ikke': 2 }
    s.home.rooms[2].placements.push(put('furu.stol', 0, 1, 0, 77), put('finnes.ikke', 1, 1, 0, 78))
    const saved = JSON.parse(JSON.stringify(s))
    const m = migrateGameState(saved, T0)
    expect(m.home.storage).toEqual({ 'teak.stol': 3, 'furu.stol': 1 })
    expect(m.home.rooms[2].placements).toHaveLength(standardDesign(2).placements.length)
    // Å laste inn på nytt endrer ingenting.
    expect(migrateGameState(JSON.parse(JSON.stringify(m)), T0).home).toEqual(m.home)
  })
})

describe('varsel fra hovedpersonen', () => {
  const story = (s: GameState) => upcomingNotifications(s, T0).find((n) => n.id === 'historie-astrid')

  it('kommer når neste kapittel er klart, men aldri før spilleren har møtt henne', () => {
    const s = fresh()
    expect(story(s)).toBeUndefined()
    s.stories.astrid = { chapter: 2, started: false, readyAt: s.minute + 240, done: [1, 2] }
    // 240 spillminutter er ett minutt i sanntid.
    expect(story(s)!.at).toBe(T0 + 60_000)
    s.stories.astrid = { chapter: STORIES.astrid.chapters.length, started: false, readyAt: s.minute + 240, done: [1, 2, 3, 4, 5] }
    expect(story(s)).toBeUndefined()
  })
})
