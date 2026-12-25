import { UNIFORM_BY_ID, wardrobeItem, wardrobeKey } from '@/data/wardrobe'
import { repairCare, repairCat } from './care'
import { ownsWardrobe, repairLook } from './wardrobe'
import { BALANCE, SHIFT_ORDER } from '@/data/balance'
import { ABSENCES } from '@/data/absence'
import { DILEMMA_BY_ID } from '@/data/dilemmas'
import { STARTER_SYNERGY_IDS, SYNERGY_BY_ID } from '@/data/synergies'
import { SKILL_ORDER } from '@/data/professions'
import { emptyUpgradeLevels } from '@/data/upgrades'
import { WARD_TYPES } from '@/data/wards'
import type { DilemmaSubject, GameState, StaffId, StaffMember } from '@/types'
import { syncGaps } from './absence'
import { pickSubject, usesResident } from './dilemmas'
import { bedsFor, modifiersFor } from './modifiers'
import { syncResidents } from './residents'
import { defaultHome, repairHome, settleStoryResidents, syncRooms } from './rooms'
import { createInitialState, STATE_VERSION } from './simulation'
import { emptySkills } from './staffFactory'

type Json = Record<string, unknown>

const isObject = (v: unknown): v is Json => typeof v === 'object' && v !== null && !Array.isArray(v)

/**
 * Fyller `saved` med standardverdier fra `defaults`: manglende felter legges
 * til, felter med feil type erstattes, og ukjente felter fjernes. Lister og
 * oppslagstabeller (stab, oppgraderinger) håndteres eksplisitt av kalleren.
 */
function fill<T>(saved: unknown, defaults: T): T {
  if (Array.isArray(defaults)) return (Array.isArray(saved) ? saved : defaults) as T
  if (isObject(defaults)) {
    const src = isObject(saved) ? saved : {}
    const out: Json = {}
    for (const key of Object.keys(defaults)) out[key] = fill(src[key], (defaults as Json)[key])
    return out as T
  }
  if (defaults === null) return (saved === undefined ? null : saved) as T
  return (typeof saved === typeof defaults && !(typeof saved === 'number' && Number.isNaN(saved)) ? saved : defaults) as T
}

const staffTemplate = (id: StaffId): StaffMember => ({
  id,
  name: 'Ukjent ansatt',
  profession: 'assistent',
  rarity: 'vanlig',
  skills: emptySkills(),
  stamina: 66,
  energy: 66,
  stress: 20,
  level: 1,
  xp: 0,
  trait: null,
  absence: null,
    strain: 0,
  course: null,
  avatar: { skin: 0, hair: 0, hairStyle: 0, accessory: 0 },
  badgeNo: '00000',
  hiredAt: 0,
})

/**
 * Løfter en lagret spilltilstand – av hvilken som helst eldre versjon – til
 * dagens GameState uten å nullstille spilleren. Nye felter får trygge
 * standardverdier; det spilleren har opparbeidet beholdes.
 *
 * Funksjonen er idempotent og kjøres ved hver innlasting, også når versjonen
 * stemmer, slik at en skadet eller delvis lagring aldri krasjer spillet.
 */
