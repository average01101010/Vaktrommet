import { describe, expect, it } from 'vitest'
import { ROOM_WISHES, ROOM_WISH_BY_ID } from '@/data/roomWishes'
import { STORIES, STORY_ORDER, type FurniMatch, type Wish } from '@/data/stories'
import { CATALOG, FURNI } from '@/furni/catalog'
import { canPlace, checkRoom, roomShapeFor, type RoomShape } from '@/furni/grid'
import { priceOf } from '@/furni/prices'
import type { Placement, Rot } from '@/furni/types'
import type { GameState, StoryId } from '@/types'
import { finishRoomWish, giftsWaiting, roomWishIn, roomWishMet, WISH_HEARTS } from './care'
import { buyFurni, chapterWishMet, finishChapter, furnishRoom, startChapter } from './home'
import { migrateGameState } from './migrate'
import { upcomingNotifications } from './notifications'
import { storyPhase, storyUnlocked, waitsFor, wishMet, wishTarget } from './rooms'
import { createInitialState, simulate } from './simulation'

const T0 = Date.UTC(2026, 11, 25, 8)
const fresh = (): GameState => createInitialState(T0, 7)
const ok = <T,>(r: ({ ok: true; state: GameState } & T) | { ok: false; reason: string }): { ok: true; state: GameState } & T => {
  if (!r.ok) throw new Error(r.reason)
  return r
}

/** Prøver seg fram til tingene står slik ønsket er, og rommet fortsatt virker. */
function solve(shape: RoomShape, ids: string[], wish: Wish): Placement[] | null {
  const put = (i: number, placed: Placement[]): Placement[] | null => {
    if (i === ids.length) return wishMet(wish, shape, placed) && wishTarget(wish, shape, placed)?.reachable && checkRoom(shape, placed, FURNI).ok ? placed : null
    const def = FURNI[ids[i]]
    for (let rot = 0 as Rot; rot < 4; rot++)
      for (let y = 0; y < shape.rows; y++)
        for (let x = 0; x < shape.cols; x++) {
          if (!canPlace(shape, def, x, y, rot as Rot, placed, FURNI)) continue
          const found = put(i + 1, [...placed, { uid: i + 1, id: def.id, x, y, rot: rot as Rot }])
          if (found) return found
        }
    return null
  }
  return put(0, [])
}

const things = (wish: Wish): FurniMatch[] =>
  wish.k === 'inntil' ? [wish.item, wish.by] : wish.k === 'antall' ? Array.from({ length: wish.n }, () => wish.item) : [wish.item]

/** Det billigste som passer, blant det man kan kjøpe for driftsmidler. */
const cheapest = (m: FurniMatch, not: string[]): string => {
  const fits = CATALOG.filter((f) => (m.id === undefined || f.id === m.id) && (m.kind === undefined || f.kind === m.kind) && (m.family === undefined || f.family === m.family))
  const paid = fits.filter((f) => priceOf(f.id)?.budget).sort((a, b) => priceOf(a.id)!.budget! - priceOf(b.id)!.budget!)
  return (paid.find((f) => !not.includes(f.id)) ?? paid[0] ?? fits[0]).id
}
const shopping = (wish: Wish): string[] => {
  const ids: string[] = []
  for (const m of things(wish)) ids.push(cheapest(m, m.family ? ids : []))
  return ids.some((id) => FURNI[id].kind === 'seng') ? ids : ['kommunal.seng', ...ids]
}

