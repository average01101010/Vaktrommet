import { darken, faces, lighten, type Deco, type Scene } from '../plan/planKit'
import { decoFor } from './decos'
import { cylinder, extrude, foliage, frustum, prism } from './shapes'
import { placer } from '@/furni/geometry'
import { TILE, type BoxPart, type Color, type DecoSpec, type FurniDef, type Rot, type V2 } from '@/furni/types'

/**
 * Setter et møbel inn i scenen. Oppskriften er skrevet uten rotasjon; her
 * snus den i kvarte omdreininger og legges ut i verdenskoordinater, del for
 * del, så møblene sorteres sammen med figurene og alt annet i rommet.
 */

export function resolveColor(color: Color, palette: Record<string, string>, tone = 0): string {
  const base = color.startsWith('$') ? (palette[color.slice(1)] ?? '#ff00ff') : color
  return tone > 0 ? lighten(base, tone) : tone < 0 ? darken(base, -tone) : base
}

/** Snur dekoren på en toppflate, så for eksempel dynebretten følger hodeenden. */
function turned(deco: Deco, rot: Rot): Deco {
  if (rot === 0) return deco
  return (c, w, h) => {
    if (rot === 1) {
      c.translate(w, 0)
      c.rotate(Math.PI / 2)
      deco(c, h, w)
    } else if (rot === 2) {
      c.translate(w, h)
      c.rotate(Math.PI)
      deco(c, w, h)
    } else {
      c.translate(0, h)
      c.rotate(-Math.PI / 2)
      deco(c, h, w)
    }
  }
}

const SIDES: [keyof BoxPart & ('front' | 'back' | 'left' | 'right'), V2][] = [
  ['front', [0, 1]],
  ['back', [0, -1]],
  ['right', [1, 0]],
  ['left', [-1, 0]],
]

/**
 * Det som ligger høyere tegnes senere. Slik havner puta oppå setet og dyna
 * oppå madrassen uansett hvilken vei møbelet er snudd.
 */
const NORMAL: Record<'front' | 'back' | 'left' | 'right', [number, number]> = { front: [0, 1], back: [0, -1], left: [-1, 0], right: [1, 0] }

export const LIFT = 0.4

export interface EmitOptions {
  /** Gjennomsiktighet for hele møbelet (innsyn, og møbelet man holder). */
  alpha?: number
}

