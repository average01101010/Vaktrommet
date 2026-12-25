import type { FurniDef, Part, V2 } from '@/furni/types'
import { mm, oval } from '@/furni/catalog/helpers'

/**
 * Tingene i hagen, skrevet som møbeloppskrifter så de får samme strek som alt
 * inne. De står rundt sitt eget midtpunkt og finnes bare på kartet.
 */
const def = (parts: Part[], light?: FurniDef['light'], palette: Record<string, string> = {}): FurniDef => ({
  id: 'hage.ute', name: '', family: 'hage', kind: 'pynt', size: [1, 1], height: 3, palette, parts, light,
})

const WOOD = '#A9764A'
const WHITE = '#F6F1E6'
const ring = (n: number, r: number, cx = 0, cy = 0, from = 0): V2[] =>
  Array.from({ length: n }, (_, i): V2 => [mm(cx + Math.cos(from + (i / n) * Math.PI * 2) * r), mm(cy + Math.sin(from + (i / n) * Math.PI * 2) * r)])

export const BENCH = def([
  ...[-0.62, 0.56].flatMap((x): Part[] => [
    { t: 'box', at: [x, -0.2, 0], size: [0.06, 0.4, 0.05], color: '#3E4A46', bias: -0.2 },
    { t: 'box', at: [x, -0.18, 0.05], size: [0.06, 0.05, 0.72], color: '#3E4A46', bias: -0.1 },
    { t: 'box', at: [x, 0.12, 0.05], size: [0.06, 0.05, 0.32], color: '#3E4A46', bias: -0.1 },
  ]),
  ...[-0.16, -0.03, 0.1].map((y): Part => ({ t: 'box', at: [-0.68, y, 0.37], size: [1.36, 0.1, 0.04], color: WOOD, bias: 0.02 })),
  ...[0.5, 0.64].map((z): Part => ({ t: 'box', at: [-0.68, -0.2, z], size: [1.36, 0.03, 0.1], color: WOOD, tone: 0.06 })),
])

export const LANTERN = def([
  { t: 'cyl', at: [0, 0, 0], r: 0.09, h: 0.06, color: '#3E4A46' },
  { t: 'cyl', at: [0, 0, 0.06], r: 0.025, h: 1.15, color: '#3E4A46' },
  { t: 'cyl', at: [0, 0, 1.2], r: 0.06, r2: 0.1, h: 0.05, color: '#3E4A46', bias: 0.05 },
  { t: 'cyl', at: [0, 0, 1.25], r: 0.085, r2: 0.1, h: 0.18, color: '#FFE9AE', bias: 0.06 },
  { t: 'cyl', at: [0, 0, 1.43], r: 0.13, r2: 0.03, h: 0.12, color: '#3E4A46', bias: 0.07 },
], { at: [0, 0, 1.2], r: 1.9, power: 0.85 })

export const BIRDHOUSE = def([
  { t: 'cyl', at: [0, 0, 0], r: 0.03, h: 1.15, color: '#8A6A45' },
  { t: 'box', at: [-0.15, -0.13, 1.15], size: [0.3, 0.26, 0.28], color: '#C2566A', bias: 0.1 },
  { t: 'extrude', axis: 'y', at: 0.125, len: 0.012, profile: oval(0, 1.29, 0.05, 0.05, 8), color: '#3A2C22', bias: 0.3 },
  { t: 'extrude', axis: 'y', at: -0.18, len: 0.36, profile: [[-0.23, 1.38], [0, 1.6], [0.23, 1.38], [0.2, 1.36], [0, 1.54], [-0.2, 1.36]], color: '#F6F1E6', bias: 0.2 },
])

