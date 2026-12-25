import type { Price } from '@/furni/prices'
import type { PlayerLook, Profession } from '@/types'

/**
 * Garderoben: klær og pynt til spilleren, arbeidstøy til hele avdelingen og
 * halsbånd til katten. Alt er ren pynt og gir ingen fordel i spillet. Det som
 * trengs for å ligne på seg selv (hud, hår, briller, skjegg, farger) er gratis.
 */
export type Garb = 'tunika' | 'cardigan' | 'hettegenser' | 'kjole' | 'frakk' | 'seler' | 'kaape' | 'bunad'
export type Pattern = 'prikker' | 'blomster' | 'striper' | 'strikk' | 'hjerter' | 'snofnugg'

export interface WardrobeItem {
  /** Fast ID. Endres aldri etter at plagget er lagt ut. */
  id: string
  name: string
  /** `null` er gratis og eid av alle. */
  price: Price | null
}

export interface WearDef extends WardrobeItem {
  garb: Garb
  pattern?: Pattern
  patternColor?: string
  /** Satt når plagget har sine egne farger. */
  fixed?: { top: string; trousers: string; inner?: string }
}

export const WEARS: WearDef[] = [
  { id: 'tunika', name: 'Tunika', garb: 'tunika', price: null },
  { id: 'cardigan', name: 'Cardigan', garb: 'cardigan', price: null },
  { id: 'hettegenser', name: 'Hettegenser', garb: 'hettegenser', price: null },
  { id: 'kjole', name: 'Kjole', garb: 'kjole', price: null },
  { id: 'seler', name: 'Selebukse', garb: 'seler', price: { budget: 6000 } },
  { id: 'frakk', name: 'Hvit frakk', garb: 'frakk', price: { budget: 6000 } },
  { id: 'prikker', name: 'Prikkete kjole', garb: 'kjole', pattern: 'prikker', patternColor: '#FFFDF8', price: { budget: 8000 } },
  { id: 'kaape', name: 'Morgenkåpe', garb: 'kaape', price: { budget: 8000 } },
  { id: 'marius', name: 'Strikkegenser', garb: 'tunika', pattern: 'strikk', patternColor: '#FFFDF8', price: { budget: 12000 } },
  { id: 'hagekjole', name: 'Hagekjole', garb: 'kjole', pattern: 'blomster', patternColor: '#FBE3D6', price: { kaffekopper: 18 } },
  { id: 'julegenser', name: 'Julegenser', garb: 'tunika', pattern: 'snofnugg', patternColor: '#FFFDF8', fixed: { top: '#B4372F', trousers: '#3B4A43' }, price: { kaffekopper: 18 } },
  { id: 'festdrakt', name: 'Festdrakt', garb: 'bunad', fixed: { top: '#7E2B37', trousers: '#22354A', inner: '#FFFDF8' }, price: { kaffekopper: 50 } },
]

export interface ExtraDef extends WardrobeItem {
  color?: string
}

export const EXTRAS: ExtraDef[] = [
  { id: 'ingen', name: 'Ingenting', price: null },
  { id: 'sloyfe', name: 'Sløyfe', price: null },
  { id: 'harband', name: 'Hårbånd', price: null },
  { id: 'stetoskop', name: 'Stetoskop', price: null },
  { id: 'skjerf', name: 'Skjerf', price: null },
  { id: 'perler', name: 'Perler', price: { budget: 3000 } },
  { id: 'blomst', name: 'Blomst i håret', price: { budget: 3000 } },
  { id: 'lue', name: 'Strikkelue', price: { budget: 5000 } },
  { id: 'nisselue', name: 'Nisselue', price: { kaffekopper: 10 } },
  { id: 'krans', name: 'Blomsterkrans', price: { kaffekopper: 15 } },
]

export interface UniformDef extends WardrobeItem {
  tops: Record<Profession, string>
  trousers: Record<Profession, string>
  pattern?: Pattern
  patternColor?: string
}

const four = (a: string, b: string, c: string, d: string): Record<Profession, string> => ({ sykepleier: a, vernepleier: b, helsefagarbeider: c, assistent: d })
const same = (c: string) => four(c, c, c, c)

/** Arbeidstøy for hele avdelingen. Vises på kartet og i vaktrommet. */
export const UNIFORMS: UniformDef[] = [
  { id: 'standard', name: 'Kommunens', price: null, tops: four('#2F6A80', '#2C6E59', '#CF7C40', '#8C7A5B'), trousers: four('#234E5E', '#1F4D40', '#9E5A2A', '#665840') },
  { id: 'havbris', name: 'Havbris', price: { budget: 12000 }, tops: four('#3E7FA6', '#69A7B8', '#A9CFD8', '#D9E8EA'), trousers: same('#2F4B63') },
  { id: 'fersken', name: 'Fersken', price: { budget: 12000 }, tops: four('#D9826B', '#E8A387', '#F1C4AC', '#F6DCCB'), trousers: same('#7A4B45') },
  { id: 'skogsbar', name: 'Skogsbær', price: { budget: 18000 }, tops: four('#7B3F5E', '#94476A', '#A9688C', '#C79ABB'), trousers: same('#3F2E45') },
  { id: 'prikker', name: 'Prikkete', price: { kaffekopper: 30 }, tops: four('#3F6F8C', '#4F8A72', '#D58A4E', '#B65F6E'), trousers: same('#F1ECE2'), pattern: 'prikker', patternColor: '#FFFDF8' },
  { id: 'eng', name: 'Blomstereng', price: { kaffekopper: 35 }, tops: four('#F4E6D3', '#E9EFDC', '#FBE3D6', '#E3ECF2'), trousers: four('#2F6A80', '#2C6E59', '#C2566A', '#8C7A5B'), pattern: 'blomster', patternColor: '#C2566A' },
  { id: 'striper', name: 'Marinestriper', price: { kaffekopper: 35 }, tops: same('#F6F2E8'), trousers: four('#24405C', '#2C6E59', '#B5553A', '#6B5B4B'), pattern: 'striper', patternColor: '#3F5E86' },
  { id: 'jul', name: 'Jul på avdelingen', price: { kaffekopper: 40 }, tops: four('#B4372F', '#2F6B4F', '#B4372F', '#2F6B4F'), trousers: same('#33413B'), pattern: 'snofnugg', patternColor: '#FFFDF8' },
]

