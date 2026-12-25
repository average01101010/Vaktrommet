import { describe, expect, it } from 'vitest'
import { DILEMMA_BY_ID } from '@/data/dilemmas'
import { emptyHouse, HOUSE_BY_ID, HOUSE_PROJECTS, HOUSE_STAGE, houseCost, houseStage } from '@/data/house'
import { SKILL_ORDER } from '@/data/professions'
import { UPGRADES } from '@/data/upgrades'
import type { GameState, HouseLevels, HouseProjectId } from '@/types'
import { buildHouse, buyUpgrade, canRotate, expectedRates, houseStatus, incomeRates, resolveDilemma, rotateWard, startCourse, staffByMerit, suggestShift, timeSkip, upgradeStatus } from './actions'
import { migrateGameState } from './migrate'
import { modifiersFor } from './modifiers'
import { createInitialState, simulate } from './simulation'

const T0 = Date.UTC(2026, 11, 25, 8)
const fresh = (): GameState => createInitialState(T0, 42)
const rich = (over: Partial<GameState> = {}): GameState => ({ ...fresh(), tier: 2, resources: { budget: 1e9, fagpoeng: 1e9, kaffekopper: 100 }, ...over })

describe('husprosjektene', () => {
  it('koster det de skal, og gir mer budsjett', () => {
    const s = rich()
    const before = modifiersFor(s).budgetMult
    const r = buildHouse(s, 'hage')
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.state.house.hage).toBe(1)
    expect(r.state.resources.budget).toBe(1e9 - houseCost(HOUSE_BY_ID.hage, 0))
    expect(modifiersFor(r.state).budgetMult).toBeGreaterThan(before)
  })

  it('er låst til avdelingen har fått stabil drift, og nekter når man ikke har råd', () => {
    expect(buildHouse(rich({ tier: 0 }), 'hage').ok).toBe(false)
    expect(buildHouse({ ...rich(), resources: { budget: 10, fagpoeng: 0, kaffekopper: 0 } }, 'hage').ok).toBe(false)
  })

  it('følger med når avdelingen overleveres', () => {
    const s = rich({ tier: 5, house: { hage: 12, kjokken: 3, bibliotek: 4, opplaering: 1 } })
    const r = rotateWard(s, { wardType: 'demens', keepStaff: [] })
    expect(r.ok && r.state.house).toEqual(s.house)
    // På en ny avdeling er husprosjektene åpne fra første stund.
    expect(r.ok && houseStatus(r.state, HOUSE_BY_ID.hage).locked).toBeNull()
  })

  it('melder fra når en etappe er ferdig, og har navn på alle etapper', () => {
    const r = buildHouse(rich({ house: { ...emptyHouse(), hage: HOUSE_STAGE - 1 } }), 'hage')
    expect(r.ok && r.stageDone).toBe(HOUSE_BY_ID.hage.stages[0])
    for (const def of HOUSE_PROJECTS) for (const level of [0, 9, 10, 79, 80, 500, 5000]) expect(houseStage(def, level).name.length).toBeGreaterThan(3)
  })

  it('lar aldri trivsel, stress eller bemanning løpe løpsk', () => {
    const huge: HouseLevels = { hage: 1e5, kjokken: 1e5, bibliotek: 1e5, opplaering: 1e5 }
    const base = modifiersFor(fresh())
    const m = modifiersFor({ ...fresh(), house: huge })
    expect(m.trivselBonus).toBe(base.trivselBonus)
    expect(m.fagpoengMult).toBe(base.fagpoengMult)
    expect(m.recoveryMult).toBeLessThanOrEqual(base.recoveryMult * 1.3)
    expect(m.stressMult).toBeGreaterThanOrEqual(base.stressMult * 0.82)
  })

  it('får standardverdier i eldre lagringer', () => {
    const old = JSON.parse(JSON.stringify(fresh()))
    delete old.house
    expect(migrateGameState(old, T0).house).toEqual(emptyHouse())
  })
})

/**
 * Regner fram i reelle timer med spillets egne priser og bonuser. Inntekten
 * er satt til det en vanlig avdeling tjener per spilltime når den er bygd ut.
 */
