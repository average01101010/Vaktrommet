import type { FurniDef, Part, V2 } from '../types'

/**
 * Det Astrid har med seg i eskene. Tingene hører til historien hennes og kan
 * ikke kjøpes, men de kan flyttes rundt som alt annet.
 */
const PAL = { wood: '#4F6F86', fabric: '#C2453B', white: '#F6F1E6', metal: '#C9A24A' }

/** Meien på en gyngestol: en grunn bue, sett fra siden. */
const rocker: V2[] = [
  ...Array.from({ length: 9 }, (_, i): V2 => {
    const y = 0.0 + (i / 8) * 0.7
    return [y, Math.round(0.11 * ((y - 0.35) / 0.35) ** 2 * 1000) / 1000]
  }),
  ...Array.from({ length: 9 }, (_, i): V2 => {
    const y = 0.7 - (i / 8) * 0.7
    return [y, Math.round((0.045 + 0.11 * ((y - 0.35) / 0.35) ** 2) * 1000) / 1000]
  }),
]

/** Ringer i et heklet teppe, fra ytterst til innerst. */
const rings: Part[] = [
  [0.69, '#B4566A'], [0.61, '#F6F1E6'], [0.53, '#4F6F86'], [0.45, '#E9C46A'], [0.36, '#F6F1E6'], [0.28, '#7C8A4A'], [0.19, '#C2453B'], [0.1, '#F6F1E6'],
].map(([r, color], i) => ({ t: 'cyl', at: [0.7, 0.7, i * 0.002], r: r as number, h: 0.002, color: color as string, bias: -9 + i * 0.01 }))

