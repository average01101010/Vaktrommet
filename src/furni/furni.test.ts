import { describe, expect, it } from 'vitest'
import { CATALOG, FURNI } from './catalog'
import { DECO_NAMES } from '@/components/ward/furni/decos'
import { footprintOf, liePoint, placer, sitPoint } from './geometry'
import { RoomResident } from '@/components/ward/furni/resident'
import { accessTiles, blockedTiles, canPlace, checkRoom, findPath, firstFreeSpot, PROTO_ROOM, sanitize, tilesOf } from './grid'
import { TILE, type DecoSpec, type FurniDef, type Part, type Placement, type Rot } from './types'

const ROOM = PROTO_ROOM
const ROTS: Rot[] = [0, 1, 2, 3]
const place = (uid: number, id: string, x: number, y: number, rot: Rot = 0): Placement => ({ uid, id, x, y, rot })

/** Ytterpunktene til en del: [xMin, yMin, xMax, yMax, zMax]. */
function extent(part: Part): number[] {
  switch (part.t) {
    case 'box':
      return [part.at[0], part.at[1], part.at[0] + part.size[0], part.at[1] + part.size[1], part.at[2] + part.size[2]]
    case 'cyl': {
      const r = Math.max(part.r, part.r2 ?? part.r)
      const [lx, ly] = part.lean ?? [0, 0]
      return [Math.min(part.at[0], part.at[0] + lx) - r, Math.min(part.at[1], part.at[1] + ly) - r, Math.max(part.at[0], part.at[0] + lx) + r, Math.max(part.at[1], part.at[1] + ly) + r, part.at[2] + part.h]
    }
    case 'frustum':
      return [
        Math.min(part.at[0], part.top.at[0]),
        Math.min(part.at[1], part.top.at[1]),
        Math.max(part.at[0] + part.size[0], part.top.at[0] + part.top.size[0]),
        Math.max(part.at[1] + part.size[1], part.top.at[1] + part.top.size[1]),
        part.at[2] + part.h,
      ]
    case 'prism':
      return [Math.min(...part.pts.map((p) => p[0])), Math.min(...part.pts.map((p) => p[1])), Math.max(...part.pts.map((p) => p[0])), Math.max(...part.pts.map((p) => p[1])), part.z + part.h]
    case 'extrude': {
      const us = part.profile.map((p) => p[0])
      const top = Math.max(...part.profile.map((p) => p[1]))
      return part.axis === 'y' ? [Math.min(...us), part.at, Math.max(...us), part.at + part.len, top] : [part.at, Math.min(...us), part.at + part.len, Math.max(...us), top]
    }
    case 'leaf':
      return [part.at[0] - part.r, part.at[1] - part.r, part.at[0] + part.r, part.at[1] + part.r, part.at[2] + part.r]
  }
}

const decosOf = (part: Part): DecoSpec[] => (part.t === 'box' ? [part.front, part.back, part.left, part.right, part.top].filter((d): d is DecoSpec => Boolean(d)) : [])

describe('katalogen', () => {
  it('har unike, faste ID-er på formen familie.navn', () => {
    expect(new Set(CATALOG.map((d) => d.id)).size).toBe(CATALOG.length)
    for (const def of CATALOG) expect(def.id).toMatch(new RegExp(`^${def.family}\\.[a-z]+$`))
  })

  it('har seng, stol, nattbord, lampe og kommode i hver stilfamilie', () => {
    for (const family of ['furu', 'teak', 'bestemor']) {
      const kinds = CATALOG.filter((d) => d.family === family).map((d) => d.kind).sort()
      expect(kinds).toEqual(['kommode', 'lampe', 'nattbord', 'seng', 'stol'])
    }
  })

  it('er ren data: oppskriftene tåler å lagres og leses som JSON', () => {
    expect(JSON.parse(JSON.stringify(CATALOG))).toEqual(CATALOG)
  })

  it.each(CATALOG.map((d) => [d.id, d] as [string, FurniDef]))('%s holder seg innenfor fotavtrykket og høyden sin', (_, def) => {
    const W = def.size[0] * TILE
    const D = def.size[1] * TILE
    for (const part of def.parts) {
      const [x0, y0, x1, y1, z1] = extent(part)
      expect(x0).toBeGreaterThanOrEqual(-0.06)
      expect(y0).toBeGreaterThanOrEqual(-0.06)
      expect(x1).toBeLessThanOrEqual(W + 0.06)
      expect(y1).toBeLessThanOrEqual(D + 0.06)
      expect(z1).toBeLessThanOrEqual(def.height + 0.03)
    }
    for (const at of [def.sit?.at, def.lie?.at]) {
      if (!at) continue
      expect(at[0]).toBeGreaterThan(0)
      expect(at[0]).toBeLessThan(W)
      expect(at[1]).toBeGreaterThan(0)
      expect(at[1]).toBeLessThan(D)
    }
  })

  it('bruker bare dekor og palettfarger som finnes', () => {
    for (const def of CATALOG) {
      for (const part of def.parts) {
        if (part.color.startsWith('$')) expect(def.palette[part.color.slice(1)], `${def.id}: ${part.color}`).toBeDefined()
        for (const deco of decosOf(part)) {
          expect(DECO_NAMES.has(deco.k), `${def.id}: ${deco.k}`).toBe(true)
          for (const value of Object.values(deco)) if (typeof value === 'string' && value.startsWith('$')) expect(def.palette[value.slice(1)], `${def.id}: ${value}`).toBeDefined()
        }
      }
    }
  })

  it('lar stoler sittes i og senger ligges i', () => {
    for (const def of CATALOG) {
      if (def.kind === 'stol') expect(def.sit).toBeDefined()
      if (def.kind === 'seng') expect(def.lie).toBeDefined()
    }
  })
})