/** Spiller en historie fram til og med et kapittel, slik en spiller ville gjort det. */
function play(from: GameState, id: StoryId, until: number): GameState {
  let s = from
  const def = STORIES[id]
  while (s.stories[id].chapter < until) {
    const nr = s.stories[id].chapter
    const chapter = def.chapters[nr]
    s = { ...s, minute: Math.max(s.minute, s.stories[id].readyAt) }
    expect(storyPhase(s, id), `${id} ${nr + 1}`).toBe('ny')
    s = ok(startChapter(s, id)).state
    // Grete vil ha senga tilbake i kapittel 3; den kan spilleren ha flyttet på egen hånd.
    if (!(id === 'grete' && nr === 2)) expect(chapterWishMet(s, id), `${id} ${nr + 1} er ikke oppfylt fra før`).toBe(false)
    const need = things(chapter.wish).map((m, i, all) => (m.id ? m.id : cheapest(m, all.slice(0, i).map((x) => x.id ?? ''))))
    const ids = need.some((x) => FURNI[x].kind === 'seng') ? need : ['kommunal.seng', ...need]
    // Gyngestolen til Astrid må hentes fra rom 1 når den skal på besøk.
    if (ids.includes('astrid.gyngestol') && def.room !== 1) s = ok(furnishRoom(s, 1, { ...s.home.rooms[1], placements: s.home.rooms[1].placements.filter((p) => p.id !== 'astrid.gyngestol') })).state
    s = ok(furnishRoom(s, def.room, { ...s.home.rooms[def.room], placements: [] })).state
    for (const x of new Set(ids)) while ((s.home.storage[x] ?? 0) < ids.filter((y) => y === x).length) s = ok(buyFurni({ ...s, resources: { ...s.resources, budget: 1e6 } }, x)).state
    const placements = solve(roomShapeFor(def.room), ids, chapter.wish)
    expect(placements, `${id} ${nr + 1} kan løses`).not.toBeNull()
    s = ok(furnishRoom(s, def.room, { ...s.home.rooms[def.room], placements: placements! })).state
    s = ok(finishChapter(s, id)).state
  }
  return s
}

describe('hovedpersonene henger sammen', () => {
  it('Halvard flytter inn når Astrid er kommet halvveis, og den som bodde der, får et nytt rom eller reiser hjem', () => {
    const start = fresh()
    const before = start.residents.find((r) => r.room === 2)!
    const s = play(start, 'astrid', 2)
    expect(storyUnlocked(s, 'halvard')).toBe(false)
    expect(s.residents.some((r) => r.story === 'halvard')).toBe(false)
    expect(storyPhase(s, 'halvard')).toBe('venter')
    const t = play(s, 'astrid', 3)
    expect(t.residents.filter((r) => r.room === 2)).toHaveLength(1)
    expect(t.residents.find((r) => r.story === 'halvard')).toMatchObject({ name: 'Halvard', room: 2 })
    expect(t.residents.filter((r) => r.name === 'Halvard')).toHaveLength(1)
    const moved = t.residents.find((r) => r.id === before.id)
    if (moved) expect(moved.room).toBeGreaterThan(3)
    expect(new Set(t.residents.map((r) => r.room)).size).toBe(t.residents.length)
    expect(storyPhase(t, 'halvard')).toBe('ny')
    // Og de blir boende.
    const later = simulate(t, 60 * 24 * 40).state
    expect(later.residents.find((r) => r.story === 'halvard')!.room).toBe(2)
  })

  it('Halvard venter med loggboka til Astrid har fortalt om lykta', () => {
    const s = play(play(fresh(), 'astrid', 3), 'halvard', 3)
    const waiting = { ...s, minute: s.minute + 1e5 }
    expect(waitsFor(waiting, 'halvard')).toBe('astrid')
    expect(storyPhase(waiting, 'halvard')).toBe('venter')
    const done = play(waiting, 'astrid', 5)
    expect(waitsFor(done, 'halvard')).toBeNull()
    expect(storyPhase(done, 'halvard')).toBe('ny')
  })

  it('alle tre kan følges helt ut uten kaffekopper, og alle blir boende', () => {
    let s = fresh()
    s.resources.kaffekopper = 0
    s = play(play(s, 'astrid', 5), 'halvard', 5)
    s = play(s, 'grete', 5)
    for (const id of STORY_ORDER) {
      expect(storyPhase(s, id)).toBe('ferdig')
      expect(s.residents.filter((r) => r.story === id)).toHaveLength(1)
      expect(s.stories[id].done).toHaveLength(STORIES[id].chapters.length)
    }
    expect(s.home.rooms[3].placements.some((p) => p.id === 'astrid.gyngestol')).toBe(true)
    expect(s.home.storage).toMatchObject({ 'halvard.skute': 1, 'grete.lappeteppe': 1 })
  })

  it('henter ikke folk inn på rom som ikke er åpnet i en gammel lagring', () => {
    const old = JSON.parse(JSON.stringify(play(fresh(), 'astrid', 5)))
    old.version = 10
    delete old.stories.halvard
    delete old.stories.grete
    old.residents = old.residents.filter((r: { story?: string }) => !r.story || r.story === 'astrid')
    const m = migrateGameState(old, T0)
    expect(m.stories.astrid.chapter).toBe(5)
    for (const id of ['halvard', 'grete'] as const) {
      expect(m.stories[id].chapter).toBe(0)
      expect(m.residents.filter((r) => r.story === id)).toHaveLength(1)
    }
    expect(new Set(m.residents.map((r) => r.room)).size).toBe(m.residents.length)
  })

  it('varsler ikke om et kapittel som venter på en annen historie', () => {
    const s = play(play(fresh(), 'astrid', 3), 'halvard', 3)
    expect(upcomingNotifications(s, T0).some((n) => n.id === 'historie-halvard')).toBe(false)
  })
})

