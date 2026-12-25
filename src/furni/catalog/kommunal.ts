import type { FurniDef } from '../types'
import { squareLegs } from './helpers'

/**
 * Kommunens standard: laminat, stålrør og blågrått stoff. Praktisk, lett å
 * vaske, og det alle starter med. Det er dette rommene løftes fra.
 */
const PAL = { wood: '#D3CBBB', fabric: '#9BB0BC', white: '#F1F1EC', metal: '#AEB7BB' }

export const KOMMUNAL: FurniDef[] = [
  {
    id: 'kommunal.seng',
    name: 'Pleieseng',
    family: 'kommunal',
    kind: 'seng',
    size: [1, 3],
    height: 0.86,
    palette: PAL,
    lie: { at: [0.35, 1.1], z: 0.54, head: [0, -1] },
    parts: [
      ...([[0.1, 0.16], [0.6, 0.16], [0.1, 1.94], [0.6, 1.94]] as [number, number][]).map(([x, y]) => ({ t: 'cyl' as const, at: [x, y, 0] as [number, number, number], r: 0.05, h: 0.09, color: '#4B5154', bias: -0.4 })),
      { t: 'box', at: [0.12, 0.2, 0.09], size: [0.46, 1.7, 0.12], color: '$metal', tone: -0.1, bias: -0.3 },
      { t: 'box', at: [0.02, 0.01, 0.12], size: [0.66, 0.05, 0.72], color: '$wood', front: { k: 'panel', margin: 8 }, back: { k: 'panel', margin: 8 } },
      { t: 'box', at: [0.03, 0.06, 0.22], size: [0.64, 1.96, 0.1], color: '$metal' },
      { t: 'box', at: [0.05, 0.08, 0.32], size: [0.6, 1.92, 0.15], color: '$white', bias: 0.005 },
      { t: 'box', at: [0.13, 0.14, 0.47], size: [0.44, 0.34, 0.09], color: '#FFFFFF', bias: 0.02 },
      { t: 'box', at: [0.03, 0.62, 0.47], size: [0.64, 1.36, 0.07], color: '#E6EBEC', bias: 0.01, top: { k: 'stripes', dir: 'x', size: 26, color: 'rgba(110,140,155,0.35)' } },
      { t: 'box', at: [0.02, 2.02, 0.12], size: [0.66, 0.05, 0.5], color: '$wood', front: { k: 'panel', margin: 8 }, back: { k: 'panel', margin: 8 } },
    ],
  },
  {
    id: 'kommunal.stol',
    name: 'Stablestol',
    family: 'kommunal',
    kind: 'stol',
    size: [1, 1],
    height: 0.86,
    palette: PAL,
    sit: { at: [0.35, 0.38], z: 0.45 },
    parts: [
      ...([[0.15, 0.15], [0.55, 0.15], [0.15, 0.56], [0.55, 0.56]] as [number, number][]).map(([x, y]) => ({ t: 'cyl' as const, at: [x, y, 0] as [number, number, number], r: 0.018, h: 0.4, color: '$metal', bias: -0.35 })),
      { t: 'cyl', at: [0.15, 0.13, 0.4], r: 0.018, h: 0.42, color: '$metal' },
      { t: 'cyl', at: [0.55, 0.13, 0.4], r: 0.018, h: 0.42, color: '$metal' },
      { t: 'box', at: [0.13, 0.12, 0.6], size: [0.44, 0.05, 0.24], color: '$fabric', tone: -0.06 },
      { t: 'box', at: [0.12, 0.14, 0.39], size: [0.46, 0.46, 0.06], color: '$fabric' },
    ],
  },
  {
    id: 'kommunal.nattbord',
    name: 'Nattbord på hjul',
    family: 'kommunal',
    kind: 'nattbord',
    size: [1, 1],
    height: 0.76,
    palette: PAL,
    parts: [
      ...squareLegs(0.13, 0.13, 0.57, 0.57, 0.1, '#4B5154', 0.05, 0),
      { t: 'box', at: [0.12, 0.12, 0.1], size: [0.46, 0.46, 0.5], color: '$wood', front: { k: 'drawers', rows: 2, grip: 'bar', knob: 'rgba(70,80,84,0.7)' }, back: { k: 'panel' } },
      { t: 'box', at: [0.1, 0.1, 0.6], size: [0.5, 0.5, 0.03], color: '$white', bias: 0.01 },
      { t: 'cyl', at: [0.28, 0.3, 0.63], r: 0.04, r2: 0.05, h: 0.1, color: '#D7E6EC', bias: 0.3 },
      { t: 'box', at: [0.38, 0.32, 0.63], size: [0.14, 0.18, 0.04], color: '#E9EDEE', bias: 0.3 },
    ],
  },
  {
    id: 'kommunal.lampe',
    name: 'Leselampe i metall',
    family: 'kommunal',
    kind: 'lampe',
    size: [1, 1],
    height: 1.36,
    palette: PAL,
    light: { at: [0.35, 0.42, 1.05], r: 1.35, power: 0.7 },
    parts: [
      { t: 'cyl', at: [0.35, 0.35, 0], r: 0.16, h: 0.03, color: '$metal', tone: -0.2 },
      { t: 'cyl', at: [0.35, 0.35, 0.03], r: 0.016, h: 1.22, color: '$metal', bias: 0.01 },
      { t: 'cyl', at: [0.35, 0.35, 1.23], r: 0.014, h: 0.05, lean: [0, 0.14], color: '$metal', bias: 0.02 },
      { t: 'cyl', at: [0.35, 0.49, 1.08], r: 0.15, r2: 0.05, h: 0.2, color: '$white', bias: 0.03 },
    ],
  },
  {
    id: 'kommunal.skap',
    name: 'Klesskap i laminat',
    family: 'kommunal',
    kind: 'kommode',
    size: [1, 1],
    height: 1.7,
    palette: PAL,
    parts: [
      { t: 'box', at: [0.06, 0.1, 0], size: [0.58, 0.46, 0.06], color: '#8E9497', bias: -0.3 },
      { t: 'box', at: [0.04, 0.08, 0.06], size: [0.62, 0.52, 1.6], color: '$wood', front: { k: 'doors', n: 2, knob: 'rgba(70,80,84,0.75)' }, back: { k: 'panel' } },
      { t: 'box', at: [0.03, 0.07, 1.66], size: [0.64, 0.54, 0.03], color: '$white', bias: 0.01 },
    ],
  },
]