describe('rotasjon', () => {
  it('bytter om bredde og dybde ved kvart omdreining', () => {
    const bed = FURNI['furu.seng']
    expect(ROTS.map((r) => footprintOf(bed, r))).toEqual([[1, 3], [3, 1], [1, 3], [3, 1]])
  })

  it('holder alle punkter innenfor det snudde fotavtrykket', () => {
    for (const def of CATALOG) {
      const W = def.size[0] * TILE
      const D = def.size[1] * TILE
      for (const rot of ROTS) {
        const [fw, fd] = footprintOf(def, rot).map((n) => n * TILE)
        const { pt } = placer(def, 2, 3, rot)
        for (const [x, y] of [[0, 0], [W, 0], [0, D], [W, D], [W / 2, D / 3]]) {
          const [wx, wy] = pt(x, y)
          expect(wx).toBeGreaterThanOrEqual(2 - 1e-9)
          expect(wx).toBeLessThanOrEqual(2 + fw + 1e-9)
          expect(wy).toBeGreaterThanOrEqual(3 - 1e-9)
          expect(wy).toBeLessThanOrEqual(3 + fd + 1e-9)
        }
      }
    }
  })

  it('snur retninger med møbelet: hodeenden på senga følger med rundt', () => {
    const bed = FURNI['furu.seng']
    expect(ROTS.map((r) => liePoint(bed, 0, 0, r)!.head.map((n) => n + 0))).toEqual([[0, -1], [1, 0], [0, 1], [-1, 0]])
    const seat = sitPoint(FURNI['furu.stol'], 0.7, 1.4, 2)!
    expect(seat[0]).toBeGreaterThan(0.7)
    expect(seat[0]).toBeLessThan(1.4)
    expect(seat[1]).toBeGreaterThan(1.4)
    expect(seat[1]).toBeLessThan(2.1)
  })
})

describe('rutenettet', () => {
  it('nekter møbler utenfor veggene, oppå hverandre og foran døra', () => {
    const chair = FURNI['furu.stol']
    const bed = FURNI['furu.seng']
    expect(canPlace(ROOM, chair, 0, 0, 0, [], FURNI)).toBe(true)
    expect(canPlace(ROOM, bed, 0, 4, 0, [], FURNI)).toBe(false)
    expect(canPlace(ROOM, bed, 2, 0, 1, [], FURNI)).toBe(false)
    expect(canPlace(ROOM, chair, ROOM.door[0], ROOM.door[1], 0, [], FURNI)).toBe(false)
    const placed = [place(1, 'furu.seng', 0, 0)]
    expect(canPlace(ROOM, chair, 0, 2, 0, placed, FURNI)).toBe(false)
    expect(canPlace(ROOM, chair, 1, 2, 0, placed, FURNI)).toBe(true)
    // Møbelet man holder kolliderer ikke med seg selv
    expect(canPlace(ROOM, bed, 0, 1, 0, placed, FURNI, 1)).toBe(true)
  })

  it('lar tepper ligge under møbler og over dørmatta, men ikke oppå hverandre', () => {
    const rug = FURNI['felles.fillerye']
    const placed = [place(1, 'furu.stol', 1, 2)]
    expect(canPlace(ROOM, rug, 1, 2, 0, placed, FURNI)).toBe(true)
    expect(canPlace(ROOM, rug, 0, 3, 0, [], FURNI)).toBe(true)
    expect(canPlace(ROOM, rug, 1, 1, 0, [place(2, 'felles.fillerye', 1, 2)], FURNI)).toBe(false)
    expect(blockedTiles([place(2, 'felles.fillerye', 1, 2)], FURNI).size).toBe(0)
  })

  it('finner en ledig plass til et nytt møbel, og sier fra når rommet er fullt', () => {
    const spot = firstFreeSpot(ROOM, FURNI['furu.kommode'], [], FURNI)!
    expect(canPlace(ROOM, FURNI['furu.kommode'], spot.x, spot.y, spot.rot, [], FURNI)).toBe(true)
    const full: Placement[] = []
    for (let x = 0; x < ROOM.cols; x++) for (let y = 0; y < ROOM.rows; y++) if (!(x === ROOM.door[0] && y === ROOM.door[1])) full.push(place(full.length + 1, 'felles.plante', x, y))
    expect(firstFreeSpot(ROOM, FURNI['furu.stol'], full, FURNI)).toBeNull()
  })

  it('finner veien rundt møbler, og gir opp når det er stengt', () => {
    const wall = [place(1, 'furu.seng', 0, 2, 1), place(2, 'furu.stol', 3, 2)]
    const blocked = blockedTiles(wall, FURNI)
    expect(findPath(ROOM, blocked, [0, 4], [0, 0])).toBeNull()
    const gap = blockedTiles([wall[0]], FURNI)
    const path = findPath(ROOM, gap, [0, 4], [0, 0])!
    expect(path.at(-1)).toEqual([0, 0])
    expect(path.some(([x, y]) => x === 3 && y === 2)).toBe(true)
    for (const [x, y] of path) expect(gap.has(`${x},${y}`)).toBe(false)
  })

  it('gir forsiden av møbelet først når man skal bruke det', () => {
    const chair = place(1, 'furu.stol', 1, 1)
    const blocked = blockedTiles([chair], FURNI)
    expect(accessTiles(ROOM, FURNI['furu.stol'], chair, blocked)[0]).toEqual([1, 2])
    expect(accessTiles(ROOM, FURNI['furu.stol'], { ...chair, rot: 2 }, blocked)[0]).toEqual([1, 0])
    expect(tilesOf(FURNI['furu.seng'], 0, 0, 1)).toHaveLength(3)
  })

  it('sier fra når rommet ikke virker', () => {
    expect(checkRoom(ROOM, [], FURNI)).toEqual({ ok: false, problems: ['Rommet mangler seng.'] })
    expect(checkRoom(ROOM, [place(1, 'furu.seng', 0, 0)], FURNI).ok).toBe(true)
    // Senga står i hjørnet bak en rekke møbler
    const sealed = [place(1, 'teak.seng', 3, 0), place(2, 'furu.kommode', 1, 0, 1), place(3, 'teak.kommode', 2, 2, 1), place(4, 'felles.plante', 3, 3)]
    expect(checkRoom(ROOM, sealed, FURNI).problems).toContain('Senga kan ikke nås fra døra.')
  })

  it('rydder opp i et lagret rom: ukjente og overlappende møbler faller bort', () => {
    const saved = [place(1, 'furu.seng', 0, 0), place(2, 'finnes.ikke', 2, 2), place(3, 'furu.stol', 0, 1), place(4, 'furu.stol', 9, 9), place(5, 'teak.stol', 2, 2)]
    expect(sanitize(ROOM, saved, FURNI).map((p) => p.uid)).toEqual([1, 5])
  })
})

