import type { FurniDef, V2 } from '../types'
import { arch, turnedFeet } from './helpers'

/**
 * Bestemors stue: mørk mahogni med buede gavler og svungne fronter,
 * blomstrete stoffer, messing og heklede brikker.
 */
const PAL = { wood: '#7A3F2E', fabric: '#D49AA3', accent: '#B4566A', white: '#FBF8F1', metal: '#C9A24A' }

/** Omrisset av en gavl: rett opp på sidene, bue over toppen. */
const gable = (zSide: number, zPeak: number): V2[] => [[0.02, 0], ...arch(0.02, 0.68, zSide, zPeak, 7), [0.68, 0]]

/** Buet front sett ovenfra, for kommoden. `grow` blåser omrisset litt ut. */
const bowFront = (grow = 0): V2[] => [
  [0.04 - grow, 0.08 - grow],
  [1.36 + grow, 0.08 - grow],
  [1.36 + grow, 0.5],
  [1.22 + grow * 0.6, 0.58 + grow],
  [0.98, 0.64 + grow],
  [0.7, 0.66 + grow],
  [0.42, 0.64 + grow],
  [0.18 - grow * 0.6, 0.58 + grow],
  [0.04 - grow, 0.5],
]

export const BESTEMOR: FurniDef[] = [
  {
    id: 'bestemor.seng',
    name: 'Seng med buet gavl',
    family: 'bestemor',
    kind: 'seng',
    size: [1, 3],
    height: 1.1,
    palette: PAL,
    lie: { at: [0.35, 1.12], z: 0.54, head: [0, -1] },
    parts: [
      ...turnedFeet(0.08, 0.1, 0.62, 2.0, 0.16, '$wood'),
      { t: 'extrude', axis: 'y', at: 0, len: 0.07, profile: gable(0.76, 1.1), color: '$wood' },
      { t: 'box', at: [0.04, 0.07, 0.16], size: [0.62, 1.96, 0.14], color: '$wood', tone: -0.12 },
      { t: 'box', at: [0.06, 0.08, 0.3], size: [0.58, 1.94, 0.16], color: '$white', bias: 0.005 },
      { t: 'box', at: [0.12, 0.13, 0.46], size: [0.46, 0.36, 0.1], color: '#FFFFFF', bias: 0.02 },
      { t: 'box', at: [0.24, 0.3, 0.56], size: [0.22, 0.18, 0.07], color: '$accent', bias: 0.03 },
      { t: 'box', at: [0.03, 0.6, 0.46], size: [0.64, 1.4, 0.09], color: '$fabric', bias: 0.01, top: { k: 'floral', size: 20, color: '$accent', color2: '#FBF3D5' } },
      { t: 'box', at: [0.03, 0.6, 0.55], size: [0.64, 0.15, 0.02], color: '$white', bias: 0.03 },
      { t: 'extrude', axis: 'y', at: 2.03, len: 0.07, profile: gable(0.42, 0.62), color: '$wood' },
    ],
  },
  {
    id: 'bestemor.stol',
    name: 'Ørelappstol',
    family: 'bestemor',
    kind: 'stol',
    size: [1, 1],
    height: 1.18,
    palette: PAL,
    sit: { at: [0.35, 0.44], z: 0.43 },
    parts: [
      ...turnedFeet(0.12, 0.16, 0.58, 0.58, 0.1, '$wood', 0.035),
      // Høy, avrundet rygg
      { t: 'extrude', axis: 'y', at: 0.08, len: 0.14, profile: [[0.08, 0.3], ...arch(0.08, 0.62, 0.92, 1.18, 6), [0.62, 0.3]], color: '$fabric' },
      { t: 'box', at: [0.23, 0.222, 0.9], size: [0.24, 0.012, 0.2], color: '$white', bias: 0.02 },
      // Ørelapper
      { t: 'box', at: [0.06, 0.2, 0.6], size: [0.09, 0.17, 0.44], color: '$fabric', tone: -0.06 },
      { t: 'box', at: [0.55, 0.2, 0.6], size: [0.09, 0.17, 0.44], color: '$fabric', tone: -0.06 },
      { t: 'box', at: [0.06, 0.1, 0.1], size: [0.58, 0.54, 0.24], color: '$fabric', front: { k: 'floral', size: 17, color: '$accent', color2: '#FBF3D5' }, right: { k: 'floral', size: 17, color: '$accent', color2: '#FBF3D5' } },
      { t: 'box', at: [0.15, 0.2, 0.34], size: [0.4, 0.43, 0.09], color: '$fabric', tone: 0.14, bias: 0.01, top: { k: 'floral', size: 15, color: '$accent', color2: '#FBF3D5' } },
      // Armlener med rull foran
      { t: 'box', at: [0.06, 0.2, 0.34], size: [0.1, 0.4, 0.2], color: '$fabric', tone: -0.03 },
      { t: 'box', at: [0.54, 0.2, 0.34], size: [0.1, 0.4, 0.2], color: '$fabric', tone: -0.03, bias: 0.02 },
      { t: 'cyl', at: [0.11, 0.6, 0.34], r: 0.06, h: 0.22, color: '$fabric', tone: 0.06 },
      { t: 'cyl', at: [0.59, 0.6, 0.34], r: 0.06, h: 0.22, color: '$fabric', tone: 0.06, bias: 0.02 },
    ],
  },
  {
    id: 'bestemor.nattbord',
    name: 'Rundt bord med brikke',
    family: 'bestemor',
    kind: 'nattbord',
    size: [1, 1],
    height: 0.82,
    palette: PAL,
    parts: [
      { t: 'cyl', at: [0.35, 0.35, 0], r: 0.19, r2: 0.12, h: 0.05, color: '$wood', tone: -0.15, bias: -0.35 },
      { t: 'cyl', at: [0.35, 0.35, 0.05], r: 0.04, h: 0.5, color: '$wood', bias: -0.3 },
      { t: 'cyl', at: [0.35, 0.35, 0.2], r: 0.07, r2: 0.04, h: 0.1, color: '$wood', tone: -0.1, bias: -0.29 },
      { t: 'cyl', at: [0.35, 0.35, 0.12], r: 0.04, r2: 0.07, h: 0.08, color: '$wood', tone: -0.1, bias: -0.295 },
      { t: 'cyl', at: [0.35, 0.35, 0.54], r: 0.31, h: 0.04, color: '$wood' },
      { t: 'cyl', at: [0.35, 0.35, 0.58], r: 0.22, h: 0.006, color: '$white', bias: 0.3 },
      { t: 'cyl', at: [0.35, 0.35, 0.585], r: 0.15, h: 0.004, color: '#EDE7DA', bias: 0.305 },
      // Innrammet bilde og tekopp
      { t: 'box', at: [0.2, 0.2, 0.586], size: [0.17, 0.03, 0.21], color: '$metal', bias: 0.31, front: { k: 'panel', margin: 3, line: 'rgba(255,255,255,0.8)' }, back: { k: 'panel', margin: 3 } },
      { t: 'cyl', at: [0.45, 0.42, 0.586], r: 0.08, h: 0.012, color: '#FFFFFF', bias: 0.31 },
      { t: 'cyl', at: [0.45, 0.42, 0.598], r: 0.04, r2: 0.055, h: 0.06, color: '#FFFFFF', bias: 0.32 },
      { t: 'cyl', at: [0.45, 0.42, 0.652], r: 0.045, h: 0.004, color: '#9A6A3C', bias: 0.33 },
    ],
  },
  {
    id: 'bestemor.lampe',
    name: 'Gulvlampe med frynser',
    family: 'bestemor',
    kind: 'lampe',
    size: [1, 1],
    height: 1.48,
    palette: PAL,
    light: { at: [0.35, 0.35, 1.12], r: 1.6, power: 0.8 },
    parts: [
      { t: 'cyl', at: [0.35, 0.35, 0], r: 0.16, r2: 0.1, h: 0.05, color: '$metal' },
      { t: 'cyl', at: [0.35, 0.35, 0.05], r: 0.02, h: 1.12, color: '$metal', bias: 0.01 },
      { t: 'cyl', at: [0.35, 0.35, 0.5], r: 0.03, r2: 0.05, h: 0.045, color: '$metal', tone: -0.1, bias: 0.02 },
      { t: 'cyl', at: [0.35, 0.35, 0.545], r: 0.05, r2: 0.03, h: 0.045, color: '$metal', tone: -0.1, bias: 0.025 },
      // Klokkeformet skjerm med frynser
      { t: 'cyl', at: [0.35, 0.35, 1.06], r: 0.285, h: 0.06, color: '#F1E3C4', bias: 0.03 },
      { t: 'cyl', at: [0.35, 0.35, 1.12], r: 0.28, r2: 0.2, h: 0.14, color: '$fabric', bias: 0.04 },
      { t: 'cyl', at: [0.35, 0.35, 1.26], r: 0.2, r2: 0.08, h: 0.18, color: '$fabric', tone: 0.08, bias: 0.05 },
      { t: 'cyl', at: [0.35, 0.35, 1.44], r: 0.025, r2: 0.01, h: 0.04, color: '$metal', bias: 0.06 },
    ],
  },
  {
    id: 'bestemor.kommode',
    name: 'Svunget kommode med kaminur',
    family: 'bestemor',
    kind: 'kommode',
    size: [2, 1],
    height: 1.2,
    palette: PAL,
    parts: [
      ...turnedFeet(0.12, 0.16, 1.28, 0.5, 0.1, '$wood'),
      { t: 'prism', pts: bowFront(), z: 0.1, h: 0.7, color: '$wood' },
      // Skuffeskiller og messinggrep følger buen
      { t: 'prism', pts: bowFront(0.012), z: 0.32, h: 0.02, color: '$wood', tone: -0.3, bias: 0.01 },
      { t: 'prism', pts: bowFront(0.012), z: 0.56, h: 0.02, color: '$wood', tone: -0.3, bias: 0.011 },
      ...([0.2, 0.44, 0.68] as number[]).flatMap((z): FurniDef['parts'] => [
        { t: 'cyl', at: [0.42, 0.655, z], r: 0.028, h: 0.022, color: '$metal', bias: 0.4 },
        { t: 'cyl', at: [0.98, 0.655, z], r: 0.028, h: 0.022, color: '$metal', bias: 0.4 },
      ]),
      { t: 'prism', pts: bowFront(0.035), z: 0.8, h: 0.04, color: '$wood', tone: -0.12, bias: 0.02 },
      { t: 'cyl', at: [0.7, 0.36, 0.84], r: 0.24, h: 0.006, color: '$white', bias: 0.3 },
      // Kaminur
      { t: 'extrude', axis: 'y', at: 0.28, len: 0.12, profile: [[0.55, 0.846], ...arch(0.55, 0.85, 1.0, 1.14, 6), [0.85, 0.846]], color: '$wood', tone: -0.1, bias: 0.31 },
      { t: 'cyl', at: [0.7, 0.405, 0.92], r: 0.004, h: 0.004, color: '$white', bias: 0.32 },
      { t: 'box', at: [0.62, 0.4, 0.9], size: [0.16, 0.006, 0.16], color: '$white', bias: 0.32, front: { k: 'doily', size: 0.42, color: '#FBF8F1' }, back: { k: 'panel', margin: 2 } },
      // Vase med blomster
      { t: 'cyl', at: [1.14, 0.34, 0.84], r: 0.05, r2: 0.075, h: 0.17, color: '#6FA7D0', bias: 0.3 },
      { t: 'leaf', at: [1.14, 0.34, 1.1], r: 0.1, color: '$accent', bias: 0.34 },
      { t: 'cyl', at: [0.24, 0.34, 0.84], r: 0.06, r2: 0.04, h: 0.1, color: '$metal', bias: 0.3 },
    ],
  },
]