export const PARASOL = def([
  { t: 'cyl', at: [0, 0, 0], r: 0.2, h: 0.05, color: '#7D8788' },
  { t: 'cyl', at: [0, 0, 0.05], r: 0.03, h: 1.75, color: WHITE },
  { t: 'cyl', at: [0, 0, 0.6], r: 0.42, h: 0.05, color: '#E8D2AC', bias: 0.02 },
  { t: 'cyl', at: [0.18, 0.1, 0.65], r: 0.05, r2: 0.06, h: 0.09, color: '#7EA6B8', bias: 0.1 },
  { t: 'cyl', at: [-0.15, 0.16, 0.65], r: 0.05, r2: 0.06, h: 0.09, color: '#D9826B', bias: 0.1 },
  ...([[0.72, 0, 1], [-0.1, 0.72, 0]] as number[][]).flatMap(([x, y]): Part[] => [
    { t: 'cyl', at: [x, y, 0], r: 0.13, r2: 0.16, h: 0.38, color: WOOD, tone: -0.08 },
    { t: 'cyl', at: [x, y, 0.38], r: 0.19, h: 0.05, color: '#E9B7A8', bias: 0.02 },
  ]),
  { t: 'cyl', at: [0, 0, 1.6], r: 0.92, r2: 0.5, h: 0.18, color: '#D9826B', bias: 0.6 },
  { t: 'cyl', at: [0, 0, 1.78], r: 0.5, r2: 0.05, h: 0.17, color: '#F6E3D2', bias: 0.62 },
  { t: 'cyl', at: [0, 0, 1.95], r: 0.03, h: 0.07, color: WOOD, bias: 0.63 },
])

const HEX = ring(8, 1.12, 0, 0, Math.PI / 8)
export const GAZEBO = def([
  { t: 'prism', pts: ring(8, 1.22, 0, 0, Math.PI / 8), z: 0, h: 0.08, color: '#C9B79A', bias: -1.4 },
  { t: 'prism', pts: HEX, z: 0.08, h: 0.05, color: '#E8D2AC', bias: -1.35 },
  ...HEX.map(([x, y], i): Part => ({ t: 'cyl', at: [x, y, 0.13], r: 0.045, h: 1.55, color: WHITE, bias: y > 0 || x > 0 ? 0.05 : -0.1 - i * 0.001 })),
  // Rekkverk på de fire bakre sidene, så man ser inn
  ...[2, 3, 4, 5].flatMap((i): Part[] => {
    const [a, b] = [HEX[(i + 1) % 8], HEX[(i + 2) % 8]]
    const nx = (a[0] + b[0]) / 2.24
    const ny = (a[1] + b[1]) / 2.24
    const slab = (z: number, h: number): Part => ({ t: 'prism', pts: [a, b, [mm(b[0] - nx * 0.05), mm(b[1] - ny * 0.05)], [mm(a[0] - nx * 0.05), mm(a[1] - ny * 0.05)]], z, h, color: WHITE, tone: -0.03, bias: -0.15 })
    return [slab(0.62, 0.07), slab(0.36, 0.05)]
  }),
  { t: 'box', at: [-0.72, -0.34, 0.13], size: [1.44, 0.34, 0.31], color: '#DDE6DA', bias: -0.4 },
  { t: 'prism', pts: ring(8, 1.34, 0, 0, Math.PI / 8), z: 1.66, h: 0.08, color: WHITE, bias: 1.4 },
  { t: 'cyl', at: [0, 0, 1.74], r: 1.32, r2: 0.62, h: 0.52, color: '#7FA99B', bias: 1.45 },
  { t: 'cyl', at: [0, 0, 2.26], r: 0.62, r2: 0.08, h: 0.5, color: '#7FA99B', tone: 0.1, bias: 1.5 },
  { t: 'cyl', at: [0, 0, 2.76], r: 0.05, r2: 0.01, h: 0.2, color: '#D0A548', bias: 1.55 },
], { at: [0, 0.2, 1.4], r: 2.4, power: 0.7 })