export const ASTRID: FurniDef[] = [
  {
    id: 'astrid.gyngestol',
    name: 'Gyngestolen etter mor',
    family: 'astrid',
    kind: 'stol',
    size: [1, 1],
    height: 1.12,
    palette: PAL,
    sit: { at: [0.35, 0.4], z: 0.48 },
    parts: [
      { t: 'extrude', axis: 'x', at: 0.1, len: 0.05, profile: rocker, color: '$wood', tone: -0.12, bias: -0.35 },
      { t: 'extrude', axis: 'x', at: 0.55, len: 0.05, profile: rocker, color: '$wood', tone: -0.12, bias: -0.2 },
      ...([[0.125, 0.17], [0.575, 0.17], [0.125, 0.55], [0.575, 0.55]] as V2[]).map(([x, y]): Part => ({ t: 'cyl', at: [x, y, 0.06], r: 0.022, h: 0.34, color: '$wood', bias: -0.18 })),
      // Høy rygg med pinner og rosemalt toppstykke
      { t: 'cyl', at: [0.14, 0.17, 0.42], r: 0.024, h: 0.6, lean: [0, -0.1], color: '$wood' },
      { t: 'cyl', at: [0.56, 0.17, 0.42], r: 0.024, h: 0.6, lean: [0, -0.1], color: '$wood' },
      ...[0.24, 0.35, 0.46].map((x): Part => ({ t: 'cyl', at: [x, 0.17, 0.44], r: 0.014, h: 0.46, lean: [0, -0.08], color: '$wood', tone: 0.1 })),
      { t: 'box', at: [0.1, 0.05, 0.88], size: [0.5, 0.05, 0.2], color: '$wood', front: { k: 'floral', size: 16, color: '#E9C46A', color2: '#C2453B' }, back: { k: 'floral', size: 16, color: '#E9C46A', color2: '#C2453B' } },
      { t: 'box', at: [0.09, 0.12, 0.38], size: [0.52, 0.5, 0.05], color: '$wood' },
      { t: 'box', at: [0.13, 0.18, 0.43], size: [0.44, 0.42, 0.05], color: '$fabric', bias: 0.01, top: { k: 'stripes', size: 9, color: 'rgba(255,255,255,0.7)' } },
      // Armlener
      { t: 'cyl', at: [0.11, 0.55, 0.43], r: 0.02, h: 0.2, color: '$wood' },
      { t: 'cyl', at: [0.59, 0.55, 0.43], r: 0.02, h: 0.2, color: '$wood' },
      { t: 'box', at: [0.07, 0.14, 0.63], size: [0.08, 0.48, 0.035], color: '$wood', tone: 0.08, bias: 0.02 },
      { t: 'box', at: [0.55, 0.14, 0.63], size: [0.08, 0.48, 0.035], color: '$wood', tone: 0.08, bias: 0.02 },
    ],
  },
  {
    id: 'astrid.pelargonia',
    name: 'Pelargonien fra 1969',
    family: 'astrid',
    kind: 'plante',
    size: [1, 1],
    height: 1.08,
    palette: { wood: '#8A5A36', pot: '#C06A42', leaf: '#4E9063' },
    parts: [
      { t: 'cyl', at: [0.35, 0.35, 0], r: 0.17, r2: 0.12, h: 0.04, color: '$wood', bias: -0.3 },
      { t: 'cyl', at: [0.35, 0.35, 0.04], r: 0.04, r2: 0.028, h: 0.4, color: '$wood', bias: -0.28 },
      { t: 'cyl', at: [0.35, 0.35, 0.44], r: 0.2, h: 0.035, color: '$wood', tone: 0.08 },
      { t: 'cyl', at: [0.35, 0.35, 0.475], r: 0.1, r2: 0.145, h: 0.2, color: '$pot', bias: 0.02 },
      { t: 'cyl', at: [0.35, 0.35, 0.655], r: 0.155, h: 0.035, color: '$pot', tone: 0.12, bias: 0.03 },
      { t: 'leaf', at: [0.35, 0.35, 0.79], r: 0.16, color: '$leaf', bias: 0.05 },
      { t: 'leaf', at: [0.22, 0.4, 0.88], r: 0.05, color: '#D8433E', bias: 0.08 },
      { t: 'leaf', at: [0.47, 0.36, 0.93], r: 0.048, color: '#E25A4B', bias: 0.09 },
      { t: 'leaf', at: [0.34, 0.28, 1.0], r: 0.045, color: '#D8433E', bias: 0.1 },
      { t: 'leaf', at: [0.36, 0.46, 0.86], r: 0.042, color: '#E25A4B', bias: 0.11 },
    ],
  },
  {
    id: 'astrid.platespiller',
    name: 'Reisegrammofonen',
    family: 'astrid',
    kind: 'musikk',
    size: [1, 1],
    height: 1.02,
    palette: { body: '#7FB0B8', inside: '#F1E3C4', wood: '#8A5A36', metal: '#C9A24A' },
    parts: [
      ...([[0.14, 0.18, 0.05], [0.56, 0.18, -0.05], [0.14, 0.54, 0.05], [0.56, 0.54, -0.05]] as [number, number, number][]).map(([x, y, l]): Part => ({ t: 'cyl', at: [x, y, 0], r: 0.018, h: 0.5, lean: [l, 0], color: '$wood', bias: -0.35 })),
      { t: 'box', at: [0.07, 0.12, 0.5], size: [0.56, 0.48, 0.15], color: '$body', front: { k: 'panel', margin: 4, line: 'rgba(255,255,255,0.6)' }, right: { k: 'panel', margin: 4, line: 'rgba(255,255,255,0.6)' } },
      { t: 'box', at: [0.09, 0.14, 0.65], size: [0.52, 0.44, 0.008], color: '$inside', bias: 0.02 },
      { t: 'cyl', at: [0.32, 0.37, 0.658], r: 0.17, h: 0.012, color: '#23201D', bias: 0.03 },
      { t: 'cyl', at: [0.32, 0.37, 0.67], r: 0.06, h: 0.004, color: '#C2453B', bias: 0.04 },
      { t: 'box', at: [0.52, 0.24, 0.658], size: [0.025, 0.2, 0.03], color: '$metal', bias: 0.05 },
      // Lokket står åpent bak
      { t: 'extrude', axis: 'x', at: 0.07, len: 0.56, profile: [[0.1, 0.65], [0.15, 0.65], [0.08, 1.0], [0.03, 1.0]], color: '$body', tone: 0.06 },
    ],
  },
  {
    id: 'astrid.teppe',
    name: 'Heklet teppe fra Astrid',
    family: 'astrid',
    kind: 'teppe',
    size: [2, 2],
    height: 0.02,
    layer: 'gulv',
    palette: PAL,
    parts: rings,
  },
]