export function emitFurni(sc: Scene, def: FurniDef, ox: number, oy: number, rot: Rot, opts: EmitOptions = {}): void {
  const { ctx, v } = sc
  const { pt, dir } = placer(def, ox, oy, rot)
  const pal = def.palette
  const first = sc.items.length
  const deco = (spec: DecoSpec) => decoFor(spec, pal)

  for (const part of def.parts) {
    if (part.on) {
      const [nx, ny] = dir(...NORMAL[part.on])
      if (nx !== 1 && ny !== 1) continue
    }
    const color = resolveColor(part.color, pal, part.tone)
    const c = faces(color)
    switch (part.t) {
      case 'box': {
        const [x, y, z] = part.at
        const [w, d, h] = part.size
        const a = pt(x, y)
        const b = pt(x + w, y + d)
        const wx = Math.min(a[0], b[0])
        const wy = Math.min(a[1], b[1])
        const ww = Math.abs(a[0] - b[0])
        const wd = Math.abs(a[1] - b[1])
        let front: Deco | undefined
        let side: Deco | undefined
        for (const [name, n] of SIDES) {
          const spec = part[name]
          if (!spec) continue
          const [nx, ny] = dir(n[0], n[1])
          if (ny === 1) front = deco(spec)
          else if (nx === 1) side = deco(spec)
        }
        sc.box(wx, wy, z, ww, wd, h, color, { bias: (part.bias ?? 0) + z * LIFT, front, side, top: part.top ? turned(deco(part.top), rot) : undefined })
        break
      }
      case 'cyl': {
        const [cx, cy] = pt(part.at[0], part.at[1])
        const lean = part.lean ? dir(part.lean[0], part.lean[1]) : undefined
        const z = part.at[2]
        const bias = (part.bias ?? 0) + z * LIFT
        sc.add(cx + cy + bias, () => sc.near(cx, cy, z) && cylinder(ctx, v, cx, cy, z, part.r, part.h, c, part.r2 ?? part.r, lean))
        break
      }
      case 'frustum': {
        const rect = (x: number, y: number, w: number, d: number): [number, number, number, number] => {
          const a = pt(x, y)
          const b = pt(x + w, y + d)
          return [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1])]
        }
        const [bx, by, bw, bd] = rect(part.at[0], part.at[1], part.size[0], part.size[1])
        const [tx, ty, tw, td] = rect(part.top.at[0], part.top.at[1], part.top.size[0], part.top.size[1])
        const z = part.at[2]
        const bias = (part.bias ?? 0) + z * LIFT
        sc.add(bx + bw / 2 + by + bd / 2 + bias, () => sc.near(bx, by, z) && frustum(ctx, v, bx, by, z, bw, bd, tx, ty, tw, td, part.h, c))
        break
      }
      case 'prism': {
        const pts = part.pts.map(([x, y]) => pt(x, y))
        const mx = pts.reduce((s, p) => s + p[0], 0) / pts.length
        const my = pts.reduce((s, p) => s + p[1], 0) / pts.length
        sc.add(mx + my + (part.bias ?? 0) + part.z * LIFT, () => sc.near(mx, my, part.z) && prism(ctx, v, pts, part.z, part.h, c))
        break
      }
      case 'extrude': {
        // Omrissets u-akse er den andre gulvaksen i oppskriften; etter rotasjon kan aksene bytte plass.
        const alongY = part.axis === 'y'
        const world = (u: number, a: number): V2 => (alongY ? pt(u, a) : pt(a, u))
        const start = world(0, part.at)
        const end = world(0, part.at + part.len)
        const axis: 'x' | 'y' = Math.abs(end[0] - start[0]) > Math.abs(end[1] - start[1]) ? 'x' : 'y'
        const a0 = axis === 'x' ? start[0] : start[1]
        const a1 = axis === 'x' ? end[0] : end[1]
        const profile = part.profile.map(([u, z]): V2 => {
          const p = world(u, part.at)
          return [axis === 'x' ? p[1] : p[0], z]
        })
        const us = profile.map((p) => p[0])
        const um = (Math.min(...us) + Math.max(...us)) / 2
        const am = (a0 + a1) / 2
        const [mx, my] = axis === 'x' ? [am, um] : [um, am]
        const zMin = Math.min(...profile.map((q) => q[1]))
        sc.add(mx + my + (part.bias ?? 0) + zMin * LIFT, () => sc.near(mx, my, 0.5) && extrude(ctx, v, axis, profile, a0, a1, c))
        break
      }
      case 'leaf': {
        const [x, y] = pt(part.at[0], part.at[1])
        const z = part.at[2]
        sc.add(x + y + (part.bias ?? 0) + z * LIFT, () => sc.near(x, y, z) && foliage(ctx, v, x, y, z, part.r, color, sc.time))
        break
      }
    }
  }

  // Midtpunktet på møbelet, så kartet kan hoppe over det som står langt unna en figur.
  const [mx, my] = pt((def.size[0] * TILE) / 2, (def.size[1] * TILE) / 2)
  for (let i = first; i < sc.items.length; i++) {
    sc.items[i].cx ??= mx
    sc.items[i].cy ??= my
  }

  if (def.light) {
    const [lx, ly] = pt(def.light.at[0], def.light.at[1])
    sc.lamps.push({ x: lx, y: ly, z: def.light.at[2], r: def.light.r, power: def.light.power, warm: true })
  }

  const alpha = opts.alpha ?? 1
  if (alpha < 1) {
    for (let i = first; i < sc.items.length; i++) {
      const item = sc.items[i]
      const draw = item.draw
      item.draw = () => {
        ctx.save()
        ctx.globalAlpha = alpha
        draw()
        ctx.restore()
      }
    }
  }
}
