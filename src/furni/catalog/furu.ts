import type { FurniDef } from '../types'
import { squareLegs } from './helpers'

/**
 * Furuhytta: lyst, kraftig furutre med stolper og knotter, utskårne hjerter
 * og rødrutete tekstiler.
 */
const PAL = { wood: '#DDAA62', fabric: '#C2453B', white: '#F6F3EC', metal: '#8A8F92' }

const post = (x: number, y: number, h: number): FurniDef['parts'] => [
  { t: 'box', at: [x, y, 0], size: [0.08, 0.08, h], color: '$wood', tone: -0.06 },
  { t: 'cyl', at: [x + 0.04, y + 0.04, h], r: 0.055, r2: 0.04, h: 0.07, color: '$wood', tone: -0.16, bias: 0.05 },
]

export const FURU: FurniDef[] = [
  {
    id: 'furu.seng',
    name: 'Stolpeseng i furu',
    family: 'furu',
    kind: 'seng',
    size: [1, 3],
    height: 1.12,
    palette: PAL,
    lie: { at: [0.35, 1.1], z: 0.52, head: [0, -1] },
    parts: [
      ...post(0, 0, 1.05),
      ...post(0.62, 0, 1.05),
      { t: 'box', at: [0.08, 0.01, 0.3], size: [0.54, 0.06, 0.64], color: '$wood', front: { k: 'heart', size: 0.16, at: 0.32 } },
      { t: 'box', at: [0.02, 0.06, 0.2], size: [0.66, 1.98, 0.12], color: '$wood', tone: -0.1 },
      { t: 'box', at: [0.05, 0.08, 0.32], size: [0.6, 1.94, 0.14], color: '$white', bias: 0.005 },
      { t: 'box', at: [0.14, 0.14, 0.46], size: [0.42, 0.34, 0.1], color: '#FFFFFF', bias: 0.02 },
      { t: 'box', at: [0.03, 0.6, 0.46], size: [0.64, 1.4, 0.08], color: '$fabric', bias: 0.01, top: { k: 'checks', size: 12, color: 'rgba(255,255,255,0.55)' } },
      { t: 'box', at: [0.03, 0.6, 0.54], size: [0.64, 0.17, 0.02], color: '$white', bias: 0.03 },
      { t: 'box', at: [0.08, 2.03, 0.24], size: [0.54, 0.06, 0.34], color: '$wood', front: { k: 'panel', margin: 7 } },
      ...post(0, 2.02, 0.68),
      ...post(0.62, 2.02, 0.68),
    ],
  },
  {
    id: 'furu.stol',
    name: 'Pinnestol',
    family: 'furu',
    kind: 'stol',
    size: [1, 1],
    height: 0.98,
    palette: PAL,
    sit: { at: [0.35, 0.38], z: 0.47 },
    parts: [
      { t: 'box', at: [0.12, 0.1, 0], size: [0.06, 0.06, 0.95], color: '$wood', tone: -0.08 },
      { t: 'box', at: [0.52, 0.1, 0], size: [0.06, 0.06, 0.95], color: '$wood', tone: -0.08 },
      { t: 'box', at: [0.18, 0.11, 0.46], size: [0.34, 0.04, 0.36], color: '$wood', front: { k: 'slats', n: 3, top: 2, bottom: 2 }, back: { k: 'slats', n: 3, top: 2, bottom: 2 } },
      { t: 'box', at: [0.12, 0.095, 0.8], size: [0.46, 0.07, 0.15], color: '$wood', front: { k: 'heart', size: 0.26, at: 0.5 }, back: { k: 'heart', size: 0.26, at: 0.5 } },
      { t: 'box', at: [0.12, 0.54, 0], size: [0.06, 0.06, 0.4], color: '$wood', tone: -0.08, bias: -0.35 },
      { t: 'box', at: [0.52, 0.54, 0], size: [0.06, 0.06, 0.4], color: '$wood', tone: -0.08, bias: -0.35 },
      { t: 'box', at: [0.1, 0.1, 0.4], size: [0.5, 0.52, 0.06], color: '$wood' },
      { t: 'box', at: [0.14, 0.18, 0.46], size: [0.42, 0.4, 0.045], color: '$fabric', bias: 0.01, top: { k: 'checks', size: 9, color: 'rgba(255,255,255,0.55)' } },
    ],
  },
  {
    id: 'furu.nattbord',
    name: 'Nattbord med lysestake',
    family: 'furu',
    kind: 'nattbord',
    size: [1, 1],
    height: 0.78,
    palette: PAL,
    light: { at: [0.26, 0.3, 0.8], r: 0.9, power: 0.4 },
    parts: [
      ...squareLegs(0.1, 0.1, 0.6, 0.6, 0.12, '$wood'),
      { t: 'box', at: [0.1, 0.1, 0.12], size: [0.5, 0.5, 0.42], color: '$wood', front: { k: 'drawers', rows: 2 }, right: { k: 'panel' }, left: { k: 'panel' }, back: { k: 'panel' } },
      { t: 'box', at: [0.07, 0.07, 0.54], size: [0.56, 0.56, 0.05], color: '$wood', tone: 0.1, bias: 0.01 },
      { t: 'cyl', at: [0.26, 0.3, 0.59], r: 0.06, r2: 0.035, h: 0.035, color: '$metal', bias: 0.3 },
      { t: 'cyl', at: [0.26, 0.3, 0.625], r: 0.022, h: 0.13, color: '#FBF8F1', bias: 0.31 },
      { t: 'cyl', at: [0.26, 0.3, 0.755], r: 0.016, r2: 0.002, h: 0.05, color: '#F6B33C', bias: 0.32 },
      { t: 'box', at: [0.38, 0.34, 0.59], size: [0.17, 0.2, 0.035], color: '$fabric', bias: 0.3 },
      { t: 'box', at: [0.39, 0.35, 0.625], size: [0.15, 0.18, 0.03], color: '#3F6F8F', bias: 0.31 },
    ],
  },
  {
    id: 'furu.lampe',
    name: 'Dreid gulvlampe',
    family: 'furu',
    kind: 'lampe',
    size: [1, 1],
    height: 1.5,
    palette: PAL,
    light: { at: [0.35, 0.35, 1.1], r: 1.6, power: 0.8 },
    parts: [
      { t: 'cyl', at: [0.35, 0.35, 0], r: 0.17, r2: 0.13, h: 0.05, color: '$wood', tone: -0.1 },
      { t: 'cyl', at: [0.35, 0.35, 0.05], r: 0.03, h: 1.16, color: '$wood', bias: 0.01 },
      { t: 'cyl', at: [0.35, 0.35, 0.34], r: 0.055, r2: 0.03, h: 0.07, color: '$wood', tone: -0.12, bias: 0.02 },
      { t: 'cyl', at: [0.35, 0.35, 0.27], r: 0.03, r2: 0.055, h: 0.07, color: '$wood', tone: -0.12, bias: 0.015 },
      { t: 'cyl', at: [0.35, 0.35, 0.78], r: 0.05, r2: 0.03, h: 0.06, color: '$wood', tone: -0.12, bias: 0.02 },
      { t: 'cyl', at: [0.35, 0.35, 1.18], r: 0.235, h: 0.03, color: '$white', bias: 0.03 },
      { t: 'cyl', at: [0.35, 0.35, 1.21], r: 0.23, r2: 0.11, h: 0.27, color: '$fabric', bias: 0.04 },
    ],
  },
  {
    id: 'furu.kommode',
    name: 'Furukommode',
    family: 'furu',
    kind: 'kommode',
    size: [2, 1],
    height: 1.0,
    palette: PAL,
    parts: [
      { t: 'box', at: [0.06, 0.12, 0], size: [1.28, 0.46, 0.08], color: '$wood', tone: -0.2, bias: -0.35 },
      { t: 'box', at: [0.04, 0.08, 0.08], size: [1.32, 0.54, 0.66], color: '$wood', front: { k: 'drawers', rows: 3, cols: 2 }, right: { k: 'panel' }, left: { k: 'panel' }, back: { k: 'panel', margin: 10 } },
      { t: 'box', at: [0, 0.05, 0.74], size: [1.4, 0.6, 0.05], color: '$wood', tone: 0.1, bias: 0.01, top: { k: 'grain', n: 4 } },
      { t: 'cyl', at: [0.32, 0.36, 0.79], r: 0.1, r2: 0.15, h: 0.07, color: '$wood', tone: -0.25, bias: 0.3 },
      { t: 'cyl', at: [0.3, 0.34, 0.86], r: 0.045, h: 0.05, color: '#C2453B', bias: 0.32 },
      { t: 'cyl', at: [0.37, 0.39, 0.86], r: 0.045, h: 0.05, color: '#E08A3C', bias: 0.33 },
      { t: 'box', at: [0.78, 0.2, 0.79], size: [0.24, 0.04, 0.2], color: '$wood', tone: -0.2, bias: 0.3, front: { k: 'panel', margin: 4, line: 'rgba(255,255,255,0.7)' }, back: { k: 'panel', margin: 4 } },
      { t: 'box', at: [1.1, 0.28, 0.79], size: [0.2, 0.16, 0.13], color: '$fabric', bias: 0.3, top: { k: 'checks', size: 5, color: 'rgba(255,255,255,0.5)' } },
    ],
  },
]
