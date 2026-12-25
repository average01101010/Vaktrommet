import type { FurniDef, Part, V2 } from '../types'
import { arch, mm, squareLegs, strap, turnedFeet } from './helpers'

/**
 * Det Halvard og Grete har med seg. Tingene hører til historiene deres og kan
 * ikke kjøpes, men de kan flyttes rundt som alt annet.
 */
const BRASS = '#D0A548'

export const HALVARD: FurniDef[] = [
  {
    id: 'halvard.kiste',
    name: 'Skipskista',
    family: 'halvard',
    kind: 'kommode',
    size: [1, 1],
    height: 0.66,
    palette: { wood: '#3F6B78', band: '#7A5A38', metal: BRASS },
    parts: [
      { t: 'box', at: [0.03, 0.12, 0], size: [0.64, 0.46, 0.38], color: '$wood', front: { k: 'floral', size: 22, color: '#E9C46A', color2: '#C2453B' }, right: { k: 'panel', line: 'rgba(255,240,210,0.35)' }, left: { k: 'panel', line: 'rgba(255,240,210,0.35)' }, back: { k: 'panel', line: 'rgba(255,240,210,0.35)' } },
      // Buet lokk
      { t: 'extrude', axis: 'x', at: 0.03, len: 0.64, profile: [[0.12, 0.38], ...arch(0.12, 0.58, 0.4, 0.62, 7), [0.58, 0.38]], color: '$wood', tone: 0.08, bias: 0.05 },
      ...[0.1, 0.52].map((x, i): Part => ({ t: 'extrude', axis: 'x', at: x, len: 0.07, profile: strap([[0.105, 0], [0.105, 0.4], ...arch(0.105, 0.595, 0.41, 0.645, 7), [0.595, 0.4], [0.595, 0]], [[0.12, 0], [0.12, 0.38], ...arch(0.12, 0.58, 0.4, 0.62, 7), [0.58, 0.38], [0.58, 0]]), color: '$band', bias: 0.3 + i * 0.01 })),
      { t: 'box', at: [0.29, 0.58, 0.28], size: [0.12, 0.02, 0.14], color: '$metal', bias: 0.35, on: 'front' },
    ],
  },
  {
    id: 'halvard.kikkert',
    name: 'Messingkikkerten',
    family: 'halvard',
    kind: 'pynt',
    size: [1, 1],
    height: 1.38,
    palette: { wood: '#7A4B2C', metal: BRASS, dark: '#3A3E3F' },
    parts: [
      { t: 'cyl', at: [0.35, 0.12, 0], r: 0.02, r2: 0.026, h: 0.96, lean: [0, 0.23], color: '$wood', bias: -0.2 },
      { t: 'cyl', at: [0.12, 0.52, 0], r: 0.02, r2: 0.026, h: 0.96, lean: [0.23, -0.17], color: '$wood' },
      { t: 'cyl', at: [0.58, 0.52, 0], r: 0.02, r2: 0.026, h: 0.96, lean: [-0.23, -0.17], color: '$wood' },
      { t: 'cyl', at: [0.35, 0.35, 0.4], r: 0.15, h: 0.02, color: '$metal', tone: -0.1, bias: -0.05 },
      { t: 'cyl', at: [0.35, 0.35, 0.94], r: 0.055, h: 0.08, color: '$dark', bias: 0.3 },
      // Røret peker skrått opp og ut
      { t: 'extrude', axis: 'x', at: 0.29, len: 0.12, profile: [[0.02, 0.98], [0.02, 1.07], [0.3, 1.17], [0.3, 1.06]], color: '$metal', tone: -0.15, bias: 0.32 },
      { t: 'extrude', axis: 'x', at: 0.27, len: 0.16, profile: [[0.28, 1.03], [0.28, 1.19], [0.62, 1.32], [0.62, 1.14]], color: '$metal', bias: 0.36 },
      { t: 'extrude', axis: 'x', at: 0.25, len: 0.2, profile: [[0.6, 1.1], [0.6, 1.33], [0.69, 1.36], [0.69, 1.12]], color: '$dark', bias: 0.4 },
    ],
  },
  {
    id: 'halvard.stol',
    name: 'Kapteinsstol',
    family: 'halvard',
    kind: 'stol',
    size: [1, 1],
    height: 0.86,
    palette: { wood: '#8A5630', seat: '#2F4A63' },
    sit: { at: [0.35, 0.4], z: 0.46 },
    parts: [
      { t: 'cyl', at: [0.14, 0.16, 0], r: 0.022, r2: 0.03, h: 0.4, lean: [0.03, 0.03], color: '$wood', bias: -0.35 },
      { t: 'cyl', at: [0.56, 0.16, 0], r: 0.022, r2: 0.03, h: 0.4, lean: [-0.03, 0.03], color: '$wood', bias: -0.35 },
      { t: 'cyl', at: [0.14, 0.58, 0], r: 0.022, r2: 0.03, h: 0.4, lean: [0.03, -0.04], color: '$wood', bias: -0.35 },
      { t: 'cyl', at: [0.56, 0.58, 0], r: 0.022, r2: 0.03, h: 0.4, lean: [-0.03, -0.04], color: '$wood', bias: -0.35 },
      { t: 'cyl', at: [0.35, 0.37, 0.39], r: 0.29, h: 0.05, color: '$wood' },
      { t: 'cyl', at: [0.35, 0.38, 0.44], r: 0.23, h: 0.035, color: '$seat', bias: 0.02 },
      // Pinner i en halvsirkel rundt ryggen, med en bred bøyle over
      ...Array.from({ length: 7 }, (_, i): Part => {
        const a = Math.PI + (i / 6) * Math.PI
        const [x, y] = [0.35 + Math.cos(a) * 0.27, 0.36 + Math.sin(a) * 0.27]
        return { t: 'cyl', at: [mm(x), mm(y), 0.44], r: 0.014, h: 0.28, color: '$wood', tone: 0.06 }
      }),
      ...Array.from({ length: 19 }, (_, i): Part => {
        const a = Math.PI * 0.97 + (i / 18) * Math.PI * 1.06
        const [x, y] = [0.35 + Math.cos(a) * 0.28, 0.36 + Math.sin(a) * 0.28]
        return { t: 'cyl', at: [mm(x), mm(y), 0.7], r: 0.04, h: i > 5 && i < 13 ? 0.12 : 0.05, color: '$wood', bias: 0.02 }
      }),
    ],
  },
  {
    id: 'halvard.pult',
    name: 'Skråpult med loggbok',
    family: 'halvard',
    kind: 'nattbord',
    size: [1, 1],
    height: 1.16,
    palette: { wood: '#6B4630', paper: '#FBF3DF', metal: BRASS },
    parts: [
      ...squareLegs(0.08, 0.14, 0.62, 0.56, 0.72, '$wood', 0.06),
      { t: 'box', at: [0.1, 0.17, 0.16], size: [0.5, 0.36, 0.03], color: '$wood', tone: 0.05, bias: -0.2 },
      { t: 'box', at: [0.18, 0.22, 0.19], size: [0.3, 0.26, 0.13], color: '#7A2E2A', bias: -0.15, front: { k: 'stripes', dir: 'y', size: 4, color: 'rgba(251,243,223,0.75)' } },
      { t: 'box', at: [0.05, 0.12, 0.7], size: [0.6, 0.46, 0.14], color: '$wood', front: { k: 'drawers', n: 1 }, right: { k: 'panel' }, left: { k: 'panel' }, back: { k: 'panel' } },
      // Den skrå plata
      { t: 'extrude', axis: 'x', at: 0.04, len: 0.62, profile: [[0.11, 0.84], [0.11, 1.08], [0.18, 1.1], [0.6, 0.88], [0.6, 0.84]], color: '$wood', tone: 0.08, bias: 0.05 },
      // Oppslått protokoll
      { t: 'extrude', axis: 'x', at: 0.13, len: 0.21, profile: [[0.24, 1.075], [0.24, 1.1], [0.54, 0.945], [0.54, 0.915]], color: '$paper', bias: 0.3 },
      { t: 'extrude', axis: 'x', at: 0.35, len: 0.21, profile: [[0.24, 1.075], [0.24, 1.1], [0.54, 0.945], [0.54, 0.915]], color: '$paper', tone: 0.3, bias: 0.31 },
      { t: 'cyl', at: [0.56, 0.17, 1.08], r: 0.03, h: 0.05, color: '#22354A', bias: 0.32 },
    ],
  },
  {
    id: 'halvard.fyrlykt',
    name: 'Linsa fra fyret',
    family: 'halvard',
    kind: 'lampe',
    size: [1, 1],
    height: 1.34,
    palette: { metal: BRASS, glass: '#CDE8E6', dark: '#7B5B28' },
    light: { at: [0.35, 0.35, 0.8], r: 2.4, power: 1 },
    parts: [
      { t: 'cyl', at: [0.35, 0.35, 0], r: 0.27, h: 0.08, color: '$dark' },
      { t: 'cyl', at: [0.35, 0.35, 0.08], r: 0.2, r2: 0.13, h: 0.26, color: '$metal', tone: -0.12 },
      { t: 'cyl', at: [0.35, 0.35, 0.34], r: 0.25, h: 0.05, color: '$metal' },
      // Slipte glassringer rundt en sterk midte
      ...([[0.2, 0.39], [0.235, 0.47], [0.26, 0.55], [0.27, 0.64], [0.26, 0.78], [0.235, 0.86], [0.2, 0.94]] as V2[]).map(([r, z], i): Part => ({ t: 'cyl', at: [0.35, 0.35, z], r, r2: r, h: i === 3 ? 0.13 : 0.07, color: '$glass', tone: i % 2 ? -0.12 : 0.18, bias: 0.05 + i * 0.01 })),
      { t: 'cyl', at: [0.35, 0.35, 0.66], r: 0.12, h: 0.09, color: '#FFF3C4', bias: 0.5 },
      { t: 'cyl', at: [0.35, 0.35, 1.01], r: 0.24, h: 0.04, color: '$metal', bias: 0.2 },
      { t: 'cyl', at: [0.35, 0.35, 1.05], r: 0.22, r2: 0.06, h: 0.17, color: '$metal', tone: -0.1, bias: 0.22 },
      { t: 'cyl', at: [0.35, 0.35, 1.22], r: 0.045, r2: 0.02, h: 0.1, color: '$dark', bias: 0.24 },
    ],
  },
  {
    id: 'halvard.skute',
    name: 'Skarvøya-skuta',
    family: 'halvard',
    kind: 'pynt',
    size: [1, 1],
    height: 1.46,
    palette: { wood: '#6B4630', hull: '#8E2F2A', sail: '#FBF3DF' },
    parts: [
      ...turnedFeet(0.14, 0.2, 0.56, 0.5, 0.42, '$wood', 0.03),
      { t: 'box', at: [0.05, 0.12, 0.42], size: [0.6, 0.46, 0.04], color: '$wood', tone: 0.08 },
      { t: 'box', at: [0.18, 0.3, 0.46], size: [0.05, 0.1, 0.06], color: '$wood', bias: 0.2 },
      { t: 'box', at: [0.46, 0.3, 0.46], size: [0.05, 0.1, 0.06], color: '$wood', bias: 0.2 },
      { t: 'extrude', axis: 'y', at: 0.27, len: 0.16, profile: [[0.14, 0.52], [0.56, 0.52], [0.68, 0.7], [0.03, 0.7]], color: '$hull', bias: 0.3 },
      { t: 'extrude', axis: 'y', at: 0.28, len: 0.14, profile: [[0.05, 0.69], [0.66, 0.69], [0.68, 0.73], [0.03, 0.73]], color: '$sail', bias: 0.33 },
      { t: 'cyl', at: [0.25, 0.35, 0.72], r: 0.012, h: 0.66, color: '$wood', bias: 0.36 },
      { t: 'cyl', at: [0.47, 0.35, 0.72], r: 0.012, h: 0.58, color: '$wood', bias: 0.36 },
      { t: 'extrude', axis: 'y', at: 0.35, len: 0.012, profile: [[0.27, 0.8], [0.44, 0.8], [0.4, 1.18], [0.27, 1.34]], color: '$sail', bias: 0.4 },
      { t: 'extrude', axis: 'y', at: 0.35, len: 0.012, profile: [[0.49, 0.8], [0.66, 0.8], [0.6, 1.08], [0.49, 1.24]], color: '$sail', tone: -0.06, bias: 0.41 },
      { t: 'extrude', axis: 'y', at: 0.35, len: 0.012, profile: [[0.02, 0.76], [0.23, 0.8], [0.23, 1.26]], color: '$sail', tone: 0.05, bias: 0.39 },
      { t: 'box', at: [0.25, 0.35, 1.36], size: [0.11, 0.01, 0.07], color: '#C2453B', bias: 0.42 },
    ],
  },
]

