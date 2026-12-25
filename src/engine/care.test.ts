import { describe, expect, it } from 'vitest'
import { CARE_ORDER, TALKS } from '@/data/care'
import { DEFAULT_LOOK, EXTRAS, UNIFORMS, WARDROBE_KEYS, wardrobeItem, wardrobeKey, WEARS } from '@/data/wardrobe'
import { FURNI } from '@/furni/catalog'
import type { GameState } from '@/types'
import { resetGame } from './actions'
import {
  adoptCat, CARE_HEARTS, CARE_MAX, careTaskIn, catHungry, catWaiting, FEED_GAP, feedCat, finishCare, giftProgress, giftsEarned, giftsWaiting,
  hairExtras, heartsPerGift, memoriesOf, nextGift, openGift, PET_GAP, petCat, styleHair,
} from './care'
import { migrateGameState } from './migrate'
import { createInitialState, simulate } from './simulation'
import { buyWardrobe, dressCat, ownsWardrobe, setLook, setUniform } from './wardrobe'

const T0 = Date.UTC(2026, 11, 25, 8)
const fresh = (): GameState => createInitialState(T0, 7)
const ok = <T,>(r: ({ ok: true; state: GameState } & T) | { ok: false; reason: string }): { ok: true; state: GameState } & T => {
  if (!r.ok) throw new Error(r.reason)
  return r
}
const later = (s: GameState, hours: number) => simulate(s, hours * 60).state

describe('små stunder', () => {
  it('dukker opp av seg selv, men hoper seg aldri opp', () => {
    let s = fresh()
    for (let h = 0; h < 72; h += 6) {
      s = later(s, 6)
      expect(s.care.tasks.length).toBeLessThanOrEqual(CARE_MAX)
      for (const t of s.care.tasks) expect(s.residents.some((r) => r.id === t.residentId)).toBe(true)
      expect(new Set(s.care.tasks.map((t) => t.residentId)).size).toBe(s.care.tasks.length)
    }
    expect(s.care.tasks.length).toBeGreaterThan(0)
  })

  it('gir hjerter, trivsel og vennskap, og kan bare gjøres én gang', () => {
    const s = later(fresh(), 8)
    const task = s.care.tasks[0]
    const r = ok(finishCare(s, task.id))
    expect(r.hearts).toBe(CARE_HEARTS)
    expect(r.state.care.hearts).toBe(CARE_HEARTS)
    expect(r.state.care.bonds[task.residentId]).toBe(1)
    expect(r.state.ward.trivsel).toBeGreaterThanOrEqual(s.ward.trivsel)
    expect(finishCare(r.state, task.id).ok).toBe(false)
    const room = s.residents.find((x) => x.id === task.residentId)!.room
    expect(careTaskIn(s, room)?.id).toBe(task.id)
    expect(careTaskIn(r.state, room)).toBeNull()
  })

  it('lar beboeren fortelle mer jo bedre dere kjenner hverandre, uten gjentakelser', () => {
    for (let id = 0; id < 60; id++) {
      const told = memoriesOf(id, 99)
      expect(new Set(told).size).toBe(5)
      expect(memoriesOf(id, 1)).toHaveLength(0)
      expect(memoriesOf(id, 2)).toEqual(told.slice(0, 1))
    }
  })

  it('lar spilleren velge pynt i håret først når det er gredd', () => {
    const s = later(fresh(), 8)
    const resident = s.residents[0]
    expect(styleHair(s, resident.id, 'sloyfe').ok).toBe(false)
    s.care.tasks = [{ id: 900, residentId: resident.id, kind: 'haar' }]
    const r = ok(finishCare(s, 900)).state
    expect(r.care.groomed[resident.id].extra).toBe('ingen')
    expect(ok(styleHair(r, resident.id, 'sloyfe')).state.care.groomed[resident.id].extra).toBe('sloyfe')
    expect(styleHair(r, resident.id, 'krans').ok).toBe(false)
    r.home.wardrobe.push('pynt.krans')
    expect(hairExtras(r)).toContain('krans')
    // Pynten varer døgnet ut
    expect(later(r, 25).care.groomed[resident.id]).toBeUndefined()
  })

  it('forstyrrer ikke resten av simuleringen', () => {
    const a = later(fresh(), 48)
    const b = fresh()
    b.care.nextAt = 1e9
    const c = later(b, 48)
    expect(c.rng).toBe(a.rng)
    expect(c.lifetime).toEqual(a.lifetime)
  })

  it('har ord til alt', () => {
    expect(CARE_ORDER.length).toBe(6)
    for (const t of TALKS) expect(t.options).toHaveLength(2)
  })
})

