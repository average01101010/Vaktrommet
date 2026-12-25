import type { FurniDef } from '../types'
import { splayedLegs } from './helpers'

/**
 * Teak fra 60-tallet: lave, slanke møbler på skrå, avsmalnende bein, med
 * skyvedører og tekstiler i sennep og oliven.
 */
const PAL = { wood: '#A8683A', fabric: '#D2A531', accent: '#7C8A4A', white: '#F3EFE6', metal: '#C9A24A' }

export const TEAK: FurniDef[] = [
  {
    id: 'teak.seng',
    name: 'Lav teakseng',
    family: 'teak',
    kind: 'seng',
    size: [1, 3],
    height: 0.82,
    palette: PAL,
    lie: { at: [0.35, 1.12], z: 0.5, head: [0, -1] },
    parts: [
      ...splayedLegs(0.1, 0.16, 0.6, 1.96, 0.2, '$wood', 0.045),
      // Bred, tilbakelent hodegavl
      { t: 'extrude', axis: 'x', at: 0, len: 0.7, profile: [[0.07, 0.2], [0.12, 0.2], [0.055, 0.8], [0.005, 0.8]], color: '$wood' },
      { t: 'box', at: [0.02, 0.08, 0.2], size: [0.66, 1.98, 0.1], color: '$wood', tone: -0.08 },
      { t: 'box', at: [0.05, 0.1, 0.3], size: [0.6, 1.94, 0.14], color: '$white', bias: 0.005 },
      { t: 'box', at: [0.12, 0.17, 0.44], size: [0.46, 0.32, 0.1], color: '#FFFFFF', bias: 0.02 },
      { t: 'box', at: [0.19, 0.3, 0.54], size: [0.32, 0.24, 0.07], color: '$accent', bias: 0.03 },
      { t: 'box', at: [0.03, 0.62, 0.44], size: [0.64, 1.4, 0.07], color: '$fabric', bias: 0.01, top: { k: 'stripes', dir: 'x', size: 13, color: 'rgba(124,82,20,0.3)' } },
    ],
  },
  {
    id: 'teak.stol',
    name: 'Hvilestol i teak',
    family: 'teak',
    kind: 'stol',
    size: [1, 1],
    height: 0.94,
    palette: PAL,
    sit: { at: [0.35, 0.42], z: 0.41 },
    parts: [
      ...splayedLegs(0.12, 0.16, 0.58, 0.6, 0.27, '$wood', 0.045),
      // Tilbakelent rygg
      { t: 'extrude', axis: 'x', at: 0.11, len: 0.48, profile: [[0.15, 0.33], [0.26, 0.33], [0.13, 0.94], [0.03, 0.94]], color: '$accent' },
      { t: 'box', at: [0.08, 0.12, 0.26], size: [0.54, 0.5, 0.06], color: '$wood' },
      { t: 'box', at: [0.11, 0.2, 0.32], size: [0.48, 0.4, 0.1], color: '$accent', tone: 0.12, bias: 0.01 },
      // Slanke armlener på stolper
      { t: 'box', at: [0.045, 0.52, 0.3], size: [0.05, 0.05, 0.2], color: '$wood', tone: -0.1 },
      { t: 'box', at: [0.605, 0.52, 0.3], size: [0.05, 0.05, 0.2], color: '$wood', tone: -0.1 },
      { t: 'box', at: [0.03, 0.14, 0.5], size: [0.08, 0.47, 0.04], color: '$wood', bias: 0.02 },
      { t: 'box', at: [0.59, 0.14, 0.5], size: [0.08, 0.47, 0.04], color: '$wood', bias: 0.02 },
      { t: 'box', at: [0.2, 0.245, 0.5], size: [0.3, 0.07, 0.22], color: '$fabric', bias: 0.03 },
    ],
  },
  {
    id: 'teak.nattbord',
    name: 'Nattbord med radio',
    family: 'teak',
    kind: 'nattbord',
    size: [1, 1],
    height: 0.8,
    palette: PAL,
    parts: [
      ...splayedLegs(0.14, 0.17, 0.56, 0.54, 0.3, '$wood', 0.05),
      { t: 'box', at: [0.08, 0.12, 0.3], size: [0.54, 0.46, 0.24], color: '$wood', front: { k: 'sliding' }, right: { k: 'panel' }, left: { k: 'panel' }, back: { k: 'panel' } },
      { t: 'box', at: [0.06, 0.1, 0.54], size: [0.58, 0.5, 0.03], color: '$wood', tone: -0.12, bias: 0.01 },
      // Reiseradio og en kopp
      { t: 'box', at: [0.13, 0.2, 0.57], size: [0.3, 0.13, 0.19], color: '#E8D2AC', bias: 0.3, front: { k: 'slats', n: 5, top: 5, bottom: 8, gap: 'rgba(60,40,20,0.4)' }, back: { k: 'panel', margin: 4 } },
      { t: 'cyl', at: [0.4, 0.2, 0.76], r: 0.012, h: 0.04, color: '$metal', bias: 0.32 },
      { t: 'cyl', at: [0.5, 0.42, 0.57], r: 0.045, r2: 0.05, h: 0.085, color: '$fabric', bias: 0.3 },
    ],
  },
  {
    id: 'teak.lampe',
    name: 'Trebeint lampe',
    family: 'teak',
    kind: 'lampe',
    size: [1, 1],
    height: 1.46,
    palette: PAL,
    light: { at: [0.35, 0.35, 1.15], r: 1.6, power: 0.8 },
    parts: [
      { t: 'cyl', at: [0.35, 0.1, 0], r: 0.018, r2: 0.024, h: 1.0, lean: [0, 0.25], color: '$wood', tone: -0.1, bias: -0.2 },
      { t: 'cyl', at: [0.12, 0.52, 0], r: 0.018, r2: 0.024, h: 1.0, lean: [0.23, -0.17], color: '$wood', tone: -0.1 },
      { t: 'cyl', at: [0.58, 0.52, 0], r: 0.018, r2: 0.024, h: 1.0, lean: [-0.23, -0.17], color: '$wood', tone: -0.1 },
      { t: 'cyl', at: [0.35, 0.35, 0.97], r: 0.05, h: 0.07, color: '$wood', tone: -0.2, bias: 0.3 },
      { t: 'cyl', at: [0.35, 0.35, 1.04], r: 0.014, h: 0.1, color: '$metal', bias: 0.31 },
      { t: 'cyl', at: [0.35, 0.35, 1.12], r: 0.25, h: 0.3, color: '$fabric', bias: 0.32 },
      { t: 'cyl', at: [0.35, 0.35, 1.395], r: 0.255, h: 0.025, color: '$wood', tone: -0.1, bias: 0.33 },
    ],
  },
  {
    id: 'teak.kommode',
    name: 'Skjenk med platespiller',
    family: 'teak',
    kind: 'kommode',
    size: [2, 1],
    height: 1.12,
    palette: PAL,
    parts: [
      ...splayedLegs(0.12, 0.18, 1.28, 0.54, 0.22, '$wood', 0.05),
      { t: 'box', at: [0.02, 0.1, 0.22], size: [1.36, 0.5, 0.5], color: '$wood', front: { k: 'sliding' }, right: { k: 'panel' }, left: { k: 'panel' }, back: { k: 'panel', margin: 10 } },
      { t: 'box', at: [0, 0.08, 0.72], size: [1.4, 0.54, 0.03], color: '$wood', tone: -0.1, bias: 0.01, top: { k: 'grain', n: 5 } },
      // Platespiller
      { t: 'box', at: [0.12, 0.17, 0.75], size: [0.46, 0.36, 0.09], color: '#3A3E3F', bias: 0.3 },
      { t: 'cyl', at: [0.32, 0.35, 0.84], r: 0.15, h: 0.015, color: '#1C2526', bias: 0.31 },
      { t: 'cyl', at: [0.32, 0.35, 0.855], r: 0.05, h: 0.004, color: '$fabric', bias: 0.32 },
      { t: 'box', at: [0.5, 0.22, 0.84], size: [0.03, 0.2, 0.025], color: '$metal', bias: 0.33 },
      // Keramikkvase med grønt
      { t: 'cyl', at: [1.1, 0.34, 0.75], r: 0.07, r2: 0.04, h: 0.2, color: '$accent', bias: 0.3 },
      { t: 'leaf', at: [1.1, 0.34, 1.02], r: 0.1, color: '#56A078', bias: 0.34 },
      { t: 'box', at: [0.78, 0.2, 0.75], size: [0.2, 0.26, 0.03], color: '#B4432F', bias: 0.3 },
    ],
  },
]