export const GREENHOUSE = def([
  { t: 'box', at: [-1.25, -0.75, 0], size: [2.5, 1.5, 0.12], color: '#B5654A', bias: -1 },
  ...([[-0.85, -0.3, '#4E9063'], [-0.3, -0.35, '#6FAE7E'], [0.25, -0.3, '#4E9063'], [0.8, -0.35, '#6FAE7E'], [-0.7, 0.35, '#6FAE7E'], [0.1, 0.35, '#4E9063'], [0.75, 0.32, '#5FA374']] as [number, number, string][]).flatMap(([x, y, c], i): Part[] => [
    { t: 'cyl', at: [x, y, 0.12], r: 0.1, r2: 0.13, h: 0.16, color: '#C06A42', bias: -0.4 },
    { t: 'leaf', at: [x, y, 0.5 + (i % 3) * 0.08], r: 0.2, color: c, bias: -0.35 },
    { t: 'leaf', at: [x + 0.06, y + 0.08, 0.5], r: 0.055, color: ['#E25A4B', '#F2C879', '#E25A4B'][i % 3], bias: -0.3 },
  ]),
  ...[-1.25, -0.63, 0, 0.6, 1.2].map((x): Part => ({ t: 'box', at: [x, 0.7, 0.12], size: [0.05, 0.05, 0.95], color: WHITE, bias: 0.4 })),
  ...[-0.75, -0.25, 0.25, 0.7].map((y): Part => ({ t: 'box', at: [1.2, y, 0.12], size: [0.05, 0.05, 0.95], color: WHITE, bias: 0.3 })),
  { t: 'box', at: [-1.25, 0.7, 0.55], size: [2.5, 0.04, 0.04], color: WHITE, bias: 0.41 },
  { t: 'box', at: [-1.27, 0.7, 1.05], size: [2.54, 0.06, 0.06], color: WHITE, bias: 0.42 },
  { t: 'extrude', axis: 'x', at: -1.25, len: 2.5, profile: [[-0.77, 1.1], [0, 1.72], [0.77, 1.1]], color: '#CFE6E4', bias: 0.6 },
  ...[-1.27, -0.63, 0, 0.6, 1.2].map((x): Part => ({ t: 'extrude', axis: 'x', at: x, len: 0.05, profile: [[-0.8, 1.09], [0, 1.77], [0.8, 1.09], [0.74, 1.09], [0, 1.7], [-0.74, 1.09]], color: WHITE, bias: 0.7 })),
], { at: [0, 0.4, 0.8], r: 2, power: 0.5 })

export const COOP = def([
  ...([[-0.85, -0.55], [0.05, -0.55], [-0.85, 0.05], [0.05, 0.05]] as V2[]).map(([x, y]): Part => ({ t: 'box', at: [x, y, 0], size: [0.07, 0.07, 0.24], color: '#7A5A38', bias: -0.4 })),
  { t: 'box', at: [-0.9, -0.6, 0.24], size: [1.05, 0.75, 0.55], color: '#B4432F', front: { k: 'slats', n: 9, top: 3, bottom: 3, gap: 'rgba(70,20,14,0.25)' }, right: { k: 'slats', n: 6, top: 3, bottom: 3, gap: 'rgba(70,20,14,0.25)' } },
  { t: 'box', at: [-0.42, 0.15, 0.26], size: [0.24, 0.012, 0.32], color: '#2E211B', bias: 0.3 },
  { t: 'box', at: [-0.78, 0.15, 0.42], size: [0.22, 0.012, 0.2], color: '#FFE9AE', bias: 0.3, front: { k: 'panes', n: 2, rows: 1 } },
  { t: 'extrude', axis: 'y', at: 0.16, len: 0.6, profile: [[-0.4, 0.22], [-0.2, 0.22], [-0.2, 0.26], [-0.4, 0.26]], color: '#C99D6B', bias: 0.1 },
  { t: 'extrude', axis: 'x', at: -0.98, len: 1.21, profile: [[-0.7, 0.78], [-0.22, 1.16], [0.26, 0.78]], color: '#4F6F63', bias: 0.4 },
  // Gjerdet rundt gården
  ...[-0.95, -0.4, 0.15, 0.7, 1.25].map((x): Part => ({ t: 'box', at: [x, 1.05, 0], size: [0.05, 0.05, 0.5], color: '#C9A77C', bias: 0.3 })),
  ...[-0.6, -0.05, 0.5].map((y): Part => ({ t: 'box', at: [1.25, y, 0], size: [0.05, 0.05, 0.5], color: '#C9A77C', bias: 0.2 })),
  ...[0.16, 0.36].map((z): Part => ({ t: 'box', at: [-0.95, 1.06, z], size: [2.25, 0.025, 0.05], color: '#DDBE8E', bias: 0.31 })),
  ...[0.16, 0.36].map((z): Part => ({ t: 'box', at: [1.26, -0.6, z], size: [0.025, 1.68, 0.05], color: '#DDBE8E', bias: 0.21 })),
])

