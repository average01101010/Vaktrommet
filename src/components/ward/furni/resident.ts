import { liePoint, sitPoint } from '@/furni/geometry'
import { accessTiles, blockedTiles, findPath, isDoorway, reachable, tilesOf, type Defs, type RoomShape } from '@/furni/grid'
import { TILE, type Placement, type V2, type V3 } from '@/furni/types'

/**
 * Beboeren på nært hold. Hun finner selv veien mellom møblene, rute for
 * rute, og bruker det som står der: setter seg i stolen, legger seg i senga
 * og stopper opp ved kommoden eller planta. Flyttes et møbel mens hun bruker
 * det, reiser hun seg og finner noe annet å gjøre.
 */
export type Pose = 'gaar' | 'staar' | 'sitter' | 'ligger'

const center = (t: V2): V2 => [(t[0] + 0.5) * TILE, (t[1] + 0.5) * TILE]
const tileKey = (t: V2) => `${t[0]},${t[1]}`

export class RoomResident {
  x: number
  y: number
  z = 0
  tile: V2
  pose: Pose = 'staar'
  flip: 1 | -1 = 1
  phase = 0
  /** Retningen hodet peker når hun ligger. */
  head: V2 = [0, -1]
  /** Møbelet hun er på vei til eller bruker. */
  target: number | null = null
  private path: V2[] = []
  private wait = 1.5
  private using: string | null = null
  private last: number | null = null
  speed = 0.95
  /** Bli der du er, for eksempel mens noen snakker med deg. */
  hold = false

  constructor(readonly room: RoomShape) {
    this.tile = [...room.door] as V2
    ;[this.x, this.y] = center(this.tile)
  }

  /** Et møbel noen andre bruker akkurat nå. */
  avoid: number | null = null

  /** Gå til en rute på gulvet. */
  walkTo(tile: V2, placements: Placement[], defs: Defs): boolean {
    const path = findPath(this.room, blockedTiles(placements, defs), this.tile, tile)
    if (!path) return false
    if (this.pose === 'sitter' || this.pose === 'ligger') this.standUp()
    this.path = path
    this.target = null
    this.using = null
    this.pose = path.length ? 'gaar' : 'staar'
    return true
  }

  /** Sett figuren rett ned på et møbel, uten å gå dit først. */
  place(uid: number, placements: Placement[], defs: Defs, edge = false): boolean {
    const p = placements.find((q) => q.uid === uid)
    const def = p && defs[p.id]
    if (!p || !def) return false
    const blocked = blockedTiles(placements, defs)
    const open = reachable(this.room, blocked, this.room.door)
    const all = accessTiles(this.room, def, p, blocked)
    const tile = all.find((t) => open.has(tileKey(t))) ?? all[0]
    if (!tile) return false
    this.tile = tile
    this.standUp()
    this.target = uid
    this.edge = edge
    this.arrive(placements, defs)
    return true
  }

  /** Still figuren på nærmeste ledige rute ved siden av et punkt, uten å stå i veien for det. */
  standBeside(at: V2, not: V2, placements: Placement[], defs: Defs): void {
    const blocked = blockedTiles(placements, defs)
    const open = reachable(this.room, blocked, this.room.door)
    let best = Infinity
    for (let x = 0; x < this.room.cols; x++)
      for (let y = 0; y < this.room.rows; y++) {
        if (!open.has(`${x},${y}`) || (x === not[0] && y === not[1])) continue
        const [cx, cy] = center([x, y])
        const front = cx + cy - at[0] - at[1]
        const cost = Math.hypot(cx - at[0], cy - at[1]) + (front > 0.5 ? 1.2 : 0) + (Math.abs(cx - cy - at[0] + at[1]) < 0.4 ? 0.8 : 0)
        if (cost < best) {
          best = cost
          this.tile = [x, y]
        }
      }
    this.standUp()
    this.flip = at[0] - at[1] > this.x - this.y ? 1 : -1
  }

