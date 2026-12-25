import { SHOP_ITEMS } from '@/data/economy'
import { FURNI } from './catalog'
import type { FurniDef } from './types'

/**
 * Hva møblene koster. Prisene står for seg, utenfor oppskriftene: et møbel er
 * for alltid, men prisen på det kan endres.
 */
export interface Price {
  budget?: number
  kaffekopper?: number
}

/**
 * Hva et beløp i kaffekopper svarer til i kroner, regnet av den minste (og
 * dyreste) pakka. Vises alltid ved siden av prisen, så ingen må regne selv.
 */
export function kaffeInKr(cups: number): number {
  const rates = SHOP_ITEMS.filter((i) => i.kind === 'kaffekopper' && i.priceNok && i.grants?.kaffekopper).map((i) => i.priceNok! / i.grants!.kaffekopper!)
  return Math.ceil(cups * Math.max(...rates))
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
}

/** Prisen på et møbel, eller `null` for ting som ikke er til salgs. */
export function priceOf(id: string): Price | null {
  const def = FURNI[id]
  if (!def || def.family === 'astrid') return null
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