export const BRIDGE = def([
  { t: 'extrude', axis: 'y', at: -0.42, len: 0.84, profile: [[-1.5, 0], [-1.5, 0.05], [-0.9, 0.24], [0, 0.34], [0.9, 0.24], [1.5, 0.05], [1.5, 0], [0.9, 0.17], [0, 0.27], [-0.9, 0.17]], color: '#C99D6B', bias: 0.1 },
  ...[-0.44, 0.4].flatMap((y, i): Part[] => [
    ...[-1.1, -0.4, 0.35, 1.05].map((x): Part => ({ t: 'box', at: [x, y, 0.16], size: [0.05, 0.04, 0.5], color: '#A9443A', bias: i ? 0.4 : -0.1 })),
    { t: 'extrude', axis: 'y', at: y, len: 0.04, profile: [[-1.3, 0.46], [-0.7, 0.6], [0, 0.68], [0.7, 0.6], [1.3, 0.46], [1.3, 0.52], [0.7, 0.66], [0, 0.74], [-0.7, 0.66], [-1.3, 0.52]], color: '#A9443A', bias: i ? 0.42 : -0.08 },
  ]),
])

/** En bil i profil. Den grønne er kjent fra loggboka til Halvard. */
export const car = (body: string, estate: boolean): FurniDef => def([
  ...([[-0.55, -0.36], [0.55, -0.36], [-0.55, 0.3], [0.55, 0.3]] as V2[]).map(([x, y]): Part => ({ t: 'extrude', axis: 'y', at: y, len: 0.08, profile: oval(x, 0.15, 0.15, 0.15, 10), color: '#2A2E2F', bias: y > 0 ? 0.25 : -0.3 })),
  { t: 'extrude', axis: 'y', at: -0.36, len: 0.72, profile: [[-0.98, 0.14], [-1.0, 0.42], [-0.92, 0.5], [0.62, 0.52], [0.96, 0.44], [1.0, 0.34], [0.99, 0.14]], color: body },
  { t: 'extrude', axis: 'y', at: -0.32, len: 0.64, profile: estate ? [[-0.94, 0.5], [-0.86, 0.82], [0.2, 0.84], [0.52, 0.52]] : [[-0.62, 0.5], [-0.4, 0.8], [0.2, 0.82], [0.52, 0.52]], color: '#BFD8DC', bias: 0.1 },
  { t: 'box', at: [estate ? -0.88 : -0.42, -0.34, 0.81], size: [estate ? 1.1 : 0.64, 0.68, 0.05], color: body, tone: 0.08, bias: 0.2 },
  ...(estate ? [-0.86, -0.36, 0.14] : [-0.4, 0.14]).map((x): Part => ({ t: 'box', at: [x, 0.315, 0.5], size: [0.05, 0.015, 0.33], color: body, bias: 0.24 })),
  { t: 'box', at: [0.985, -0.3, 0.32], size: [0.02, 0.14, 0.09], color: '#FFF3C4', bias: 0.3 },
  { t: 'box', at: [0.985, 0.16, 0.32], size: [0.02, 0.14, 0.09], color: '#FFF3C4', bias: 0.3 },
  { t: 'box', at: [0.985, -0.14, 0.2], size: [0.02, 0.28, 0.08], color: '#FBF8F1', bias: 0.3 },
])

export const GNOME = def([
  { t: 'cyl', at: [0, 0, 0], r: 0.12, r2: 0.1, h: 0.22, color: '#3F6B78' },
  { t: 'cyl', at: [0, 0.03, 0.2], r: 0.1, r2: 0.05, h: 0.12, color: '#FBF8F1', bias: 0.05 },
  { t: 'cyl', at: [0, 0, 0.28], r: 0.085, h: 0.09, color: '#EDC3A2', bias: 0.02 },
  { t: 'cyl', at: [0, 0, 0.36], r: 0.11, r2: 0.01, h: 0.3, color: '#C2453B', bias: 0.06 },
])

export const BIRDBATH = def([
  { t: 'cyl', at: [0, 0, 0], r: 0.2, r2: 0.12, h: 0.1, color: '#B9BDB6' },
  { t: 'cyl', at: [0, 0, 0.1], r: 0.08, h: 0.42, color: '#C9CDC6', bias: 0.01 },
  { t: 'cyl', at: [0, 0, 0.52], r: 0.12, r2: 0.34, h: 0.12, color: '#B9BDB6', bias: 0.02 },
  { t: 'cyl', at: [0, 0, 0.62], r: 0.29, h: 0.02, color: '#9CC7D3', bias: 0.03 },
  { t: 'leaf', at: [0.2, 0.12, 0.72], r: 0.05, color: '#6F8FB0', bias: 0.2 },
])

