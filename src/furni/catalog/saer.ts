import type { FurniDef, V2 } from '../types'
import { arch, turnedFeet } from './helpers'

/**
 * Særstykker: store ting med mye detalj, som setter preg på et helt rom.
 * De koster kaffekopper. Ingen ønsker fra beboerne krever dem.
 */
const hood: V2[] = [[0.1, 1.5], ...arch(0.1, 0.6, 1.72, 1.88, 6), [0.6, 1.5]]

export const SAER: FurniDef[] = [
  {
    id: 'saer.kakkelovn',
    name: 'Grønn kakkelovn',
    family: 'saer',
    kind: 'pynt',
    size: [1, 1],
    height: 1.72,
    palette: { tile: '#4E8A72', dark: '#2C5A4A', metal: '#C9A24A' },
    light: { at: [0.35, 0.6, 0.4], r: 1.3, power: 0.65 },
    parts: [
      ...turnedFeet(0.13, 0.15, 0.57, 0.55, 0.1, '$metal', 0.04),
      { t: 'box', at: [0.04, 0.06, 0.1], size: [0.62, 0.58, 0.08], color: '$dark' },
      { t: 'box', at: [0.07, 0.09, 0.18], size: [0.56, 0.52, 0.56], color: '$tile', right: { k: 'tilework', size: 14 }, left: { k: 'tilework', size: 14 }, back: { k: 'tilework', size: 14 }, front: { k: 'tilework', size: 14 } },
      { t: 'box', at: [0.17, 0.61, 0.26], size: [0.36, 0.012, 0.34], color: '$metal', bias: 0.03, front: { k: 'fire' } },
      { t: 'box', at: [0.04, 0.06, 0.74], size: [0.62, 0.58, 0.06], color: '$dark', bias: 0.01 },
      { t: 'box', at: [0.11, 0.12, 0.8], size: [0.48, 0.46, 0.66], color: '$tile', tone: 0.06, right: { k: 'tilework', size: 12 }, left: { k: 'tilework', size: 12 }, back: { k: 'tilework', size: 12 }, front: { k: 'heart', size: 0.24, at: 0.42, color: 'rgba(255,255,255,0.55)' } },
      { t: 'box', at: [0.07, 0.08, 1.46], size: [0.56, 0.54, 0.07], color: '$dark', bias: 0.01 },
      { t: 'cyl', at: [0.35, 0.35, 1.53], r: 0.16, r2: 0.1, h: 0.08, color: '$tile', bias: 0.03 },
      { t: 'cyl', at: [0.35, 0.35, 1.61], r: 0.05, r2: 0.02, h: 0.1, color: '$metal', bias: 0.04 },
    ],
  },
  {
    id: 'saer.piano',
    name: 'Pianoet fra ungdomshuset',
    family: 'saer',
    kind: 'musikk',
    size: [2, 1],
    height: 1.38,
    palette: { wood: '#6B3F2A', light: '#8C5A3C', metal: '#C9A24A' },
    light: { at: [0.7, 0.3, 1.3], r: 1.0, power: 0.4 },
    parts: [
      { t: 'box', at: [0.04, 0.04, 0], size: [1.32, 0.34, 1.14], color: '$wood', front: { k: 'doors', n: 2, line: 'rgba(255,220,180,0.25)', knob: 'rgba(0,0,0,0)' }, right: { k: 'panel', line: 'rgba(255,220,180,0.25)' }, left: { k: 'panel', line: 'rgba(255,220,180,0.25)' }, back: { k: 'panel', margin: 12, line: 'rgba(255,220,180,0.25)' } },
      { t: 'box', at: [0.01, 0.01, 1.14], size: [1.38, 0.4, 0.04], color: '$light', bias: 0.01 },
      // Klaviaturet stikker fram på to dreide bein
      { t: 'cyl', at: [0.12, 0.58, 0], r: 0.035, r2: 0.05, h: 0.56, color: '$light', bias: -0.1 },
      { t: 'cyl', at: [1.28, 0.58, 0], r: 0.035, r2: 0.05, h: 0.56, color: '$light', bias: -0.1 },
      { t: 'box', at: [0.04, 0.38, 0.56], size: [1.32, 0.27, 0.1], color: '$wood', tone: 0.06, front: { k: 'panel', margin: 2, line: 'rgba(255,220,180,0.2)' } },
      { t: 'box', at: [0.12, 0.42, 0.66], size: [1.16, 0.2, 0.025], color: '#FBF8F1', bias: 0.02, top: { k: 'keys' } },
      { t: 'box', at: [0.04, 0.38, 0.66], size: [0.08, 0.27, 0.07], color: '$light', bias: 0.03 },
      { t: 'box', at: [1.28, 0.38, 0.66], size: [0.08, 0.27, 0.07], color: '$light', bias: 0.03 },
      // Noter, lysestaker og et bilde
      { t: 'box', at: [0.5, 0.385, 0.76], size: [0.4, 0.02, 0.24], color: '#FBF8F1', bias: 0.03, front: { k: 'stripes', dir: 'x', size: 3, color: 'rgba(40,34,28,0.3)' } },
      { t: 'cyl', at: [0.3, 0.2, 1.18], r: 0.05, r2: 0.02, h: 0.05, color: '$metal', bias: 0.3 },
      { t: 'cyl', at: [0.3, 0.2, 1.23], r: 0.018, h: 0.12, color: '#FBF8F1', bias: 0.31 },
      { t: 'cyl', at: [1.1, 0.2, 1.18], r: 0.05, r2: 0.02, h: 0.05, color: '$metal', bias: 0.3 },
      { t: 'cyl', at: [1.1, 0.2, 1.23], r: 0.018, h: 0.12, color: '#FBF8F1', bias: 0.31 },
      { t: 'box', at: [0.6, 0.14, 1.18], size: [0.2, 0.03, 0.18], color: '$metal', bias: 0.3, front: { k: 'panel', margin: 3, line: 'rgba(255,255,255,0.8)' }, back: { k: 'panel', margin: 3 } },
    ],
  },
  {
    id: 'saer.gulvur',
    name: 'Gulvur med pendel',
    family: 'saer',
    kind: 'pynt',
    size: [1, 1],
    height: 1.94,
    palette: { wood: '#7A4A2C', light: '#A06A40', metal: '#D8B45A' },
    parts: [
      { t: 'box', at: [0.07, 0.1, 0], size: [0.56, 0.44, 0.1], color: '$wood', tone: -0.15 },
      { t: 'box', at: [0.1, 0.12, 0.1], size: [0.5, 0.4, 0.4], color: '$wood', front: { k: 'panel' }, right: { k: 'panel' }, left: { k: 'panel' }, back: { k: 'panel' } },
      { t: 'box', at: [0.08, 0.1, 0.5], size: [0.54, 0.44, 0.04], color: '$light', bias: 0.01 },
      { t: 'box', at: [0.15, 0.16, 0.54], size: [0.4, 0.32, 0.74], color: '$wood', tone: 0.05, front: { k: 'pendulum' }, back: { k: 'panel' } },
      { t: 'box', at: [0.08, 0.1, 1.28], size: [0.54, 0.44, 0.04], color: '$light', bias: 0.01 },
      { t: 'box', at: [0.1, 0.12, 1.32], size: [0.5, 0.4, 0.42], color: '$wood', front: { k: 'clock' }, back: { k: 'panel' }, right: { k: 'panel' }, left: { k: 'panel' } },
      { t: 'extrude', axis: 'y', at: 0.12, len: 0.4, profile: hood, color: '$light', bias: 0.02 },
      { t: 'cyl', at: [0.35, 0.32, 1.86], r: 0.03, r2: 0.012, h: 0.08, color: '$metal', bias: 0.05 },
    ],
  },
]