  /**
   * En rute der figuren synes godt: ikke oppå noen andre på skjermen, og ikke
   * bak et høyt møbel. `others` er punktene de andre er på eller på vei til.
   */
  clearSpot(others: V2[], placements: Placement[], defs: Defs): V2 | null {
    const open = reachable(this.room, blockedTiles(placements, defs), this.tile)
    let best: V2 | null = null
    let bestCost = Infinity
    for (const k of open) {
      const t = k.split(',').map(Number) as V2
      const [cx, cy] = center(t)
      // På skjermen er x−y bortover og x+y nærmere betrakteren.
      const [side, near] = [cx - cy, cx + cy]
      let cost = isDoorway(this.room, t[0], t[1]) ? 0.4 : 0
      others.forEach(([ox, oy], i) => {
        const apart = Math.abs(side - (ox - oy))
        if (apart < 0.9) cost += (0.9 - apart) * (Math.abs(near - ox - oy) < 1.8 ? 5 : 1)
        if (i === 0) cost += Math.abs(Math.hypot(cx - ox, cy - oy) - 1.3) * 0.7
      })
      for (const p of placements) {
        const def = defs[p.id]
        if (!def || def.height < 0.5) continue
        for (const [px, py] of tilesOf(def, p.x, p.y, p.rot)) {
          const [bx, by] = center([px, py])
          const ahead = bx + by - near
          if (ahead > 0.2 && ahead < 0.5 + def.height && Math.abs(bx - by - side) < 0.6) cost += 0.9
        }
      }
      if (cost < bestCost) {
        bestCost = cost
        best = t
      }
    }
    return best
  }

  /** Stedet figuren er på vei til, eller står på nå. */
  goal(placements: Placement[], defs: Defs): V2 {
    const p = placements.find((q) => q.uid === this.target)
    const seat = p && defs[p.id] ? (sitPoint(defs[p.id], p.x * TILE, p.y * TILE, p.rot) ?? liePoint(defs[p.id], p.x * TILE, p.y * TILE, p.rot)?.at) : null
    if (seat) return [seat[0], seat[1]]
    const end = this.path[this.path.length - 1]
    return end ? center(end) : [this.x, this.y]
  }

  /** Sett deg på kanten i stedet for å legge deg, neste gang du er framme ved en seng. */
  private edge = false

  /** Send henne til et bestemt møbel. Med `edge` setter hun seg på sengekanten. */
  goTo(uid: number, placements: Placement[], defs: Defs, edge = false): boolean {
    const ok = this.head_to(uid, placements, defs)
    this.edge = ok && edge
    return ok
  }

  private signature(p: Placement): string {
    return `${p.uid}|${p.x}|${p.y}|${p.rot}`
  }

  private standUp(): void {
    ;[this.x, this.y] = center(this.tile)
    this.z = 0
    this.pose = 'staar'
    this.using = null
    this.target = null
    this.path = []
  }

  private head_to(uid: number, placements: Placement[], defs: Defs): boolean {
    const p = placements.find((q) => q.uid === uid)
    const def = p && defs[p.id]
    if (!p || !def || def.layer === 'gulv') return false
    const blocked = blockedTiles(placements, defs)
    for (const tile of accessTiles(this.room, def, p, blocked)) {
      const path = findPath(this.room, blocked, this.tile, tile)
      if (!path) continue
      if (this.pose === 'sitter' || this.pose === 'ligger') this.standUp()
      this.path = path
      this.target = uid
      this.using = null
      this.pose = path.length ? 'gaar' : 'staar'
      this.wait = 0
      return true
    }
    return false
  }

  update(dt: number, placements: Placement[], defs: Defs): void {
    const blocked = blockedTiles(placements, defs)

    // Møbelet hun brukte er flyttet eller borte: opp og stå.
    if (this.using) {
      const p = placements.find((q) => q.uid === this.target)
      if (!p || this.signature(p) !== this.using) this.standUp()
    }
    // Noe er satt der hun står: gå til nærmeste ledige rute.
    if (blocked.has(tileKey(this.tile))) {
      const free = this.nearestFree(blocked)
      if (free) {
        this.tile = free
        this.standUp()
      }
    }
    // Veien er sperret underveis: stopp, og finn på noe nytt.
    if (this.path.some((t) => blocked.has(tileKey(t)))) {
      this.path = []
      this.target = null
      this.pose = 'staar'
      this.wait = 0.4
    }

    if (this.path.length > 0) {
      this.pose = 'gaar'
      let budget = this.speed * dt
      while (budget > 0 && this.path.length > 0) {
        const [tx, ty] = center(this.path[0])
        const dx = tx - this.x
        const dy = ty - this.y
        const dist = Math.hypot(dx, dy)
        // På skjermen går +x mot høyre og +y mot venstre.
        if (Math.abs(dx - dy) > 0.01) this.flip = dx - dy > 0 ? 1 : -1
        if (dist <= budget) {
          this.x = tx
          this.y = ty
          this.tile = this.path.shift()!
          budget -= dist
        } else {
          this.x += (dx / dist) * budget
          this.y += (dy / dist) * budget
          budget = 0
        }
      }
      this.phase += dt * 7
      if (this.path.length === 0) this.arrive(placements, defs)
      return
    }

    if (this.hold) return
    this.wait -= dt
    if (this.wait > 0) return
    if (this.pose === 'sitter' || this.pose === 'ligger') this.standUp()
    this.pickNext(placements, defs, blocked)
  }