describe('gaver', () => {
  it('tar aldri slutt, og koster aldri mer enn 30 hjerter', () => {
    let hearts = 0
    for (let n = 0; n < 60; n++) {
      expect(giftsEarned(hearts)).toBe(n)
      expect(giftsEarned(hearts + heartsPerGift(n) - 1)).toBe(n)
      hearts += heartsPerGift(n)
      expect(heartsPerGift(n)).toBeLessThanOrEqual(30)
    }
  })

  it('gir alltid noe man kan bruke, også når alt er samlet', () => {
    let s = fresh()
    s.care.hearts = 30 * 80
    for (let n = 0; n < 70; n++) {
      const plan = nextGift(s)
      const r = ok(openGift(s))
      expect(r.gift).toEqual(plan)
      if (r.gift.furni) {
        expect(FURNI[r.gift.furni].family).not.toBe('kommunal')
        expect(r.state.home.storage[r.gift.furni]).toBe((s.home.storage[r.gift.furni] ?? 0) + 1)
      } else if (r.gift.wardrobe) {
        expect(wardrobeItem(r.gift.wardrobe)!.price?.kaffekopper).toBeUndefined()
        expect(s.home.wardrobe).not.toContain(r.gift.wardrobe)
      } else expect(s.home.surfaces).not.toContain(r.gift.surface)
      s = r.state
    }
  })

  it('kan ikke åpnes før hjertene er samlet', () => {
    const s = fresh()
    expect(openGift(s).ok).toBe(false)
    s.care.hearts = 10
    expect(giftsWaiting(s)).toBe(1)
    const after = ok(openGift(s)).state
    expect(openGift(after).ok).toBe(false)
    expect(giftProgress(after)).toEqual({ have: 0, need: 12 })
  })
})

describe('katten', () => {
  const withCat = () => {
    const s = fresh()
    s.care.gifts = 1
    s.care.hearts = 10
    return ok(adoptCat(s, '  Mons  ', 2)).state
  }

  it('kommer etter den første gaven, og flytter inn for godt', () => {
    expect(catWaiting(fresh())).toBe(false)
    const s = withCat()
    expect(s.home.cat).toMatchObject({ name: 'Mons', coat: 2, collar: 'katt.ingen' })
    expect(catWaiting(s)).toBe(false)
    expect(adoptCat(s, 'Pus', 1).ok).toBe(false)
    expect(adoptCat({ ...s, home: { ...s.home, cat: null } }, '   ', 1).ok).toBe(false)
  })

  it('kan koses med når som helst, men gir hjerter med noen timers mellomrom', () => {
    const s = withCat()
    const a = ok(petCat(s))
    expect(a.hearts).toBe(1)
    expect(ok(petCat(a.state)).hearts).toBe(0)
    expect(ok(petCat({ ...a.state, minute: a.state.minute + PET_GAP })).hearts).toBe(1)
  })

  it('kommer med noe når den har spist', () => {
    let s = withCat()
    let cups = 0
    for (let i = 0; i < 8; i++) {
      const r = ok(feedCat(s))
      cups += r.reward.kaffekopper ?? 0
      expect(catHungry(r.state)).toBe(false)
      expect(feedCat(r.state).ok).toBe(false)
      s = { ...r.state, minute: r.state.minute + FEED_GAP }
    }
    expect(cups).toBe(2)
  })

  it('får bare på seg det du eier', () => {
    const s = withCat()
    expect(ok(dressCat(s, 'katt.halsband')).state.home.cat!.collar).toBe('katt.halsband')
    expect(dressCat(s, 'katt.genser').ok).toBe(false)
    s.resources.kaffekopper = 50
    const bought = ok(buyWardrobe(s, 'katt.genser')).state
    expect(ok(dressCat(bought, 'katt.genser')).state.home.cat!.collar).toBe('katt.genser')
  })
})