export function migrateGameState(raw: unknown, nowMs: number): GameState {
  if (!isObject(raw)) return createInitialState(nowMs)
  const defaults = createInitialState(nowMs, typeof raw.rng === 'number' ? raw.rng : nowMs)
  const fromVersion = typeof raw.version === 'number' ? raw.version : 1

  const d = fill(raw, defaults)
  d.version = STATE_VERSION
  d.rng = typeof raw.rng === 'number' ? raw.rng : defaults.rng

  // ---- Stab: behold akkurat de ansatte spilleren har, fyll manglende felter ----
  const staff: Record<StaffId, StaffMember> = {}
  if (isObject(raw.staff)) {
    for (const [id, value] of Object.entries(raw.staff)) {
      if (!isObject(value)) continue
      const s = fill(value, staffTemplate(id))
      s.id = id
      for (const skill of SKILL_ORDER) s.skills[skill] = Math.max(0, Math.min(BALANCE.skillCeiling, s.skills[skill]))
      s.energy = Math.max(0, Math.min(s.stamina, s.energy))
      // v7: fravær er et eget objekt. En eldre sykmelding (sickUntil) føres over med riktig varighet.
      const a = s.absence as unknown
      const validAbsence = isObject(a) && typeof a.kind === 'string' && a.kind in ABSENCES && typeof a.startsAt === 'number' && typeof a.endsAt === 'number'
      if (!validAbsence) s.absence = null
      if (!s.absence && typeof value.sickUntil === 'number' && value.sickUntil > d.minute) {
        const long = value.sickUntil - d.minute > 3 * 24 * 60
        s.absence = { kind: long ? 'langtidssyk' : 'egenmelding', startsAt: Math.min(d.minute, value.sickUntil), endsAt: value.sickUntil }
      }
      s.strain = Math.max(0, Math.min(BALANCE.strainMax, s.strain))
      staff[id] = s
    }
  }
  if (Object.keys(staff).length === 0) {
    d.staff = defaults.staff
    d.staffOrder = defaults.staffOrder
  } else {
    d.staff = staff
    const order = (Array.isArray(raw.staffOrder) ? raw.staffOrder : []).filter(
      (id): id is StaffId => typeof id === 'string' && id in staff,
    )
    for (const id of Object.keys(staff)) if (!order.includes(id)) order.push(id)
    d.staffOrder = order
  }

  // ---- Turnus: fem plasser per vakt, kun ansatte som finnes ----
  for (const shift of SHIFT_ORDER) {
    const row = isObject(raw.roster) && Array.isArray(raw.roster[shift]) ? (raw.roster[shift] as unknown[]) : []
    d.roster[shift] = Array.from({ length: BALANCE.maxSlots }, (_, i) => {
      const id = row[i]
      return typeof id === 'string' && id in d.staff ? id : null
    })
  }
  d.monetization.rosterTemplates = d.monetization.rosterTemplates.filter(
    (t) => isObject(t) && isObject(t.roster) && SHIFT_ORDER.every((sh) => Array.isArray(t.roster[sh])),
  )

  // ---- Oppslagstabeller: nye nøkler får nivå 0 ----
  d.upgrades = { ...emptyUpgradeLevels(), ...(isObject(raw.upgrades) ? fill(raw.upgrades, emptyUpgradeLevels()) : {}) }
  if (!(d.wardType in WARD_TYPES)) d.wardType = 'sykehjem'
  d.tier = Math.max(0, Math.min(5, Math.floor(d.tier)))

  // ---- Tid: minuttet må ligge på et helt steg; framtidig tidsstempel nulles ----
  d.minute = Math.max(0, Math.floor(d.minute / BALANCE.stepMin) * BALANCE.stepMin)
  if (d.lastTickAt > nowMs) d.lastTickAt = nowMs

  // ---- Dilemmaer som ikke finnes lenger, tas ned ----
  d.dilemmas.active = d.dilemmas.active.filter((a) => isObject(a) && typeof a.defId === 'string' && a.defId in DILEMMA_BY_ID)

  d.dilemmas.followUps = d.dilemmas.followUps.filter(
    (f) => isObject(f) && typeof f.defId === 'string' && f.defId in DILEMMA_BY_ID && typeof f.dueAt === 'number',
  )
  d.dilemmas.recent = d.dilemmas.recent.filter((id) => typeof id === 'string').slice(-BALANCE.dilemmaRecent)

  // ---- Oppdagelsesboka: bare kjente synergier, og startkunnskapen er alltid med ----
  const known = (ids: unknown[]) => ids.filter((id): id is string => typeof id === 'string' && id in SYNERGY_BY_ID)
  d.discoveries.synergies = [...new Set([...STARTER_SYNERGY_IDS, ...known(d.discoveries.synergies)])]
  d.discoveries.unseen = known(d.discoveries.unseen).filter((id) => d.discoveries.synergies.includes(id))
  d.thanks.cards = d.thanks.cards.filter((c) => isObject(c) && typeof c.from === 'string' && typeof c.text === 'string')

  // ---- v1 → v2 ----
  if (fromVersion < 2) {
    // Tilsynet målte sum av timer i v1; ukens resultat starter på nytt som snitt per vakt.
    d.inspection.scoreSum = 0
    d.inspection.shifts = 0
    d.inspection.claimed = []
    // Vaktrapporten og akkumulatoren fikk nye felter (fylt med 0 av fill()).
  }

  // Forrige vaktrapport ligger bak en nullbar referanse og må fylles for seg.
  if (isObject(d.shift.last)) {
    d.shift.last = fill(d.shift.last, {
      id: 0, shift: 'dag', day: 1, fagpoeng: 0, budget: 0, avvik: 0, avgCoverage: 0,
      inspectionScore: 0, synergyIds: [], doubled: false, seen: true,
    } as NonNullable<GameState['shift']['last']>)
  } else {
    d.shift.last = null
  }

  // ---- v10: rom, møbler og hovedpersoner ----
  // Rommene er en oppslagstabell, så fill() kan ikke brukes på dem.
  const savedHome = isObject(raw.home) ? raw.home : null
  d.home = defaultHome()
  if (savedHome) {
    if (isObject(savedHome.rooms)) d.home.rooms = structuredClone(savedHome.rooms) as GameState['home']['rooms']
    if (isObject(savedHome.storage)) d.home.storage = { ...savedHome.storage } as Record<string, number>
    if (Array.isArray(savedHome.surfaces)) d.home.surfaces = savedHome.surfaces.filter((s): s is string => typeof s === 'string')
    repairHome(d.home)
    d.home.me = repairLook(savedHome.me)
    d.home.cat = repairCat(savedHome.cat)
    if (Array.isArray(savedHome.wardrobe)) d.home.wardrobe = [...new Set(savedHome.wardrobe.filter((k): k is string => typeof k === 'string' && Boolean(wardrobeItem(k))))]
    if (typeof savedHome.uniform === 'string' && savedHome.uniform in UNIFORM_BY_ID && ownsWardrobe(d, wardrobeKey('uniform', savedHome.uniform))) d.home.uniform = savedHome.uniform
  }
  syncRooms(d, bedsFor(modifiersFor(d)))

  // ---- Beboere: eldre lagringer har ingen – ta inn et fullt belegg nå ----
  const hadResidents = Array.isArray(raw.residents) && raw.residents.length > 0
  if (!hadResidents) {
    d.residents = []
    syncResidents(d, modifiersFor(d), true)
  } else {
    d.residents = d.residents.filter(
      (r) => isObject(r) && typeof r.profile === 'string' && typeof r.dischargeAt === 'number' && typeof r.room === 'number',
    )
  }

  settleStoryResidents(d)
  d.care = repairCare(raw.care)

  // ---- v9: oppstartssjekklista er for nye spillere. Den som alt har spilt, slipper den. ----
  if (fromVersion < 9) {
    const experienced = d.lifetime.shiftsCompleted >= 1 || d.lifetime.dilemmasResolved >= 1 || d.prestige.rotations > 0
    if (experienced) {
      d.onboarding = { filledShift: true, resolvedDilemma: true, trainedOrUpgraded: true, claimedReport: true, dismissed: true, full: true }
      d.onboardingClaimed = true
    }
  }

  // ---- v8: ulukkede avvik og pårørendesamtaler. Eldre avvik regnes som behandlet. ----
  d.ward.openAvvik = Math.max(0, Math.floor(d.ward.openAvvik))
  d.ward.nextOfKinReadyAt = Math.max(0, Math.min(d.ward.nextOfKinReadyAt, d.minute + BALANCE.meetingCooldownHours * 60))
  d.shift.current.inspectionBonus = Math.max(0, d.shift.current.inspectionBonus)

  // ---- Hull i turnusen: bare gyldige, og regnet ut på nytt mot dagens turnus og fravær ----
  d.gaps = d.gaps.filter(
    (g) => isObject(g) && typeof g.id === 'number' && typeof g.slot === 'number' && typeof g.until === 'number' && typeof g.staffId === 'string' && g.staffId in d.staff,
  )
  syncGaps(d, modifiersFor(d))

  // ---- Innstillinger: musikkbryteren er ny (v6) og arver valget spilleren hadde for lyd ----
  const savedSettings = isObject(raw.settings) ? raw.settings : {}
  if (typeof savedSettings.music !== 'boolean') d.settings.music = d.settings.sound

  // ---- Lapper som handler om en beboer, må vite hvem ----
  // Eldre lagringer hadde navnet skrevet rett i teksten; nå settes en av dagens beboere inn.
  const validSubject = (v: unknown): v is DilemmaSubject =>
    isObject(v) && typeof v.name === 'string' && typeof v.room === 'number' && typeof v.residentId === 'number'
  for (const note of d.dilemmas.active) {
    if (validSubject(note.subject)) continue
    delete note.subject
    const subject = usesResident(DILEMMA_BY_ID[note.defId]) ? pickSubject(d, DILEMMA_BY_ID[note.defId]) : undefined
    if (subject) note.subject = subject
  }
  for (const f of d.dilemmas.followUps) if (!validSubject(f.subject)) delete f.subject

  return d
}
