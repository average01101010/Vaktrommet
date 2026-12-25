import type { FurniDef, FurniFamily, Part } from '../types'
import { ASTRID } from './astrid'
import { BESTEMOR } from './bestemor'
import { FURU } from './furu'
import { GAVE } from './gave'
import { HAGE } from './hage'
import { GRETE, HALVARD } from './historier'
import { JUL } from './jul'
import { KOMMUNAL } from './kommunal'
import { SAER } from './saer'
import { SJO } from './sjo'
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
  {
    id: 'felles.radio',
    name: 'Radio på krakk',
    family: 'felles',
    kind: 'musikk',
    size: [1, 1],
    height: 0.86,
    palette: { wood: '#C49A66', body: '#7FB0B8', metal: '#C9A24A' },
    parts: [
      ...([[0.18, 0.2, 0.04, 0.04], [0.52, 0.2, -0.04, 0.04], [0.18, 0.52, 0.04, -0.04], [0.52, 0.52, -0.04, -0.04]] as [number, number, number, number][]).map(([x, y, lx, ly]): Part => ({ t: 'cyl', at: [x, y, 0], r: 0.02, r2: 0.028, h: 0.42, lean: [lx, ly], color: '$wood', tone: -0.1, bias: -0.35 })),
      { t: 'cyl', at: [0.35, 0.36, 0.42], r: 0.27, h: 0.04, color: '$wood' },
      { t: 'box', at: [0.15, 0.28, 0.46], size: [0.4, 0.15, 0.24], color: '$body', bias: 0.3, front: { k: 'slats', n: 6, top: 5, bottom: 5, gap: 'rgba(30,50,54,0.4)' }, back: { k: 'panel', margin: 4 } },
      { t: 'box', at: [0.19, 0.33, 0.7], size: [0.32, 0.03, 0.05], color: '$metal', bias: 0.32 },
      { t: 'cyl', at: [0.52, 0.32, 0.7], r: 0.007, h: 0.14, lean: [0.09, 0], color: '$metal', bias: 0.33 },
    ],
  },
  {
    id: 'felles.rundteppe',
    name: 'Rundt ullteppe',
    family: 'felles',
    kind: 'teppe',
    size: [2, 2],
    height: 0.02,
    layer: 'gulv',
    palette: { outer: '#7C8A4A', mid: '#F3E7D0', inner: '#D9826B' },
    parts: ([[0.68, '$outer'], [0.58, '$mid'], [0.46, '$inner'], [0.34, '$mid'], [0.2, '$outer']] as [number, string][]).map(([r, color], i): Part => ({ t: 'cyl', at: [0.7, 0.7, i * 0.003], r, h: 0.003, color, bias: -9 + i * 0.01 })),
  },
]

export const CATALOG: FurniDef[] = [...KOMMUNAL, ...FURU, ...TEAK, ...BESTEMOR, ...HAGE, ...SJO, ...FELLES, ...SAER, ...JUL, ...GAVE, ...ASTRID, ...HALVARD, ...GRETE]

export const FURNI: Record<string, FurniDef> = Object.fromEntries(CATALOG.map((def) => [def.id, def]))

export const FAMILIES: { id: FurniFamily; name: string }[] = [
  { id: 'furu', name: 'Furuhytta' },
  { id: 'teak', name: 'Teak fra 60-tallet' },
  { id: 'bestemor', name: 'Bestemors stue' },
  { id: 'hage', name: 'Hagestua' },
  { id: 'sjo', name: 'Sjøbua' },
  { id: 'felles', name: 'Tekstil og grønt' },
  { id: 'saer', name: 'Særstykker' },
  { id: 'jul', name: 'Jul' },
  { id: 'kommunal', name: 'Kommunens standard' },
  { id: 'gave', name: 'Gaver fra beboerne' },
  { id: 'astrid', name: 'Astrids ting' },
  { id: 'halvard', name: 'Halvards ting' },
  { id: 'grete', name: 'Gretes ting' },
]