describe('garderoben', () => {
  it('lar deg bare bruke det du eier, og trekker riktig pris', () => {
    const s = fresh()
    const paid = WEARS.find((w) => w.price?.kaffekopper)!
    s.resources.kaffekopper = paid.price!.kaffekopper!
    expect(setLook(s, { ...DEFAULT_LOOK, name: 'Kari', wear: paid.id }).ok).toBe(false)
    const b = ok(buyWardrobe(s, wardrobeKey('plagg', paid.id))).state
    expect(b.resources.kaffekopper).toBe(0)
    expect(ok(setLook(b, { ...DEFAULT_LOOK, name: 'Kari', wear: paid.id })).state.home.me!.wear).toBe(paid.id)
    expect(buyWardrobe(b, wardrobeKey('plagg', paid.id)).ok).toBe(false)
    expect(setUniform(b, UNIFORMS.find((u) => u.price)!.id).ok).toBe(false)
  })

  it('har alltid noe gratis å gå i, og ingen vare uten navn', () => {
    expect(WEARS.filter((w) => !w.price).length).toBeGreaterThanOrEqual(3)
    expect(EXTRAS.filter((w) => !w.price).length).toBeGreaterThanOrEqual(3)
    expect(new Set(WARDROBE_KEYS).size).toBe(WARDROBE_KEYS.length)
    for (const k of WARDROBE_KEYS) expect(wardrobeItem(k)!.name).toBeTruthy()
  })

  it('gir ingen driftsfordel', () => {
    const a = fresh()
    const b = fresh()
    b.home.wardrobe = [...WARDROBE_KEYS]
    b.home.uniform = UNIFORMS[UNIFORMS.length - 1].id
    const x = later(a, 24)
    const y = later(b, 24)
    expect(y.lifetime).toEqual(x.lifetime)
    expect(y.ward).toEqual(x.ward)
  })
})

describe('lagring', () => {
  it('beholder figur, katt og hjerter, og rydder i det som er ødelagt', () => {
    const s = fresh()
    s.home.me = { ...DEFAULT_LOOK, name: 'Kari' }
    s.home.cat = { name: 'Mons', coat: 3, collar: 'katt.bjelle', petAt: 5, fedAt: 6, finds: 2 }
    s.home.wardrobe = ['uniform.eng']
    s.home.uniform = 'eng'
    s.care.hearts = 44
    s.care.gifts = 2
    const m = migrateGameState(JSON.parse(JSON.stringify(s)), T0)
    expect(m.home).toMatchObject({ me: s.home.me, cat: s.home.cat, uniform: 'eng', wardrobe: ['uniform.eng'] })
    expect(m.care).toEqual(s.care)
    const broken = JSON.parse(JSON.stringify(s))
    broken.home.me = { name: 42, wear: 'finnes-ikke' }
    broken.home.cat = { name: 'Mons', coat: 99, collar: 'x' }
    broken.home.uniform = 'finnes-ikke'
    broken.care = { hearts: 'mange', tasks: [null, { id: 1 }] }
    const b = migrateGameState(broken, T0)
    expect(b.home.cat).toMatchObject({ coat: 0, collar: 'katt.ingen' })
    expect(b.home.uniform).toBe('standard')
    expect(b.care.tasks).toEqual([])
    expect(b.care.hearts).toBe(0)
  })

  it('henter inn en eldre lagring uten figur eller katt', () => {
    const old = JSON.parse(JSON.stringify(fresh()))
    delete old.care
    delete old.home.me
    delete old.home.cat
    delete old.home.wardrobe
    delete old.home.uniform
    old.version = 10
    const m = migrateGameState(old, T0)
    expect(m.home.me).toBeNull()
    expect(m.home.cat).toBeNull()
    expect(m.home.wardrobe).toEqual([])
    expect(later(m, 12).care.tasks.length).toBeGreaterThan(0)
  })

  it('lar det du har kjøpt for kaffekopper bli med når du starter på nytt', () => {
    const s = fresh()
    const paid = WARDROBE_KEYS.find((k) => wardrobeItem(k)!.price?.kaffekopper)!
    const earned = WARDROBE_KEYS.find((k) => wardrobeItem(k)!.price?.budget)!
    s.home.wardrobe = [paid, earned]
    const r = ok(resetGame(s, T0 + 1)).state
    expect(ownsWardrobe(r, paid)).toBe(true)
    expect(ownsWardrobe(r, earned)).toBe(false)
  })
})