export const SUNDIAL = def([
  { t: 'cyl', at: [0, 0, 0], r: 0.24, h: 0.08, color: '#A8ACA4' },
  { t: 'cyl', at: [0, 0, 0.08], r: 0.12, r2: 0.09, h: 0.5, color: '#C9CDC6', bias: 0.01 },
  { t: 'cyl', at: [0, 0, 0.58], r: 0.24, h: 0.05, color: '#D0A548', bias: 0.02 },
  { t: 'extrude', axis: 'y', at: -0.01, len: 0.02, profile: [[-0.16, 0.63], [0.14, 0.63], [-0.16, 0.86]], color: '#A97F2E', bias: 0.1 },
])

export const WHEELBARROW = def([
  { t: 'extrude', axis: 'y', at: -0.03, len: 0.06, profile: oval(0.5, 0.14, 0.14, 0.14, 10), color: '#2A2E2F', bias: -0.1 },
  ...[-0.2, 0.17].map((y): Part => ({ t: 'extrude', axis: 'y', at: y, len: 0.04, profile: [[-0.75, 0.42], [0.5, 0.12], [0.5, 0.17], [-0.75, 0.47]], color: WOOD, bias: y > 0 ? 0.2 : -0.1 })),
  { t: 'frustum', at: [-0.26, -0.14, 0.24], size: [0.56, 0.28], top: { at: [-0.38, -0.26], size: [0.8, 0.52] }, h: 0.26, color: '#4F8A6B' },
  ...([[-0.2, -0.05, '#E25A4B'], [0.05, 0.08, '#F2C879'], [0.25, -0.06, '#B889C0'], [-0.02, -0.14, '#F6F1E6']] as [number, number, string][]).flatMap(([x, y, c]): Part[] => [
    { t: 'leaf', at: [x, y, 0.58], r: 0.12, color: '#5FA374', bias: 0.2 },
    { t: 'leaf', at: [x + 0.02, y + 0.03, 0.66], r: 0.06, color: c, bias: 0.24 },
  ]),
])

export const SWING = def([
  ...[-0.8, 0.76].flatMap((x): Part[] => [
    { t: 'extrude', axis: 'x', at: x, len: 0.05, profile: [[-0.45, 0], [-0.38, 0], [0.03, 1.5], [-0.03, 1.5]], color: '#4F6F63', bias: -0.1 },
    { t: 'extrude', axis: 'x', at: x, len: 0.05, profile: [[0.45, 0], [0.38, 0], [-0.03, 1.5], [0.03, 1.5]], color: '#4F6F63', bias: 0.1 },
  ]),
  { t: 'box', at: [-0.66, -0.16, 0.36], size: [1.32, 0.42, 0.07], color: '#F1E3C4', bias: 0.02, front: { k: 'stripes', size: 9, color: '#D9826B' } },
  { t: 'box', at: [-0.66, -0.22, 0.43], size: [1.32, 0.06, 0.4], color: '#F1E3C4', front: { k: 'stripes', size: 9, color: '#D9826B' } },
  { t: 'box', at: [-0.92, -0.5, 1.5], size: [1.84, 1, 0.06], color: '#D9826B', bias: 0.6, front: { k: 'fringe' }, right: { k: 'fringe' }, top: { k: 'stripes', size: 12, color: '#F6E3D2' } },
])

export const FIREPIT = def([
  ...ring(7, 0.3).map(([x, y]): Part => ({ t: 'cyl', at: [x, y, 0], r: 0.09, r2: 0.07, h: 0.12, color: '#8B8F8C' })),
  { t: 'cyl', at: [0, 0, 0], r: 0.24, h: 0.05, color: '#3A322C', bias: 0.02 },
  { t: 'cyl', at: [-0.1, 0.05, 0.05], r: 0.035, h: 0.2, lean: [0.12, 0], color: '#7A5A38', bias: 0.1 },
  { t: 'cyl', at: [0.1, 0.05, 0.05], r: 0.035, h: 0.2, lean: [-0.12, 0], color: '#7A5A38', bias: 0.1 },
  { t: 'cyl', at: [0, 0.03, 0.1], r: 0.1, r2: 0.01, h: 0.3, color: '#F2A93B', bias: 0.14 },
  ...([[-0.75, 0.25], [0.7, 0.35]] as V2[]).map(([x, y]): Part => ({ t: 'cyl', at: [x, y, 0], r: 0.17, h: 0.28, color: '#A9764A' })),
], { at: [0, 0, 0.3], r: 1.7, power: 0.9 })

