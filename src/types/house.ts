import type { CurrencyId } from './economy'
import type { Modifiers } from './upgrades'

/** Husets fellesprosjekter. Hører til hele huset, ikke avdelingen du leder nå. */
export type HouseProjectId = 'hage' | 'kjokken' | 'bibliotek' | 'opplaering'

export type HouseLevels = Record<HouseProjectId, number>

export interface HouseProjectDef {
  id: HouseProjectId
  name: string
  blurb: string
  currency: Exclude<CurrencyId, 'kaffekopper'>
  /** Hva ett nivå gir, i klartekst. */
  effectText: string
  /** Hva nivåene gir til sammen akkurat nå, f.eks. «+24 % budsjett». */
  describe: (level: number) => string
  /** Andel av grunnbudsjettet hvert nivå gir. Legges i samme pott som renommé, se modifiersFor. */
  budgetPerLevel?: number
  apply?: (m: Modifiers, level: number) => void
  /** Navngitte etapper, ett navn per `HOUSE_STAGE` nivåer. Etter den siste telles de videre. */
  stages: string[]
}