describe('beboeren', () => {
  const layout = [place(1, 'furu.seng', 0, 0), place(2, 'furu.stol', 3, 2), place(3, 'furu.kommode', 2, 5), place(4, 'felles.fillerye', 1, 2)]

  it('setter seg i stolen og legger seg i senga av seg selv', () => {
    const r = new RoomResident(ROOM)
    const seen = new Set<string>()
    for (let t = 0; t < 400; t += 0.1) {
      r.update(0.1, layout, FURNI)
      seen.add(r.pose)
      const blocked = blockedTiles(layout, FURNI)
      if (r.pose === 'gaar' || r.pose === 'staar') expect(blocked.has(`${r.tile[0]},${r.tile[1]}`)).toBe(false)
    }
    expect(seen).toContain('sitter')
    expect(seen).toContain('ligger')
    expect(seen).toContain('gaar')
  })

  it('går dit spilleren ber om, og sitter på stolens sete', () => {
    const r = new RoomResident(ROOM)
    expect(r.goTo(2, layout, FURNI)).toBe(true)
    for (let t = 0; t < 12 && r.pose !== 'sitter'; t += 0.1) r.update(0.1, layout, FURNI)
    expect(r.pose).toBe('sitter')
    const seat = sitPoint(FURNI['furu.stol'], 3 * TILE, 2 * TILE, 0)!
    expect([r.x, r.y, r.z]).toEqual(seat)
  })

  it('reiser seg når stolen flyttes, og flytter seg når noe settes der hun står', () => {
    const r = new RoomResident(ROOM)
    r.goTo(2, layout, FURNI)
    for (let t = 0; t < 12 && r.pose !== 'sitter'; t += 0.1) r.update(0.1, layout, FURNI)
    const moved = layout.map((p) => (p.uid === 2 ? { ...p, x: 2, y: 3 } : p))
    r.update(0.1, moved, FURNI)
    expect(r.pose).not.toBe('sitter')
    expect(r.z).toBe(0)
    const onTop = [...moved, place(9, 'felles.plante', r.tile[0], r.tile[1])]
    r.update(0.1, onTop, FURNI)
    expect(blockedTiles(onTop, FURNI).has(`${r.tile[0]},${r.tile[1]}`)).toBe(false)
  })

  it('nekter når møbelet ikke kan nås', () => {
    const r = new RoomResident(ROOM)
    const sealed = [place(1, 'teak.seng', 3, 0), place(2, 'furu.kommode', 1, 0, 1), place(3, 'teak.kommode', 2, 2, 1), place(4, 'felles.plante', 3, 3)]
    expect(r.goTo(1, sealed, FURNI)).toBe(false)
  })
})