/** Halsbånd og klær til katten. */
export const COLLARS: ExtraDef[] = [
  { id: 'katt.ingen', name: 'Ingenting', price: null },
  { id: 'katt.halsband', name: 'Rødt halsbånd', color: '#C2453B', price: null },
  { id: 'katt.sloyfe', name: 'Sløyfe', color: '#D98BA0', price: { budget: 3000 } },
  { id: 'katt.bjelle', name: 'Gullbjelle', color: '#E0B04A', price: { budget: 5000 } },
  { id: 'katt.genser', name: 'Strikket genser', color: '#3F7F9A', price: { kaffekopper: 15 } },
  { id: 'katt.nisse', name: 'Nisselue', color: '#B4372F', price: { kaffekopper: 12 } },
]

export const CAT_COATS: { name: string; base: string; mark: string; belly: string; kind: 'stripet' | 'ensfarget' | 'flekket' | 'maske' | 'sokker' }[] = [
  { name: 'Grå tiger', base: '#8E8C86', mark: '#5E5C58', belly: '#E9E5DC', kind: 'stripet' },
  { name: 'Rød', base: '#D98B4A', mark: '#B4662C', belly: '#F8E7D2', kind: 'stripet' },
  { name: 'Svart med sokker', base: '#33343A', mark: '#33343A', belly: '#F6F2EA', kind: 'sokker' },
  { name: 'Trefarget', base: '#F4EDE1', mark: '#C97B3C', belly: '#FFFDF8', kind: 'flekket' },
  { name: 'Hvit', base: '#F4F1EA', mark: '#DDD7CA', belly: '#FFFDF8', kind: 'ensfarget' },
  { name: 'Med maske', base: '#EADBC4', mark: '#6B4B3A', belly: '#F6EEDF', kind: 'maske' },
]

/** Fargene man kan velge mellom til klær. */
export const CLOTH_COLORS = ['#2C6E59', '#2F6A80', '#5B7FB0', '#7D6BA6', '#A85C80', '#D9826B', '#C2453B', '#CF7C40', '#E0B04A', '#8C7A5B', '#5A5F66', '#F1ECE2']
export const TROUSER_COLORS = ['#234E5E', '#1F4D40', '#3F4E63', '#5A5F66', '#6B4A3A', '#7A4B5C', '#2A2D2E', '#D8D0C0']

const byId = <T extends { id: string }>(list: T[]): Record<string, T> => Object.fromEntries(list.map((x) => [x.id, x]))
export const WEAR_BY_ID = byId(WEARS)
export const EXTRA_BY_ID = byId(EXTRAS)
export const UNIFORM_BY_ID = byId(UNIFORMS)
export const COLLAR_BY_ID = byId(COLLARS)

/** Nøkkelen en vare lagres under i garderoben. */
export type Slot = 'plagg' | 'pynt' | 'uniform' | 'katt'
export const wardrobeKey = (slot: Slot, id: string): string => (slot === 'katt' ? id : `${slot}.${id}`)

const ALL: Record<string, WardrobeItem> = {
  ...Object.fromEntries(WEARS.map((w) => [wardrobeKey('plagg', w.id), w])),
  ...Object.fromEntries(EXTRAS.map((w) => [wardrobeKey('pynt', w.id), w])),
  ...Object.fromEntries(UNIFORMS.map((w) => [wardrobeKey('uniform', w.id), w])),
  ...Object.fromEntries(COLLARS.map((w) => [wardrobeKey('katt', w.id), w])),
}
export const wardrobeItem = (key: string): WardrobeItem | undefined => ALL[key]
export const WARDROBE_KEYS = Object.keys(ALL)

export const HAIR_NAMES = ['Kort', 'Sideskill', 'Langt', 'Knute', 'Krøller', 'Hijab', 'Tynt', 'Hestehale', 'Bob', 'Fletter', 'Stort og krøllete']
export const GLASSES_NAMES = ['Uten', 'Runde', 'Katteøyne']
export const BEARD_NAMES = ['Uten', 'Kort skjegg', 'Helskjegg']

export const DEFAULT_LOOK: PlayerLook = { name: '', skin: 1, hair: 1, hairStyle: 7, glasses: 0, beard: 0, wear: 'cardigan', color: 0, trousers: 2, extra: 'ingen' }
