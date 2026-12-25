import type { Color, Part, V2 } from '../types'

/**
 * Små hjelpere for å skrive oppskrifter. De lager bare data: resultatet er
 * vanlige deler, akkurat som om de var skrevet for hånd.
 */

/** Avrundet til nærmeste millimeter, uten minus null. */
export const mm = (n: number): number => Math.round(n * 1000) / 1000 + 0

/** Et bånd som følger et omriss utenpå: ned på begge sider og over toppen, `t` tykt. */
export function strap(outer: V2[], inner: V2[]): V2[] {
  return [...outer, ...[...inner].reverse()]
}

/** Fire rette bein under en plate. `bias` holder dem bak plata i tegnerekkefølgen. */
export function squareLegs(x0: number, y0: number, x1: number, y1: number, h: number, color: Color, size = 0.06, tone = -0.08): Part[] {
  return ([[x0, y0], [x1 - size, y0], [x0, y1 - size], [x1 - size, y1 - size]] as V2[]).map(([x, y]) => ({
    t: 'box',
    at: [x, y, 0],
    size: [size, size, h],
    color,
    tone,
    bias: -0.35,
  }))
}

/** Fire skrå, avsmalnende bein som spriker utover mot gulvet – kjennetegnet på teakmøbler. */
export function splayedLegs(x0: number, y0: number, x1: number, y1: number, h: number, color: Color, splay = 0.05): Part[] {
  const corners: [number, number, number, number][] = [
    [x0, y0, 1, 1],
    [x1, y0, -1, 1],
    [x0, y1, 1, -1],
    [x1, y1, -1, -1],
  ]
  return corners.map(([x, y, sx, sy]) => ({
    t: 'cyl',
    at: [x - sx * splay, y - sy * splay, 0],
    r: 0.02,
    r2: 0.034,
    h,
    lean: [sx * splay, sy * splay],
    color,
    tone: -0.12,
    bias: -0.35,
  }))
}

/** Fire dreide føtter. */
export function turnedFeet(x0: number, y0: number, x1: number, y1: number, h: number, color: Color, r = 0.04): Part[] {
  return ([[x0, y0], [x1, y0], [x0, y1], [x1, y1]] as V2[]).map(([x, y]) => ({ t: 'cyl', at: [x, y, 0], r: r * 0.7, r2: r, h, color, tone: -0.15, bias: -0.35 }))
}

/** En bue fra (x0, z0) opp til toppen og ned til (x1, z0), som punkter i et omriss. */
export function arch(x0: number, x1: number, z0: number, zPeak: number, steps = 6): V2[] {
  const pts: V2[] = []
  for (let i = 0; i <= steps; i++) {
    const t = i / steps
    pts.push([x0 + (x1 - x0) * t, z0 + (zPeak - z0) * Math.sin(t * Math.PI)])
  }
  return pts.map(([x, z]) => [Math.round(x * 1000) / 1000, Math.round(z * 1000) / 1000])
}

/** Meie på en gyngestol eller gyngehest: en grunn bue sett fra siden, fra 0 til `len`. */
export function rockerProfile(len: number, rise = 0.11, thick = 0.045, steps = 8): V2[] {
  const z = (u: number) => rise * ((u - len / 2) / (len / 2)) ** 2
  const round = mm
  const up = Array.from({ length: steps + 1 }, (_, i): V2 => [round((i / steps) * len), round(z((i / steps) * len))])
  return [...up, ...[...up].reverse().map(([u, v]): V2 => [u, round(v + thick)])]
}

/** Et avrundet omriss på gulvet, som en oval eller en båt når `pow` er høyere. */
export function oval(cx: number, cy: number, rx: number, ry: number, steps = 14, pow = 1): V2[] {
  return Array.from({ length: steps }, (_, i): V2 => {
    const a = (i / steps) * Math.PI * 2
    const [c, s] = [Math.cos(a), Math.sin(a)]
    return [mm(cx + rx * Math.sign(c) * Math.abs(c) ** pow), mm(cy + ry * Math.sign(s) * Math.abs(s) ** (1 / pow))]
  })
}