export const CHESS = def([
  { t: 'cyl', at: [0, 0, 0], r: 0.1, h: 0.5, color: '#A8ACA4' },
  { t: 'box', at: [-0.32, -0.32, 0.5], size: [0.64, 0.64, 0.06], color: '#F1E9DA', bias: 0.02, top: { k: 'checks', size: 8, color: '#5A4634' } },
  ...([[-0.18, 0.1, '#FBF8F1'], [0.02, -0.12, '#3A2C22'], [0.18, 0.18, '#3A2C22'], [-0.06, 0.2, '#FBF8F1']] as [number, number, string][]).map(([x, y, c]): Part => ({ t: 'cyl', at: [x, y, 0.56], r: 0.035, r2: 0.02, h: 0.1, color: c, bias: 0.1 })),
  ...([[-0.62, 0], [0.62, 0]] as V2[]).map(([x, y]): Part => ({ t: 'cyl', at: [x, y, 0], r: 0.17, r2: 0.19, h: 0.38, color: '#C99D6B' })),
])

export const STONE_CAT = def([
  { t: 'box', at: [-0.2, -0.16, 0], size: [0.4, 0.32, 0.16], color: '#A8ACA4' },
  { t: 'cyl', at: [0, 0, 0.16], r: 0.13, r2: 0.09, h: 0.24, color: '#C4C8C1', bias: 0.02 },
  { t: 'cyl', at: [0, 0.02, 0.38], r: 0.09, r2: 0.075, h: 0.13, color: '#D0D4CD', bias: 0.04 },
  { t: 'cyl', at: [-0.05, 0.02, 0.5], r: 0.03, r2: 0.003, h: 0.07, color: '#C4C8C1', bias: 0.05 },
  { t: 'cyl', at: [0.05, 0.02, 0.5], r: 0.03, r2: 0.003, h: 0.07, color: '#C4C8C1', bias: 0.05 },
])

export const HIVES = def(([[-0.4, '#F2C879'], [0.05, '#7FB0B8'], [0.5, '#E7A9A0']] as [number, string][]).flatMap(([x, c]): Part[] => [
  { t: 'box', at: [x - 0.17, -0.15, 0], size: [0.34, 0.3, 0.12], color: '#8A6A45' },
  { t: 'box', at: [x - 0.18, -0.16, 0.12], size: [0.36, 0.32, 0.26], color: c, bias: 0.02 },
  { t: 'box', at: [x - 0.18, -0.16, 0.39], size: [0.36, 0.32, 0.18], color: c, tone: 0.1, bias: 0.03 },
  { t: 'box', at: [x - 0.21, -0.19, 0.57], size: [0.42, 0.38, 0.05], color: WHITE, bias: 0.04 },
  { t: 'box', at: [x - 0.08, 0.16, 0.15], size: [0.16, 0.02, 0.04], color: '#3A2C22', bias: 0.2 },
]))

export const PLANTERS = def(([[-0.55, 0], [0.55, 0], [-0.55, 0.8], [0.55, 0.8]] as V2[]).flatMap(([x, y], i): Part[] => [
  { t: 'box', at: [x - 0.45, y - 0.25, 0], size: [0.9, 0.5, 0.3], color: '#C99D6B', front: { k: 'slats', n: 2, top: 2, bottom: 2, gap: 'rgba(90,55,25,0.3)' } },
  { t: 'box', at: [x - 0.4, y - 0.2, 0.3], size: [0.8, 0.4, 0.012], color: '#5A4030', bias: 0.02 },
  ...[-0.28, 0, 0.28].map((dx, j): Part => ({ t: 'leaf', at: [x + dx, y, 0.42], r: 0.11, color: ['#6FAE7E', '#4E9063', '#8FBF6A'][(i + j) % 3], bias: 0.1 })),
  ...[-0.28, 0.28].map((dx, j): Part => ({ t: 'leaf', at: [x + dx, y + 0.08, 0.42], r: 0.04, color: ['#E2683B', '#E25A4B', '#F2C879', '#B889C0'][(i + j) % 4], bias: 0.14 })),
]))