  private arrive(placements: Placement[], defs: Defs): void {
    const p = placements.find((q) => q.uid === this.target)
    const def = p && defs[p.id]
    this.pose = 'staar'
    if (!p || !def) {
      this.target = null
      this.wait = 1
      return
    }
    const ox = p.x * TILE
    const oy = p.y * TILE
    const seat: V3 | null = sitPoint(def, ox, oy, p.rot)
    const bed = liePoint(def, ox, oy, p.rot)
    this.last = p.uid
    if (seat) {
      ;[this.x, this.y, this.z] = seat
      this.pose = 'sitter'
      this.wait = 6 + Math.random() * 4
      this.using = this.signature(p)
    } else if (bed && this.edge) {
      // Midt mellom senga og ruta hun kom fra, vendt ut i rommet
      const [cx, cy] = center(this.tile)
      this.x = bed.at[0] + Math.sign(Math.round((cx - bed.at[0]) * 2)) * TILE * 0.36
      this.y = cy + (bed.at[1] - cy) * 0.4
      this.z = bed.at[2]
      this.pose = 'sitter'
      this.edge = false
      this.wait = 8
      this.using = this.signature(p)
    } else if (bed) {
      ;[this.x, this.y, this.z] = bed.at
      this.head = bed.head
      this.pose = 'ligger'
      this.wait = 7 + Math.random() * 4
      this.using = this.signature(p)
    } else {
      // Ser på planta, retter på duken: snu deg mot møbelet.
      const mx = (p.x + 0.5) * TILE - this.x
      const my = (p.y + 0.5) * TILE - this.y
      this.flip = mx - my >= 0 ? 1 : -1
      this.wait = 2.5 + Math.random() * 2
      this.target = null
    }
  }

  private pickNext(placements: Placement[], defs: Defs, blocked: Map<string, number>): void {
    const usable = placements.filter((p) => defs[p.id] && defs[p.id].layer !== 'gulv' && p.uid !== this.last && p.uid !== this.avoid)
    // Stol og seng trekker mest, men hun rusler også bort til resten.
    const weighted = usable.flatMap((p) => (defs[p.id].sit || defs[p.id].lie ? [p, p, p] : [p]))
    for (let tries = 0; tries < 4 && weighted.length > 0; tries++) {
      const pick = weighted[Math.floor(Math.random() * weighted.length)]
      if (this.head_to(pick.uid, placements, defs)) return
    }
    // Ingenting å bruke: en liten tur på gulvet.
    const open = [...reachable(this.room, blocked, this.tile)].filter((k) => k !== tileKey(this.tile))
    this.last = null
    if (open.length === 0) {
      this.wait = 2
      return
    }
    const [tx, ty] = open[Math.floor(Math.random() * open.length)].split(',').map(Number)
    this.path = findPath(this.room, blocked, this.tile, [tx, ty]) ?? []
    this.target = null
    this.wait = 1.5 + Math.random() * 2
  }

  private nearestFree(blocked: Map<string, number>): V2 | null {
    let best: V2 | null = null
    let bestDist = Infinity
    for (let x = 0; x < this.room.cols; x++)
      for (let y = 0; y < this.room.rows; y++) {
        if (blocked.has(`${x},${y}`)) continue
        const d = Math.abs(x - this.tile[0]) + Math.abs(y - this.tile[1])
        if (d < bestDist) {
          bestDist = d
          best = [x, y]
        }
      }
    return best
  }
}