function project(days: number, rotationHours: number | null) {
  const levels = emptyHouse()
  const purse = { budget: 0, fagpoeng: 0 }
  const base = { budget: 2000, fagpoeng: 48 }
  const longest = { budget: 0, fagpoeng: 0 }
  const since = { budget: 0, fagpoeng: 0 }
  const state = fresh()
  for (let hour = 1; hour <= days * 24; hour++) {
    const renomme = rotationHours ? (5 * hour) / rotationHours : 0
    const m = modifiersFor({ ...state, house: levels, prestige: { ...state.prestige, renomme } })
    const ref = modifiersFor(state)
    purse.budget += 240 * base.budget * (m.budgetMult / ref.budgetMult)
    purse.fagpoeng += 240 * base.fagpoeng * (m.fagpoengMult / ref.fagpoengMult)
    for (const cur of ['budget', 'fagpoeng'] as const) {
      since[cur]++
      for (;;) {
        const next = HOUSE_PROJECTS.filter((p) => p.currency === cur).sort((a, b) => houseCost(a, levels[a.id]) - houseCost(b, levels[b.id]))[0]
        const cost = houseCost(next, levels[next.id])
        if (purse[cur] < cost) break
        purse[cur] -= cost
        levels[next.id as HouseProjectId]++
        longest[cur] = Math.max(longest[cur], since[cur])
        since[cur] = 0
      }
    }
  }
  return { levels, longest }
}

describe('den endeløse økonomien', () => {
  it('treffer aldri veggen: også etter tre år er neste prosjekt innen rekkevidde samme dag', () => {
    const { longest, levels } = project(3 * 365, 36)
    expect(longest.budget).toBeLessThanOrEqual(14)
    expect(longest.fagpoeng).toBeLessThanOrEqual(14)
    expect(levels.hage).toBeGreaterThan(500)
  })

  it('går aldri tom: det finnes alltid et neste nivå, og det er aldri gratis', () => {
    for (const days of [1, 30, 365]) {
      const { levels } = project(days, 36)
      const { levels: later } = project(days + 7, 36)
      for (const p of HOUSE_PROJECTS) expect(later[p.id]).toBeGreaterThan(levels[p.id])
      // Ikke mer enn omtrent et dusin kjøp per prosjekt og døgn – ellers føles de ikke som noe.
      for (const p of HOUSE_PROJECTS) expect((later[p.id] - levels[p.id]) / 7).toBeLessThan(12)
    }
  })

  it('gir en flittig spiller noe å bruke pengene på gjennom hele den første avdelingen og videre', () => {
    let s = fresh()
    let rotations = 0
    // Timer på rad uten at noe varig ble kjøpt (oppgradering eller husprosjekt).
    let idle = 0
    let longestIdle = 0
    for (let hour = 0; hour < 48; hour++) {
      s = simulate(s, 3600 * 4).state
      let bought = false
      const attempt = (r: { ok: true; state: GameState } | { ok: false }) => r.ok && ((s = r.state), true)
      for (const a of [...s.dilemmas.active]) for (const o of DILEMMA_BY_ID[a.defId].options) if (attempt(resolveDilemma(s, a.uid, o.id))) break
      for (let more = true; more; ) {
        const next = UPGRADES.map((u) => ({ u, st: upgradeStatus(s, u) })).filter((o) => !o.st.maxed && !o.st.locked && o.st.affordable).sort((a, b) => a.st.cost - b.st.cost)[0]
        more = Boolean(next && attempt(buyUpgrade(s, next.u.id)))
        bought ||= more
      }
      for (let more = true; more; ) {
        const rates = expectedRates(s)
        const next = HOUSE_PROJECTS.map((h) => ({ h, st: houseStatus(s, h, rates) })).filter((o) => !o.st.locked && o.st.affordable).sort((a, b) => a.st.cost - b.st.cost)[0]
        more = Boolean(next && attempt(buildHouse(s, next.h.id)))
        bought ||= more
      }
      for (const id of s.staffOrder) for (const k of SKILL_ORDER) if (attempt(startCourse(s, id, k))) break
      for (const shift of ['dag', 'aften', 'natt'] as const) attempt(suggestShift(s, shift))
      idle = bought ? 0 : idle + 1
      longestIdle = Math.max(longestIdle, idle)
      if (canRotate(s)) {
        const r = rotateWard(s, { wardType: 'demens', keepStaff: staffByMerit(s).slice(0, 3) })
        if (r.ok) {
          s = r.state
          rotations++
        }
      }
    }
    expect(rotations).toBeGreaterThanOrEqual(1)
    // Aldri mer enn et par timer mellom hver gang noe blir bedre for godt.
    expect(longestIdle).toBeLessThanOrEqual(3)
    for (const p of HOUSE_PROJECTS) expect(s.house[p.id]).toBeGreaterThan(3)
  }, 20_000)

  it('gir en ekstravakt samme nytte sent som tidlig: den måles i egen inntjening', () => {
    const gain = (s: GameState) => {
      const r = timeSkip(s, 'ekstravakt_4')
      return r.ok ? r.gained.budget / incomeRates(s).budget : 0
    }
    const early = gain(rich({ tier: 1 }))
    const late = gain(rich({ tier: 5, house: { hage: 400, kjokken: 400, bibliotek: 300, opplaering: 300 } }))
    // Vaktene svinger, men nytten er i samme størrelsesorden hele veien.
    expect(late / early).toBeGreaterThan(0.4)
    expect(late / early).toBeLessThan(2.5)
  })
})
