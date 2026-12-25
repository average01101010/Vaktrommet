import { describe, expect, it } from 'vitest'
import { HOUSE_BY_ID, HOUSE_STAGE } from '@/data/house'
import { buildFloorPlan } from './floorPlan'
import { behindHouse, buildGarden, GARDEN_D, GARDEN_FULL, gardenStep, nextInGarden, PARKING, pathY, seasonOf, wayAcross, wayIn, wayOut } from './gardenPlan'

const plan = buildFloorPlan('sykehjem', 14)

describe('hagen', () => {
  it('gir noe nytt å se på for hvert eneste nivå, uten slutt', () => {
    for (let n = 1; n <= GARDEN_FULL; n++) {
      const step = gardenStep(n)
      expect(step.length, `nivå ${n}`).toBeGreaterThan(0)
      expect(step[0].name, `nivå ${n}`).not.toBe('')
      expect(nextInGarden(n - 1)).toBe(step[0].name)
      expect(buildGarden(n, plan.builtW, plan.h, 'sommer').items.length).toBeGreaterThan(buildGarden(n - 1, plan.builtW, plan.h, 'sommer').items.length)
    }
    expect(nextInGarden(500)).toMatch(/\S/)
    expect(buildGarden(5000, plan.builtW, plan.h, 'host').items.length).toBe(buildGarden(GARDEN_FULL, plan.builtW, plan.h, 'host').items.length)
  })

  it('åpner hver etappe med det etappen heter', () => {
    const first = HOUSE_BY_ID.hage.stages.map((_, i) => gardenStep(i * HOUSE_STAGE + 1)[0].kind)
    expect(first).toEqual(['bed', 'baer', 'dam', 'drivhus', 'honer', 'epletre', 'lysthus', 'bad'])
  })

  it('holder alt på tomta, og stien og parkeringen åpne', () => {
    for (const it of buildGarden(GARDEN_FULL, plan.builtW, plan.h, 'var').items) {
      const label = `${it.name || it.kind} (nivå ${it.level})`
      expect(it.x, label).toBeGreaterThan(it.kind === 'bad' ? -2 : -0.1)
      expect(it.x + (it.w ?? 0), label).toBeLessThan(plan.w)
      expect(it.y, label).toBeGreaterThan(0)
      expect(it.y, label).toBeLessThan(GARDEN_D)
      // Portalen skal stå over stien, og brua over dammen ligger langs den.
      if (it.kind !== 'portal') expect(Math.abs(it.y - pathY(it.x)), label).toBeGreaterThan(0.5)
      expect(it.x > PARKING.x && it.x < PARKING.x + PARKING.w && it.y > PARKING.y, label).toBe(false)
    }
  })

  it('følger årstidene', () => {
    const at = (m: number) => seasonOf(new Date(2026, m, 15))
    expect([0, 3, 6, 9, 11].map(at)).toEqual(['vinter', 'var', 'sommer', 'host', 'vinter'])
  })

  it('har en vei ut og inn igjen som går bak huset og langs stien', () => {
    const seat: [number, number] = [7, plan.h + 1.3]
    const out = wayOut(plan.entrance[1], plan.h, seat)
    expect(out[out.length - 1]).toEqual(seat)
    expect(behindHouse(...out[0], plan.h)).toBe(true)
    const home = wayIn(plan.entrance[1], plan.h, seat)
    expect(home[home.length - 1]).toEqual(out[0])
    // Midt på veien, bak huset: rett til døra
    expect(wayIn(plan.entrance[1], plan.h, [-0.62, 8])).toHaveLength(1)
    expect(wayAcross(plan.h, seat, [7.5, plan.h + 1.4])).toHaveLength(1)
  })
})
