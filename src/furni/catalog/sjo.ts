import type { FurniDef, Part, V2 } from '../types'
import { mm, squareLegs } from './helpers'

/** Sjøbua: malt tre, tauverk og messing. */
const PAL = { blue: '#2F5D7C', white: '#F6F3EA', red: '#C2453B', wood: '#C49A66', rope: '#D9C49A', metal: '#C9A24A' }

/** Et båtskrog sett ovenfra: spiss i den ene enden, tverr i den andre. */
const hull = (x: number, y0: number, y1: number, half: number, grow = 0): V2[] => {
  const pts: V2[] = []
  const w = half + grow
  for (let i = 0; i <= 6; i++) {
    const t = i / 6
    pts.push([x + w * Math.sin((t * Math.PI) / 2), y1 + grow - (y1 - y0) * 0.45 * t])
  }
  pts.push([x + w * 0.86, y0 - grow], [x - w * 0.86, y0 - grow])
  for (let i = 6; i >= 1; i--) {
    const t = i / 6
    pts.push([x - w * Math.sin((t * Math.PI) / 2), y1 + grow - (y1 - y0) * 0.45 * t])
  }
  return pts.map(([a, b]) => [mm(a), mm(b)])
}

export const SJO: FurniDef[] = [
  {
    id: 'sjo.seng',
    name: 'Båtseng',
    family: 'sjo',
    kind: 'seng',
    size: [1, 3],
    height: 0.98,
    palette: PAL,
    lie: { at: [0.35, 1.06], z: 0.52, head: [0, -1] },
    parts: [
      { t: 'box', at: [0.1, 0.3, 0], size: [0.5, 0.08, 0.1], color: '$wood', tone: -0.2, bias: -0.3 },
      { t: 'box', at: [0.1, 1.3, 0], size: [0.5, 0.08, 0.1], color: '$wood', tone: -0.2, bias: -0.1 },
      { t: 'prism', pts: hull(0.35, 0.08, 2.02, 0.29), z: 0.08, h: 0.14, color: '$red' },
      { t: 'prism', pts: hull(0.35, 0.06, 2.04, 0.33), z: 0.22, h: 0.2, color: '$blue', bias: 0.01 },
      { t: 'prism', pts: hull(0.35, 0.05, 2.05, 0.345), z: 0.42, h: 0.05, color: '$white', bias: 0.02 },
      { t: 'prism', pts: hull(0.35, 0.1, 1.92, 0.28), z: 0.45, h: 0.04, color: '#FFFFFF', bias: 0.03 },
      { t: 'box', at: [0.14, 0.14, 0.48], size: [0.42, 0.32, 0.1], color: '#FFFFFF', bias: 0.04 },
      { t: 'prism', pts: hull(0.35, 0.62, 1.9, 0.29), z: 0.47, h: 0.07, color: '$white', bias: 0.05 },
      ...[0.74, 0.98, 1.22].map((y, i): Part => ({ t: 'box', at: [0.07, y, 0.541], size: [0.56, 0.1, 0.004], color: '$blue', bias: 0.1 + i * 0.01 })),
      { t: 'box', at: [0.06, 0.02, 0.42], size: [0.58, 0.06, 0.52], color: '$blue', bias: -0.05, front: { k: 'heart', size: 0.3, at: 0.45, color: '#F6F3EA' } },
      { t: 'cyl', at: [0.35, 2.0, 0.46], r: 0.03, h: 0.2, color: '$wood', bias: 0.12 },
    ],
  },
  {
    id: 'sjo.stol',
    name: 'Fluktstol',
    family: 'sjo',
    kind: 'stol',
    size: [1, 1],
    height: 0.98,
    palette: PAL,
    sit: { at: [0.35, 0.4], z: 0.33 },
    parts: [
      ...[0.07, 0.58].map((x, i): Part => ({ t: 'extrude', axis: 'x', at: x, len: 0.045, profile: [[0.64, 0], [0.69, 0.03], [0.09, 0.96], [0.03, 0.93]], color: '$wood', bias: i ? 0.12 : -0.25 })),
      ...[0.1, 0.55].map((x, i): Part => ({ t: 'extrude', axis: 'x', at: x, len: 0.045, profile: [[0.08, 0], [0.14, 0], [0.62, 0.42], [0.57, 0.46]], color: '$wood', tone: -0.12, bias: i ? 0.05 : -0.24 })),
      // Duken henger i en bue mellom to staver
      { t: 'extrude', axis: 'x', at: 0.125, len: 0.45, profile: [[0.06, 0.92], [0.1, 0.94], [0.22, 0.52], [0.34, 0.33], [0.46, 0.3], [0.6, 0.42], [0.6, 0.38], [0.47, 0.26], [0.32, 0.29], [0.19, 0.48]], color: '$white', bias: 0 },
      ...[0.17, 0.32, 0.47].map((x): Part => ({ t: 'extrude', axis: 'x', at: x, len: 0.06, profile: [[0.065, 0.925], [0.105, 0.945], [0.225, 0.525], [0.345, 0.335], [0.46, 0.305], [0.605, 0.425], [0.6, 0.4], [0.47, 0.28], [0.33, 0.31], [0.2, 0.5]], color: '$blue', bias: 0.02 })),
      { t: 'box', at: [0.08, 0.57, 0.38], size: [0.54, 0.05, 0.05], color: '$wood', bias: 0.1 },
      { t: 'box', at: [0.08, 0.04, 0.9], size: [0.54, 0.05, 0.05], color: '$wood', bias: 0.03 },
    ],
  },
  {
    id: 'sjo.tonne',
    name: 'Tønnebord med lykt',
    family: 'sjo',
    kind: 'nattbord',
    size: [1, 1],
    height: 1.0,
    palette: PAL,
    parts: [
      // Staver og jernbånd lag på lag nedenfra, så buken på tønna blir rund
      ...([[0.21, 0.225, 0.06, 0], [0.235, 0.24, 0.035, 1], [0.235, 0.275, 0.115, 0], [0.287, 0.29, 0.035, 1], [0.28, 0.28, 0.07, 0], [0.29, 0.287, 0.035, 1], [0.275, 0.235, 0.115, 0], [0.24, 0.235, 0.035, 1], [0.225, 0.21, 0.06, 0]] as number[][]).map(([r, r2, h, band], i, all): Part => ({ t: 'cyl', at: [0.35, 0.35, mm(all.slice(0, i).reduce((sum, p) => sum + p[2], 0))], r, r2, h, color: band ? '#5A6462' : '$wood', tone: band ? 0 : (i % 4) * 0.04, bias: i * 0.01 })),
      { t: 'cyl', at: [0.35, 0.35, 0.55], r: 0.2, h: 0.01, color: '$wood', tone: -0.12, bias: 0.08 },
      // Stormlykt og et skjell
      { t: 'cyl', at: [0.32, 0.32, 0.56], r: 0.08, h: 0.04, color: '$red', bias: 0.3 },
      { t: 'cyl', at: [0.32, 0.32, 0.6], r: 0.06, r2: 0.075, h: 0.08, color: '#FFF0C0', bias: 0.31 },
      { t: 'cyl', at: [0.32, 0.32, 0.68], r: 0.075, r2: 0.055, h: 0.08, color: '#FFE7A4', bias: 0.32 },
      { t: 'cyl', at: [0.32, 0.32, 0.76], r: 0.07, r2: 0.03, h: 0.06, color: '$red', bias: 0.33 },
      { t: 'cyl', at: [0.24, 0.32, 0.62], r: 0.008, h: 0.28, lean: [0.03, 0], color: '#5A6462', bias: 0.34 },
      { t: 'cyl', at: [0.4, 0.32, 0.62], r: 0.008, h: 0.28, lean: [-0.03, 0], color: '#5A6462', bias: 0.34 },
      { t: 'box', at: [0.265, 0.315, 0.9], size: [0.11, 0.012, 0.012], color: '#5A6462', bias: 0.35 },
      { t: 'cyl', at: [0.48, 0.44, 0.56], r: 0.045, r2: 0.01, h: 0.04, color: '#F3D3C6', bias: 0.36 },
    ],
  },
  {
    id: 'sjo.lampe',
    name: 'Skipslanterne',
    family: 'sjo',
    kind: 'lampe',
    size: [1, 1],
    height: 1.5,
    palette: PAL,
    light: { at: [0.44, 0.35, 1.02], r: 1.6, power: 0.8 },
    parts: [
      { t: 'cyl', at: [0.2, 0.35, 0], r: 0.18, r2: 0.15, h: 0.06, color: '$blue' },
      { t: 'cyl', at: [0.2, 0.35, 0.06], r: 0.035, h: 1.32, color: '$white', bias: 0.01 },
      ...[0.2, 0.5, 0.8, 1.1].map((z, i): Part => ({ t: 'cyl', at: [0.2, 0.35, z], r: 0.038, h: 0.14, color: '$red', bias: 0.02 + i * 0.01 })),
      { t: 'cyl', at: [0.2, 0.35, 1.38], r: 0.05, r2: 0.02, h: 0.08, color: '$metal', bias: 0.06 },
      { t: 'box', at: [0.2, 0.335, 1.29], size: [0.28, 0.03, 0.035], color: '$metal', bias: 0.1 },
      { t: 'cyl', at: [0.44, 0.35, 1.2], r: 0.012, h: 0.1, color: '$metal', bias: 0.3 },
      { t: 'cyl', at: [0.44, 0.35, 1.13], r: 0.14, r2: 0.05, h: 0.09, color: '$metal', bias: 0.33 },
      { t: 'cyl', at: [0.44, 0.35, 0.93], r: 0.11, h: 0.2, color: '#FFE9AE', bias: 0.31 },
      ...([[0.33, 0.35], [0.44, 0.46], [0.55, 0.35]] as V2[]).map(([x, y]): Part => ({ t: 'cyl', at: [x, y, 0.92], r: 0.012, h: 0.22, color: '$metal', bias: 0.34 })),
      { t: 'cyl', at: [0.44, 0.35, 0.88], r: 0.14, h: 0.05, color: '$metal', bias: 0.32 },
    ],
  },
  {
    id: 'sjo.hylle',
    name: 'Båthylle',
    family: 'sjo',
    kind: 'kommode',
    size: [1, 1],
    height: 1.78,
    palette: PAL,
    parts: [
      // En pram på høykant, med hyller på tvers
      { t: 'extrude', axis: 'y', at: 0.1, len: 0.05, profile: [[0.1, 0], [0.6, 0], [0.67, 0.5], [0.66, 1.0], [0.56, 1.45], [0.35, 1.76], [0.14, 1.45], [0.04, 1.0], [0.03, 0.5]], color: '$blue' },
      ...([[0.05, 0.32, 0.6], [0.04, 0.72, 0.62], [0.08, 1.1, 0.54], [0.17, 1.42, 0.36]] as number[][]).map(([x, z, w]): Part => ({ t: 'box', at: [x, 0.15, z], size: [w, 0.4, 0.03], color: '$white' })),
      { t: 'box', at: [0.1, 0.15, 0], size: [0.5, 0.4, 0.04], color: '$white' },
      ...([[0.12, 0.35, 0.42, '#D9826B', 0.3], [0.1, 0.75, 0.46, '#7EA6B8', 0.26]] as [number, number, number, string, number][]).map(([x, z, w, c, h]): Part => ({ t: 'box', at: [x, 0.2, z], size: [w, 0.24, h], color: c, bias: 0.02, front: { k: 'books', rows: 1 }, right: { k: 'stripes', dir: 'x', size: 4, color: 'rgba(251,243,223,0.8)' } })),
      { t: 'cyl', at: [0.25, 0.33, 1.13], r: 0.07, r2: 0.05, h: 0.16, color: '#A9CDB4', bias: 0.03 },
      { t: 'leaf', at: [0.45, 0.33, 1.2], r: 0.08, color: '#C2453B', bias: 0.03 },
      { t: 'extrude', axis: 'y', at: 0.5, len: 0.06, profile: [[0.1, 0], [0.16, 0], [0.09, 0.5], [0.1, 1.0], [0.2, 1.42], [0.35, 1.68], [0.5, 1.42], [0.6, 1.0], [0.61, 0.5], [0.54, 0], [0.6, 0], [0.67, 0.5], [0.66, 1.0], [0.56, 1.45], [0.35, 1.76], [0.14, 1.45], [0.04, 1.0], [0.03, 0.5]], color: '$blue', tone: 0.06, bias: 0.3 },
    ],
  },
  {
    id: 'sjo.matte',
    name: 'Rund taumatte',
    family: 'sjo',
    kind: 'teppe',
    size: [2, 2],
    height: 0.03,
    layer: 'gulv',
    palette: PAL,
    parts: Array.from({ length: 10 }, (_, i): Part => ({ t: 'cyl', at: [0.7, 0.7, i * 0.002], r: 0.67 - i * 0.066, h: 0.003, color: i === 2 || i === 3 ? '$blue' : '$rope', tone: i % 2 ? -0.12 : 0.06, bias: -9 + i * 0.01 })),
  },
  {
    id: 'sjo.livboye',
    name: 'Livbøye på stativ',
    family: 'sjo',
    kind: 'pynt',
    size: [1, 1],
    height: 1.3,
    palette: PAL,
    parts: [
      ...squareLegs(0.08, 0.16, 0.62, 0.54, 0.06, '$wood', 0.08),
      { t: 'extrude', axis: 'x', at: 0.09, len: 0.05, profile: [[0.1, 0], [0.6, 0], [0.38, 1.28], [0.3, 1.28]], color: '$wood', bias: -0.1 },
      { t: 'extrude', axis: 'x', at: 0.56, len: 0.05, profile: [[0.1, 0], [0.6, 0], [0.38, 1.28], [0.3, 1.28]], color: '$wood', bias: -0.05 },
      { t: 'box', at: [0.09, 0.31, 1.2], size: [0.52, 0.06, 0.07], color: '$wood', tone: 0.08 },
      ...Array.from({ length: 16 }, (_, i): Part => {
        const a0 = (i / 16) * Math.PI * 2
        const a1 = ((i + 1) / 16) * Math.PI * 2 + 0.03
        const at = (a: number, r: number): V2 => [mm(0.35 + Math.cos(a) * r), mm(0.72 + Math.sin(a) * r)]
        return { t: 'extrude', axis: 'y', at: 0.44, len: 0.12, profile: [at(a0, 0.17), at(a0, 0.32), at(a1, 0.32), at(a1, 0.17)], color: i % 4 === 0 || i % 4 === 3 ? '$red' : '$white', bias: 0.3 + Math.sin((a0 + a1) / 2) * 0.02 }
      }),
    ],
  },
]