describe('ønsker fra de andre beboerne', () => {
  it('kan alle oppfylles i alle rom med ting som koster driftsmidler', () => {
    for (const w of ROOM_WISHES) {
      const ids = shopping(w.wish)
      for (const id of ids) expect(priceOf(id)?.budget, `${w.id}: ${id}`).toBeGreaterThan(0)
      for (const bed of [2, 3]) expect(solve(roomShapeFor(bed), ids, w.wish), `${w.id} på rom ${bed}`).not.toBeNull()
    }
  })

  it('kommer først når spilleren har hjulpet Astrid, ett om gangen, og tar aldri slutt', () => {
    let s = simulate(fresh(), 60 * 24 * 3).state
    expect(s.care.wish).toBeNull()
    s = simulate(play(s, 'astrid', 2), 60).state
    const seen = new Set<string>()
    for (let i = 0; i < 40; i++) {
      for (let n = 0; !s.care.wish && n < 60; n++) s = simulate(s, 60).state
      const w = s.care.wish!
      expect(w, `ønske ${i + 1}`).not.toBeNull()
      const who = s.residents.find((r) => r.id === w.residentId)!
      expect(who.story).toBeUndefined()
      expect(roomWishIn(s, who.room)?.id).toBe(w.id)
      expect(roomWishMet(s)).toBe(false)
      expect(finishRoomWish(s).ok).toBe(false)
      seen.add(w.id)
      const ids = shopping(ROOM_WISH_BY_ID[w.id].wish)
      const placements = solve(roomShapeFor(who.room), ids, ROOM_WISH_BY_ID[w.id].wish)!
      s.home.rooms[who.room] = { ...s.home.rooms[who.room], placements }
      const hearts = s.care.hearts
      const r = ok(finishRoomWish(s))
      expect(r.state.care.hearts).toBe(hearts + WISH_HEARTS)
      expect(r.state.care.wish).toBeNull()
      s = r.state
    }
    expect(seen.size).toBeGreaterThan(12)
    expect(giftsWaiting(s)).toBeGreaterThan(5)
  })

  it('overlever lagring, og ryddes bort når beboeren flytter', () => {
    let s = play(fresh(), 'astrid', 2)
    for (let n = 0; !s.care.wish && n < 60; n++) s = simulate(s, 60).state
    const back = migrateGameState(JSON.parse(JSON.stringify(s)), T0)
    expect(back.care.wish).toEqual(s.care.wish)
    const gone = JSON.parse(JSON.stringify(s)) as GameState
    gone.residents = gone.residents.filter((r) => r.id !== s.care.wish!.residentId)
    expect(simulate(gone, 15).state.care.wish?.residentId).not.toBe(s.care.wish!.residentId)
  })
})

describe('et ønske gjelder først når noen kommer fram', () => {
  const wish = STORIES.grete.chapters[4].wish
  const shape = roomShapeFor(3)
  const put = (uid: number, id: string, x: number, y: number, rot: Rot = 0): Placement => ({ uid, id, x, y, rot })
  it('velger helst en ting som kan nås', () => {
    const open = solve(shape, ['kommunal.seng', 'astrid.gyngestol', 'kommunal.stol'], wish)!
    expect(wishTarget(wish, shape, open)).toMatchObject({ reachable: true, item: { id: 'astrid.gyngestol' } })
    expect(wishTarget(wish, shape, [])).toBeNull()
  })
  it('sier fra når tingen er stengt inne', () => {
    const chair = put(1, 'astrid.gyngestol', 0, 0)
    const fence = Array.from({ length: shape.cols }, (_, x) => put(10 + x, 'felles.plante', x, 1)).concat(put(30, 'felles.plante', 1, 0))
    expect(wishTarget({ k: 'antall', item: { id: 'astrid.gyngestol' }, n: 1 }, shape, [chair, ...fence])).toMatchObject({ reachable: false })
  })
})
