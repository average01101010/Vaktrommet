import type { FurniDef, FurniFamily } from '../types'
import { ASTRID } from './astrid'
import { BESTEMOR } from './bestemor'
import { FURU } from './furu'
import { KOMMUNAL } from './kommunal'
import { SAER } from './saer'
import { TEAK } from './teak'

/** Ting som passer i alle rom, uansett stil. */
const FELLES: FurniDef[] = [
  {
    id: 'felles.plante',
    name: 'Stueplante',
    family: 'felles',
    kind: 'plante',
    size: [1, 1],
    height: 1.45,
    palette: { pot: '#B5653A', leaf: '#3F8A63' },
    parts: [
      { t: 'cyl', at: [0.35, 0.35, 0], r: 0.19, r2: 0.25, h: 0.34, color: '$pot' },
      { t: 'cyl', at: [0.35, 0.35, 0.3], r: 0.26, h: 0.05, color: '$pot', tone: 0.1, bias: 0.01 },
      { t: 'cyl', at: [0.35, 0.35, 0.35], r: 0.22, h: 0.005, color: '#5A3B26', bias: 0.02 },
      { t: 'cyl', at: [0.35, 0.35, 0.35], r: 0.025, h: 0.5, color: '#6B4A2C', bias: 0.03 },
      { t: 'leaf', at: [0.35, 0.35, 0.95], r: 0.24, color: '$leaf', bias: 0.04 },
      { t: 'leaf', at: [0.26, 0.42, 1.18], r: 0.16, color: '#56A078', bias: 0.05 },
      { t: 'leaf', at: [0.45, 0.3, 1.3], r: 0.12, color: '#6FAE7E', bias: 0.06 },
    ],
  },
  {
    id: 'felles.fillerye',
    name: 'Fillerye',
    family: 'felles',
    kind: 'teppe',
    size: [2, 3],
    height: 0.02,
    layer: 'gulv',
    palette: { fabric: '#C9D6C8', accent: '#C2453B' },
    parts: [
      { t: 'box', at: [0.07, 0.03, 0], size: [1.26, 2.04, 0.008], color: '#F4EEE2', bias: -9, top: { k: 'fringe' } },
      { t: 'box', at: [0.07, 0.1, 0.008], size: [1.26, 1.9, 0.01], color: '$fabric', bias: -8.9, top: { k: 'stripes', dir: 'x', size: 11, color: '$accent' } },
    ],
  },
]

export const CATALOG: FurniDef[] = [...KOMMUNAL, ...FURU, ...TEAK, ...BESTEMOR, ...FELLES, ...SAER, ...ASTRID]

export const FURNI: Record<string, FurniDef> = Object.fromEntries(CATALOG.map((def) => [def.id, def]))

export const FAMILIES: { id: FurniFamily; name: string }[] = [
  { id: 'furu', name: 'Furuhytta' },
  { id: 'teak', name: 'Teak fra 60-tallet' },
  { id: 'bestemor', name: 'Bestemors stue' },
  { id: 'felles', name: 'Tekstil og grønt' },
  { id: 'saer', name: 'Særstykker' },
  { id: 'kommunal', name: 'Kommunens standard' },
  { id: 'astrid', name: 'Astrids ting' },
]
