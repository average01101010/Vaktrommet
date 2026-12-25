import type { HouseLevels, HouseProjectDef, HouseProjectId } from '@/types'

/**
 * Husets fellesprosjekter: det endeløse laget i økonomien.
 *
 * Avdelingens oppgraderinger (data/upgrades.ts) er en liste med en slutt, og
 * nullstilles ved overlevering. Husprosjektene har ikke noe øverste nivå og
 * følger deg videre, så det alltid finnes noe å spare til – uansett hvor
 * lenge man har spilt.
 *
 * To feil skal ikke kunne oppstå, og testene i engine/economy.test.ts passer
 * på begge:
 *  - Veggen: at neste nivå koster så mye at det ikke er vits i å spille.
 *  - Tomrommet: at alt er kjøpt og pengene hoper seg opp.
 *
 * Prisen vokser som en potens av nivået (ikke eksponentielt). Alle varige
 * pengebonuser legges sammen i én pott i stedet for å ganges med hverandre, så
 * inntekten vokser jevnt. Da øker ventetiden svært sakte: ti ganger flere
 * nivåer gir om lag dobbel ventetid.
 */
export const HOUSE_COST = { budget: 60_000, fagpoeng: 700, exp: 1.3 } as const

/** Så mange nivåer er det i hver etappe. */
export const HOUSE_STAGE = 10

/** Prosjektene åpner når avdelingen har fått stabil drift. */
export const HOUSE_MIN_TIER = 1

/** Nærmer seg `max` uten å nå det – for effekter som ellers ville ødelagt balansen. */
const saturate = (level: number, max: number, half: number): number => (max * level) / (level + half)

const pct = (v: number): string => `${(v * 100).toFixed(v < 0.1 ? 1 : 0).replace('.', ',')} %`

export const HOUSE_PROJECTS: HouseProjectDef[] = [
  {
    id: 'hage',
    name: 'Hagen rundt huset',
    blurb: 'Stier uten kanter, bær å plukke og et sted å sitte i sola. Kommunen viser gjerne fram hagen.',
    currency: 'budget',
    effectText: '+2 % budsjett per nivå',
    describe: (n) => `+${pct(n * 0.02)} budsjett`,
    budgetPerLevel: 0.02,
    stages: ['Bed og benker', 'Bærbusker og fuglekasser', 'Dam med bru', 'Drivhus', 'Høner og kaniner', 'Frukthage', 'Lysthus', 'Badeplass med rampe'],
  },
  {
    id: 'kjokken',
    name: 'Kjøkkenet i kjelleren',
    blurb: 'Lukta av nybakt brød i trappa. De som er på jobb får også mat.',
    currency: 'budget',
    effectText: 'Bedre restitusjon og lavere stress for alle ansatte',
    describe: (n) => `+${pct(saturate(n, 0.3, 30))} restitusjon, −${pct(saturate(n, 0.18, 30))} stress`,
    apply: (m, n) => {
      m.recoveryMult *= 1 + saturate(n, 0.3, 30)
      m.stressMult *= 1 - saturate(n, 0.18, 30)
    },
    stages: ['Brødbakst hver morgen', 'Suppekjelen', 'Urtekarmer', 'Kaffebar for besøkende', 'Røykeovn', 'Syltebod', 'Selskapsrom', 'Bakeri for hele bygda'],
  },
  {
    id: 'bibliotek',
    name: 'Fagbiblioteket',
    blurb: 'Bøker, hefter og et bord der man får sitte i fred. Alle etasjene bruker det.',
    currency: 'fagpoeng',
    effectText: '+2 % erfaring og +1 % raskere kurs per nivå',
    describe: (n) => `+${pct(n * 0.02)} erfaring, ${pct(n * 0.01)} raskere kurs`,
    apply: (m, n) => {
      m.xpMult *= 1 + n * 0.02
      m.courseSpeedMult *= 1 + n * 0.01
    },
    stages: ['To hyller', 'Lesebord', 'Tidsskrifter', 'Lydbøker', 'Studierom', 'Fagarkiv', 'Foredragssal', 'Forskningsgruppe'],
  },
  {
    id: 'opplaering',
    name: 'Opplæringsetasjen',
    blurb: 'Lærlinger, studenter og kolleger fra nabokommunene lærer her – og kommunene betaler for det.',
    currency: 'fagpoeng',
    effectText: '+1 % budsjett per nivå',
    describe: (n) => `+${pct(n * 0.01)} budsjett`,
    budgetPerLevel: 0.01,
    stages: ['Øvingsrom', 'Simuleringsdukke', 'Lærlingordning', 'Studentpraksis', 'Kveldskurs', 'Fagprøver', 'Sommerskole', 'Høgskoleavtale'],
  },
]

export const HOUSE_BY_ID = Object.fromEntries(HOUSE_PROJECTS.map((p) => [p.id, p])) as Record<HouseProjectId, HouseProjectDef>

export const emptyHouse = (): HouseLevels => ({ hage: 0, kjokken: 0, bibliotek: 0, opplaering: 0 })

/** Prisen på neste nivå når prosjektet er på `level`. */
export function houseCost(def: Pick<HouseProjectDef, 'currency'>, level: number): number {
  const raw = HOUSE_COST[def.currency] * Math.pow(level + 1, HOUSE_COST.exp)
  const step = Math.pow(10, Math.max(0, Math.floor(Math.log10(raw)) - 2))
  return Math.round(raw / step) * step
}

/** Etappen prosjektet er i: navn, nummer og hvor langt man er kommet i den. */
export function houseStage(def: HouseProjectDef, level: number): { name: string; index: number; into: number } {
  const index = Math.floor(level / HOUSE_STAGE)
  const name = def.stages[index] ?? `${def.stages[def.stages.length - 1]}, byggetrinn ${index - def.stages.length + 2}`
  return { name, index, into: level % HOUSE_STAGE }
}