export const ARCH = def([
  ...[-0.55, 0.5].flatMap((y): Part[] => [
    { t: 'box', at: [-0.12, y, 0], size: [0.05, 0.05, 1.55], color: WHITE },
    { t: 'box', at: [0.12, y, 0], size: [0.05, 0.05, 1.55], color: WHITE },
    ...[0.3, 0.7, 1.1, 1.45].map((z, i): Part => ({ t: 'leaf', at: [0.02, y + 0.02, z], r: 0.13, color: i % 2 ? '#5FA374' : '#4E9063', bias: 0.1 })),
    ...[0.42, 0.9, 1.3].map((z, i): Part => ({ t: 'leaf', at: [0.08, y + 0.06, z], r: 0.055, color: i % 2 ? '#F6F1E6' : '#E58FA2', bias: 0.2 })),
  ]),
  { t: 'box', at: [-0.14, -0.6, 1.55], size: [0.34, 1.2, 0.06], color: WHITE, bias: 0.3 },
  ...[-0.45, -0.15, 0.15, 0.45].map((y, i): Part => ({ t: 'leaf', at: [0.05, y, 1.68], r: 0.17, color: i % 2 ? '#5FA374' : '#4E9063', bias: 0.4 })),
  ...[-0.5, -0.2, 0.1, 0.4].map((y, i): Part => ({ t: 'leaf', at: [0.14, y + 0.05, 1.66], r: 0.06, color: i % 2 ? '#F6F1E6' : '#E58FA2', bias: 0.5 })),
])

export const URNS = def(([[-0.3, '#E25A4B'], [0.3, '#F2C879']] as [number, string][]).flatMap(([x, c]): Part[] => [
  { t: 'cyl', at: [x, 0, 0], r: 0.12, r2: 0.18, h: 0.28, color: '#C06A42' },
  { t: 'cyl', at: [x, 0, 0.26], r: 0.2, h: 0.05, color: '#C06A42', tone: 0.12, bias: 0.01 },
  { t: 'leaf', at: [x, 0, 0.48], r: 0.19, color: '#4E9063', bias: 0.05 },
  ...([[-0.1, 0.5], [0.08, 0.56], [0, 0.42], [0.12, 0.44]] as V2[]).map(([dx, z]): Part => ({ t: 'leaf', at: [mm(x + dx), 0.1, z], r: 0.05, color: c, bias: 0.2 })),
]))

/** Brygge med rampe ned i vannet, og et badehus. */
export const BATHING = def([
  { t: 'box', at: [-1.9, -0.35, 0.02], size: [2.2, 0.7, 0.06], color: '#D9B98A', top: { k: 'slats', n: 12, top: 1, bottom: 1, gap: 'rgba(90,55,25,0.35)' } },
  { t: 'extrude', axis: 'y', at: 0.36, len: 0.5, profile: [[-1.9, 0], [-0.2, 0.08], [-0.2, 0.03], [-1.9, -0.06]], color: '#C99D6B', bias: 0.1 },
  ...[-1.85, -1.1, -0.35].map((x): Part => ({ t: 'box', at: [x, 0.88, 0], size: [0.04, 0.04, 0.5], color: WHITE, bias: 0.3 })),
  { t: 'box', at: [-1.85, 0.88, 0.48], size: [1.54, 0.04, 0.05], color: WHITE, bias: 0.32 },
  { t: 'box', at: [-0.1, -1.7, 0], size: [0.8, 0.7, 0.9], color: '#F6F3EA', front: { k: 'stripes', size: 9, color: '#2F5D7C' }, right: { k: 'stripes', size: 9, color: '#2F5D7C' } },
  { t: 'extrude', axis: 'y', at: -1.78, len: 0.86, profile: [[-0.2, 0.88], [0.3, 1.25], [0.8, 0.88]], color: '#C2453B', bias: 0.3 },
])