export const GRETE: FurniDef[] = [
  {
    id: 'grete.symaskin',
    name: 'Trøsymaskinen',
    family: 'grete',
    kind: 'nattbord',
    size: [2, 1],
    height: 1.16,
    palette: { iron: '#2E3436', wood: '#9A5F36', body: '#1F2A2C', gold: '#E0B04A', cloth: '#C2566A' },
    parts: [
      // Støpejernsunderstell med gavler, pedal og svinghjul
      { t: 'extrude', axis: 'x', at: 0.12, len: 0.05, profile: [[0.08, 0], [0.62, 0], [0.56, 0.06], [0.4, 0.34], [0.54, 0.62], [0.16, 0.62], [0.3, 0.34], [0.14, 0.06]], color: '$iron', bias: -0.3 },
      { t: 'extrude', axis: 'x', at: 1.23, len: 0.05, profile: [[0.08, 0], [0.62, 0], [0.56, 0.06], [0.4, 0.34], [0.54, 0.62], [0.16, 0.62], [0.3, 0.34], [0.14, 0.06]], color: '$iron', bias: -0.1 },
      { t: 'box', at: [0.17, 0.33, 0.3], size: [1.06, 0.05, 0.05], color: '$iron', bias: -0.25 },
      { t: 'box', at: [0.45, 0.2, 0.09], size: [0.5, 0.32, 0.04], color: '$iron', tone: 0.1, bias: -0.24, top: { k: 'slats', n: 5, top: 4, bottom: 4, gap: 'rgba(255,255,255,0.18)' } },
      { t: 'box', at: [0.03, 0.08, 0.62], size: [1.34, 0.54, 0.05], color: '$wood', top: { k: 'grain', n: 4 } },
      // Maskinen
      { t: 'box', at: [0.42, 0.22, 0.67], size: [0.68, 0.2, 0.05], color: '$body', bias: 0.3 },
      { t: 'box', at: [0.9, 0.23, 0.72], size: [0.17, 0.17, 0.3], color: '$body', bias: 0.33, front: { k: 'floral', size: 9, color: '$gold', color2: '$gold' } },
      { t: 'extrude', axis: 'y', at: 0.24, len: 0.15, profile: [[0.42, 0.9], [0.42, 1.02], [0.52, 1.08], [1.07, 1.08], [1.07, 0.98], [0.56, 0.96]], color: '$body', tone: 0.06, bias: 0.36 },
      { t: 'box', at: [0.44, 0.27, 0.74], size: [0.07, 0.08, 0.18], color: '$body', bias: 0.35 },
      { t: 'extrude', axis: 'x', at: 1.09, len: 0.05, profile: Array.from({ length: 12 }, (_, i): V2 => [mm(0.31 + Math.cos((i / 12) * Math.PI * 2) * 0.11), mm(0.94 + Math.sin((i / 12) * Math.PI * 2) * 0.13)]), color: '$gold', bias: 0.4 },
      { t: 'cyl', at: [0.66, 0.31, 1.08], r: 0.03, h: 0.07, color: '$cloth', bias: 0.42 },
      // Tøyet som er under nåla
      { t: 'box', at: [0.12, 0.2, 0.67], size: [0.32, 0.34, 0.012], color: '$cloth', bias: 0.31, top: { k: 'floral', size: 12, color: '#FBF3E6', color2: '#F2C879' } },
      { t: 'box', at: [0.12, 0.62, 0.42], size: [0.32, 0.012, 0.26], color: '$cloth', bias: 0.31, front: { k: 'floral', size: 12, color: '#FBF3E6', color2: '#F2C879' } },
    ],
  },
  {
    id: 'grete.skjermbrett',
    name: 'Skjermbrettet med bildene',
    family: 'grete',
    kind: 'pynt',
    size: [2, 1],
    height: 1.52,
    palette: { frame: '#8A4A5A', cloth: '#F6E9D8', metal: BRASS },
    parts: ([[0.02, 0.34, 0.46, 0.18, 0], [0.48, 0.2, 0.92, 0.36, 1], [0.94, 0.36, 1.38, 0.2, 2]] as number[][]).flatMap(([x0, y0, x1, y1, i]): Part[] => {
      const at = (t: number, o: number): V2 => [mm(x0 + (x1 - x0) * t), mm(y0 + (y1 - y0) * t + o)]
      const slab = (t0: number, t1: number, z: number, h: number, color: string, o: number, bias: number): Part => ({ t: 'prism', pts: [at(t0, o), at(t1, o), at(t1, o + 0.035), at(t0, o + 0.035)], z, h, color, bias })
      const b = i * 0.04
      return [
        slab(0, 1, 0.06, 1.4, '$frame', 0, b),
        slab(0, 0.1, 0, 0.06, '$frame', 0, b),
        slab(0.9, 1, 0, 0.06, '$frame', 0, b),
        slab(0.09, 0.91, 0.14, 1.24, '$cloth', 0.02, b + 0.02),
        ...([[0.2, 0.62, 1.04, 0.26], [0.4, 0.8, 0.62, 0.3], [0.18, 0.56, 0.24, 0.26]] as number[][]).flatMap(([a, c, z, h], j): Part[] => [
          slab(a, c, z, h, '$metal', 0.045, b + 0.4 + j * 0.01),
          slab(a + 0.05, c - 0.05, z + 0.03, h - 0.06, ['#C8B090', '#9FB4B8', '#D9C6A5'][(j + i) % 3], 0.055, b + 0.44 + j * 0.01),
          slab(a + 0.12, a + 0.2, z + 0.03, h * 0.5, '#5A4634', 0.062, b + 0.48 + j * 0.01),
          slab(c - 0.2, c - 0.12, z + 0.03, h * 0.42, '#7A5A48', 0.062, b + 0.48 + j * 0.01),
        ]),
      ]
    }),
  },
  {
    id: 'grete.lappeteppe',
    name: 'Lappeteppe av brudekjoler',
    family: 'grete',
    kind: 'teppe',
    size: [2, 3],
    height: 0.02,
    layer: 'gulv',
    palette: { base: '#FBF3E6' },
    parts: [
      { t: 'box', at: [0.04, 0.04, 0], size: [1.32, 2.02, 0.008], color: '#C2566A', bias: -9 },
      { t: 'box', at: [0.09, 0.09, 0.008], size: [1.22, 1.92, 0.01], color: '$base', bias: -8.9, top: { k: 'patches', n: 5 } },
    ],
  },
]
