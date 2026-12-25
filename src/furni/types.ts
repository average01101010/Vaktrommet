/**
 * Møbler som oppskrifter. En oppskrift er ren data – ingen kode – så nye
 * møbler kan legges til uten å endre spillet, og et møbel noen eier kan
 * tegnes likt for alltid. ID-en er fast og skal aldri gjenbrukes.
 *
 * Alle mål er i verdensenheter (om lag meter). Origo er hjørnet av
 * fotavtrykket lengst bak; x går mot høyre bak, y mot venstre foran, z opp.
 * Uten rotasjon vender møbelets forside mot +y, altså ut mot betrakteren.
 */

/** Sidelengden på én rute. */
export const TILE = 0.7

export type V2 = [number, number]
export type V3 = [number, number, number]

/** `#rrggbb`, eller `$navn` for en farge fra møbelets palett. */
export type Color = string

/** Dekor på en flate, hentet fra et fast utvalg (se decos.ts). */
export interface DecoSpec {
  k: string
  [param: string]: string | number | undefined
}

interface PartBase {
  color: Color
  /** Lysere (> 0) eller mørkere (< 0) enn fargen, −1 til 1. */
  tone?: number
  /** Flytter delen i tegnerekkefølgen: negativt er bak, positivt foran. */
  bias?: number
  /** Delen sitter utenpå denne siden, og tegnes bare når siden vender mot betrakteren. */
  on?: 'front' | 'back' | 'left' | 'right'
}

export interface BoxPart extends PartBase {
  t: 'box'
  at: V3
  size: V3
  /** Dekor på flatene. `front` er siden mot +y, `right` mot +x. */
  front?: DecoSpec
  back?: DecoSpec
  left?: DecoSpec
  right?: DecoSpec
  top?: DecoSpec
}

/** Sylinder, kjegle eller skrå stolpe: `r2` er radien øverst, `lean` forskyver toppen. */
export interface CylPart extends PartBase {
  t: 'cyl'
  at: V3
  r: number
  h: number
  r2?: number
  lean?: V2
}

/** Boks som smalner eller skrår: bunnflaten ved `at`, toppflaten ved `top`. */
export interface FrustumPart extends PartBase {
  t: 'frustum'
  at: V3
  size: V2
  top: { at: V2; size: V2 }
  h: number
}

/** Et omriss på gulvet som trekkes rett opp – for buede fronter og mangekanter. */
export interface PrismPart extends PartBase {
  t: 'prism'
  pts: V2[]
  z: number
  h: number
}

/**
 * Et omriss i et loddrett plan som trekkes ut langs en akse – for buede
 * gavler og tilbakelente rygger. Med `axis: 'y'` ligger omrisset i x–z-planet
 * og trekkes fra `at` til `at + len` langs y; med 'x' er det omvendt.
 */
export interface ExtrudePart extends PartBase {
  t: 'extrude'
  axis: 'x' | 'y'
  at: number
  len: number
  /** Punkter [u, z], der u er aksen på tvers av uttrekket. */
  profile: V2[]
}

/** Bladverk: en myk klynge blader. */
export interface LeafPart extends PartBase {
  t: 'leaf'
  at: V3
  r: number
}

export type Part = BoxPart | CylPart | FrustumPart | PrismPart | ExtrudePart | LeafPart

export type FurniFamily = 'kommunal' | 'furu' | 'teak' | 'bestemor' | 'felles' | 'saer' | 'gave' | 'hage' | 'sjo' | 'jul' | 'astrid' | 'halvard' | 'grete'
export type FurniKind = 'seng' | 'stol' | 'nattbord' | 'lampe' | 'kommode' | 'plante' | 'teppe' | 'musikk' | 'pynt'

export interface FurniDef {
  /** Fast ID – `familie.navn`. Endres aldri etter at møbelet er lagt ut. */
  id: string
  name: string
  family: FurniFamily
  kind: FurniKind
  /** Fotavtrykk i ruter [bredde langs x, dybde langs y] uten rotasjon. */
  size: V2
  /** Høyeste punkt, i enheter. Brukes til innsyn og til miniatyrer. */
  height: number
  /** Tepper ligger på gulvet: de kan gås på og ha møbler oppå seg. */
  layer?: 'gulv'
  palette: Record<string, string>
  parts: Part[]
  /** Hvor en figur sitter. */
  sit?: { at: V2; z: number }
  /** Hvor en figur ligger, og retningen hodet peker. */
  lie?: { at: V2; z: number; head: V2 }
  /** Lyskilde som tennes om kvelden. */
  light?: { at: V3; r: number; power: number }
}

export type Rot = 0 | 1 | 2 | 3

/** Et møbel satt ut i et rom. */
export interface Placement {
  uid: number
  id: string
  /** Ruta til hjørnet lengst bak. */
  x: number
  y: number
  rot: Rot
}
