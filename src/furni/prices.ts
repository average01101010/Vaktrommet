import { FURNI } from './catalog'
import type { FurniDef, FurniFamily } from './types'

/**
 * Hva møblene koster. Prisene står for seg, utenfor oppskriftene: et møbel er
 * for alltid, men prisen på det kan endres.
 */
export interface Price {
  budget?: number
  kaffekopper?: number
}

const BY_KIND: Record<FurniDef['kind'], number> = {
  seng: 9000,
  kommode: 7500,
  stol: 5500,
  lampe: 4000,
  nattbord: 3500,
  plante: 2000,
  teppe: 3000,
  musikk: 12000,
  pynt: 12000,
}

const SPECIAL: Record<string, Price> = {
  'saer.kakkelovn': { kaffekopper: 45 },
  'saer.piano': { kaffekopper: 60 },
  'saer.gulvur': { kaffekopper: 35 },
  'saer.himmelseng': { kaffekopper: 90 },
  'saer.sjeselong': { kaffekopper: 55 },
  'saer.jukeboks': { kaffekopper: 70 },
  'saer.bibliotek': { kaffekopper: 65 },
  'saer.flygel': { kaffekopper: 120 },
  'jul.tre': { kaffekopper: 40 },
  'jul.peis': { kaffekopper: 60 },
  'jul.stol': { kaffekopper: 45 },
  'jul.pepperkakehus': { kaffekopper: 25 },
  'jul.spark': { kaffekopper: 35 },
  'jul.stake': { kaffekopper: 25 },
  'jul.teppe': { kaffekopper: 20 },
  'hage.huske': { kaffekopper: 40 },
  'hage.drivhus': { kaffekopper: 50 },
  'sjo.seng': { kaffekopper: 55 },
  'felles.radio': { budget: 4500 },
  'sjo.livboye': { budget: 4500 },
  'hage.sofa': { budget: 9500 },
}

/** Tingene til hovedpersonene og gavene fra beboerne kan ikke kjøpes. */
export const NOT_FOR_SALE: ReadonlySet<FurniFamily> = new Set(['astrid', 'halvard', 'grete', 'gave'])

/** Prisen på et møbel, eller `null` for ting som ikke er til salgs. */
export function priceOf(id: string): Price | null {
  const def = FURNI[id]
  if (!def || NOT_FOR_SALE.has(def.family)) return null
  if (SPECIAL[id]) return SPECIAL[id]
  // Kommunens standard finnes på lageret og koster lite.
  const base = BY_KIND[def.kind]
  return { budget: def.family === 'kommunal' ? Math.round(base / 5 / 100) * 100 : base }
}

const SURFACE_PRICE: Record<string, Price> = {
  himmel: { budget: 4000 },
  fersken: { budget: 4000 },
  lavendel: { budget: 4000 },
  striper: { budget: 9000 },
  blomster: { budget: 14000 },
  panel: { budget: 18000 },
  fjellblomst: { kaffekopper: 25 },
  rutete: { budget: 8000 },
  malt: { budget: 12000 },
  fiskebein: { budget: 20000 },
}

export const surfacePrice = (id: string): Price | null => SURFACE_PRICE[id] ?? null
