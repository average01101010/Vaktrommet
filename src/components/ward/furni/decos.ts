import { roundRect } from '../scene/iso'
import type { Deco } from '../plan/planKit'
import type { DecoSpec } from '@/furni/types'

/**
 * Dekoren en oppskrift kan sette på en flate. Utvalget er fast og navngitt,
 * så oppskriftene forblir ren data. Hver dekor tegner i flatens egne mål
 * (hundredeler av en enhet), med origo øverst til venstre.
 */
type Maker = (p: DecoSpec, color: (c: string | number | undefined, fallback: string) => string) => Deco

const num = (v: string | number | undefined, fallback: number): number => (typeof v === 'number' ? v : fallback)

const MAKERS: Record<string, Maker> = {
  /** Skuffer med knotter eller grep. */
  drawers: (p, col) => (c, w, h) => {
    const rows = num(p.rows, 3)
    const cols = num(p.cols, 1)
    const pw = (w - 8) / cols
    const ph = (h - 8) / rows
    c.strokeStyle = col(p.line, 'rgba(70,45,20,0.34)')
    c.lineWidth = 2.5
    c.fillStyle = col(p.knob, 'rgba(50,32,14,0.6)')
    for (let r = 0; r < rows; r++)
      for (let i = 0; i < cols; i++) {
        const x = 4 + i * pw + 2
        const y = 4 + r * ph + 2
        c.strokeRect(x, y, pw - 4, ph - 4)
        if (p.grip === 'bar') c.fillRect(x + (pw - 4) / 2 - 9, y + (ph - 4) / 2 - 2, 18, 4)
        else {
          c.beginPath()
          c.arc(x + (pw - 4) / 2, y + (ph - 4) / 2, 3.4, 0, Math.PI * 2)
          c.fill()
        }
      }
  },
  /** Skapdører med knott. */
  doors: (p, col) => (c, w, h) => {
    const n = num(p.n, 2)
    const pw = (w - 8) / n
    c.strokeStyle = col(p.line, 'rgba(70,45,20,0.34)')
    c.lineWidth = 2.5
    c.fillStyle = col(p.knob, 'rgba(50,32,14,0.6)')
    for (let i = 0; i < n; i++) {
      c.strokeRect(6 + i * pw, 7, pw - 4, h - 14)
      c.beginPath()
      c.arc(i % 2 === 0 ? 6 + i * pw + pw - 11 : 6 + i * pw + 7, h * 0.45, 3.2, 0, Math.PI * 2)
      c.fill()
    }
  },
  /** To skyvedører med runde fingergrep, som på en teakskjenk. */
  sliding: (p, col) => (c, w, h) => {
    c.fillStyle = 'rgba(0,0,0,0.07)'
    c.fillRect(w / 2 - 3, 5, w / 2 - 2, h - 10)
    c.strokeStyle = col(p.line, 'rgba(60,35,15,0.35)')
    c.lineWidth = 2.5
    c.strokeRect(5, 5, w / 2 + 2, h - 10)
    c.strokeRect(w / 2 - 3, 5, w / 2 - 2, h - 10)
    c.fillStyle = col(p.knob, 'rgba(40,24,10,0.55)')
    for (const x of [w * 0.4, w * 0.6]) {
      c.beginPath()
      c.arc(x, h / 2, 5, 0, Math.PI * 2)
      c.fill()
    }
  },
  /** Speil med ramme. */
  panel: (p, col) => (c, w, h) => {
    c.strokeStyle = col(p.line, 'rgba(70,45,20,0.3)')
    c.lineWidth = 2.5
    const m = num(p.margin, 8)
    c.strokeRect(m, m, w - m * 2, h - m * 2)
  },
  /** Sprinkler: mørke mellomrom mellom pinner. */
  slats: (p, col) => (c, w, h) => {
    const n = num(p.n, 4)
    const gap = w / (n * 2 + 1)
    c.fillStyle = col(p.gap, 'rgba(40,26,12,0.42)')
    const top = num(p.top, 8)
    const bottom = num(p.bottom, 6)
    for (let i = 0; i < n; i++) c.fillRect(gap * (i * 2 + 1), top, gap, h - top - bottom)
  },
  /** Utskåret hjerte. */
  heart: (p, col) => (c, w, h) => {
    const s = Math.min(w, h) * num(p.size, 0.2)
    const cx = w / 2
    const cy = h * num(p.at, 0.3)
    c.fillStyle = col(p.color, 'rgba(60,35,15,0.5)')
    c.beginPath()
    c.moveTo(cx, cy + s * 0.9)
    c.bezierCurveTo(cx - s * 1.5, cy - s * 0.2, cx - s * 0.6, cy - s * 1.1, cx, cy - s * 0.25)
    c.bezierCurveTo(cx + s * 0.6, cy - s * 1.1, cx + s * 1.5, cy - s * 0.2, cx, cy + s * 0.9)
    c.fill()
  },
  /** Rutete stoff. */
  checks: (p, col) => (c, w, h) => {
    const s = num(p.size, 14)
    c.fillStyle = col(p.color, 'rgba(255,255,255,0.5)')
    for (let x = 0; x < w; x += s * 2) c.fillRect(x, 0, s, h)
    for (let y = 0; y < h; y += s * 2) c.fillRect(0, y, w, s)
  },
  /** Striper på langs eller tvers. */
  stripes: (p, col) => (c, w, h) => {
    const s = num(p.size, 12)
    c.fillStyle = col(p.color, 'rgba(255,255,255,0.4)')
    if (p.dir === 'x') for (let y = s; y < h; y += s * 2) c.fillRect(0, y, w, s)
    else for (let x = s; x < w; x += s * 2) c.fillRect(x, 0, s, h)
  },
  /** Blomstret stoff: små blomster i to farger. */
  floral: (p, col) => (c, w, h) => {
    const s = num(p.size, 22)
    const a = col(p.color, '#C2566A')
    const b = col(p.color2, '#F4E3B0')
    let i = 0
    for (let y = s / 2; y < h; y += s)
      for (let x = (Math.floor(y / s) % 2 ? s : s / 2); x < w; x += s, i++) {
        c.fillStyle = i % 3 === 0 ? b : a
        for (const [dx, dy] of [[0, -3.2], [3.2, 0], [0, 3.2], [-3.2, 0]]) {
          c.beginPath()
          c.arc(x + dx, y + dy, 2.6, 0, Math.PI * 2)
          c.fill()
        }
        c.fillStyle = b
        c.beginPath()
        c.arc(x, y, 1.6, 0, Math.PI * 2)
        c.fill()
      }
  },
  /** Brettekanten på en dyne, ved hodeenden (øverst på flaten). */
  fold: (p, col) => (c, w, h) => {
    c.fillStyle = col(p.color, 'rgba(255,255,255,0.55)')
    c.fillRect(0, 0, w, num(p.size, 20))
    c.strokeStyle = 'rgba(40,34,28,0.1)'
    c.lineWidth = 2.5
    c.beginPath()
    c.moveTo(w / 2, num(p.size, 20) + 8)
    c.lineTo(w / 2, h)
    c.stroke()
  },
  /** Heklet brikke. */
  doily: (p, col) => (c, w, h) => {
    const r = Math.min(w, h) * num(p.size, 0.36)
    c.fillStyle = col(p.color, '#FBF8F1')
    c.beginPath()
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2
      c.arc(w / 2 + Math.cos(a) * r, h / 2 + Math.sin(a) * r, r * 0.26, 0, Math.PI * 2)
    }
    c.fill()
    c.beginPath()
    c.arc(w / 2, h / 2, r, 0, Math.PI * 2)
    c.fill()
    c.strokeStyle = 'rgba(150,130,100,0.35)'
    c.lineWidth = 1.5
    c.beginPath()
    c.arc(w / 2, h / 2, r * 0.62, 0, Math.PI * 2)
    c.stroke()
  },
  /** Bord rundt kanten, som på et teppe. */
  border: (p, col) => (c, w, h) => {
    const m = num(p.margin, 12)
    c.strokeStyle = col(p.color, 'rgba(255,255,255,0.55)')
    c.lineWidth = num(p.width, 5)
    roundRect(c, m, m, w - m * 2, h - m * 2, num(p.round, 10))
    c.stroke()
  },
  /** Frynser i begge kortender. */
  fringe: (p, col) => (c, w, h) => {
    c.strokeStyle = col(p.color, '#F4EEE2')
    c.lineWidth = 2
    c.beginPath()
    for (let x = 4; x < w; x += 7) {
      c.moveTo(x, 0)
      c.lineTo(x, 7)
      c.moveTo(x, h - 7)
      c.lineTo(x, h)
    }
    c.stroke()
  },
  /** Kakler med fuger. */
  tilework: (p, col) => (c, w, h) => {
    const s = num(p.size, 14)
    c.strokeStyle = col(p.line, 'rgba(255,255,255,0.35)')
    c.lineWidth = 1.6
    for (let y = 2; y < h - 2; y += s) for (let x = 2; x < w - 2; x += s) c.strokeRect(x, y, Math.min(s, w - 2 - x), Math.min(s, h - 2 - y))
  },
  /** Ovnsdør med glør bak glasset. */
  fire: () => (c, w, h) => {
    c.fillStyle = '#2A2622'
    roundRect(c, 3, 3, w - 6, h - 6, 5)
    c.fill()
    const g = c.createLinearGradient(0, h, 0, 0)
    g.addColorStop(0, '#FFD27A')
    g.addColorStop(0.45, '#F08A3C')
    g.addColorStop(1, 'rgba(160,50,30,0.2)')
    c.fillStyle = g
    c.beginPath()
    c.moveTo(7, h - 7)
    c.quadraticCurveTo(w * 0.2, h * 0.45, w * 0.32, h * 0.62)
    c.quadraticCurveTo(w * 0.45, h * 0.1, w * 0.56, h * 0.55)
    c.quadraticCurveTo(w * 0.72, h * 0.3, w - 7, h - 7)
    c.fill()
  },
  /** Pianotangenter, sett rett ovenfra eller forfra. */
  keys: () => (c, w, h) => {
    c.fillStyle = '#FBF8F1'
    c.fillRect(2, 2, w - 4, h - 4)
    const n = Math.max(7, Math.round(w / 7))
    const k = (w - 4) / n
    c.fillStyle = 'rgba(40,34,28,0.35)'
    for (let i = 1; i < n; i++) c.fillRect(2 + i * k - 0.6, 2, 1.2, h - 4)
    c.fillStyle = '#23201D'
    for (let i = 1; i < n; i++) if (![0, 3].includes(i % 7)) c.fillRect(2 + i * k - k * 0.28, 2, k * 0.56, (h - 4) * 0.58)
  },
  /** Urskive med visere. */
  clock: (p, col) => (c, w, h) => {
    const r = Math.min(w, h) * 0.4
    c.fillStyle = col(p.color, '#FBF8F1')
    c.beginPath()
    c.arc(w / 2, h / 2, r, 0, Math.PI * 2)
    c.fill()
    c.strokeStyle = col(p.rim, '#C9A24A')
    c.lineWidth = 2.5
    c.stroke()
    c.strokeStyle = '#2A2622'
    c.lineWidth = 2
    c.beginPath()
    c.moveTo(w / 2, h / 2)
    c.lineTo(w / 2 - r * 0.42, h / 2 - r * 0.3)
    c.moveTo(w / 2, h / 2)
    c.lineTo(w / 2 + r * 0.12, h / 2 - r * 0.72)
    c.stroke()
  },
  /** Glassdør med pendel. */
  pendulum: (p, col) => (c, w, h) => {
    c.fillStyle = 'rgba(30,20,12,0.45)'
    roundRect(c, 6, 8, w - 12, h - 16, 4)
    c.fill()
    c.strokeStyle = col(p.color, '#D8B45A')
    c.lineWidth = 2
    c.beginPath()
    c.moveTo(w / 2, 12)
    c.lineTo(w / 2, h * 0.66)
    c.stroke()
    c.fillStyle = col(p.color, '#D8B45A')
    c.beginPath()
    c.arc(w / 2, h * 0.7, Math.min(6, w * 0.16), 0, Math.PI * 2)
    c.fill()
  },
  /** Årringer og bordskjøter i en treplate. */
  grain: (p, col) => (c, w, h) => {
    c.strokeStyle = col(p.color, 'rgba(80,50,20,0.16)')
    c.lineWidth = 2
    c.beginPath()
    const n = num(p.n, 3)
    for (let i = 1; i < n; i++) {
      c.moveTo((w * i) / n, 3)
      c.lineTo((w * i) / n, h - 3)
    }
    c.stroke()
  },
  /** Lapper i ulike farger og mønstre, sydd sammen. */
  patches: (p) => (c, w, h) => {
    const n = num(p.n, 4)
    const m = Math.max(1, Math.round((n * h) / w))
    const colors = ['#C2566A', '#F2C879', '#7FA99B', '#F6EEDF', '#6F8FB0', '#D98B5F', '#A87B9E']
    const cw = w / n
    const ch = h / m
    for (let i = 0; i < n; i++)
      for (let j = 0; j < m; j++) {
        const k = (i * 3 + j * 5 + ((i * j) % 3)) % colors.length
        c.fillStyle = colors[k]
        c.fillRect(i * cw, j * ch, cw, ch)
        c.fillStyle = 'rgba(255,255,255,0.55)'
        if (k % 3 === 0) for (const [x, y] of [[0.3, 0.3], [0.7, 0.3], [0.5, 0.6], [0.2, 0.75], [0.8, 0.75]]) c.fillRect((i + x) * cw - 1.5, (j + y) * ch - 1.5, 3, 3)
        else if (k % 3 === 1) c.fillRect((i + 0.42) * cw, j * ch, cw * 0.16, ch)
      }
    c.strokeStyle = 'rgba(255,253,248,0.8)'
    c.lineWidth = 1.6
    c.setLineDash([4, 3])
    c.beginPath()
    for (let i = 1; i < n; i++) (c.moveTo(i * cw, 0), c.lineTo(i * cw, h))
    for (let j = 1; j < m; j++) (c.moveTo(0, j * ch), c.lineTo(w, j * ch))
    c.stroke()
    c.setLineDash([])
  },
  /** Bokrygger i hyller. */
  books: (p, col) => (c, w, h) => {
    const rows = num(p.rows, 3)
    const colors = ['#B4432F', '#2F6A80', '#D2A531', '#3F8A63', '#7A3F5E', '#F1E3C4', '#4A5A78', '#C9785A']
    const rh = h / rows
    for (let r = 0; r < rows; r++) {
      c.fillStyle = col(p.color, 'rgba(40,24,12,0.55)')
      c.fillRect(3, r * rh + 3, w - 6, rh - 6)
      let x = 5
      let i = r * 5 + 1
      while (x < w - 9) {
        const bw = 5 + ((i * 7) % 5)
        const bh = (rh - 9) * (0.72 + ((i * 11) % 5) * 0.065)
        if (i % 7 !== 0) {
          c.fillStyle = colors[(i * 3) % colors.length]
          c.fillRect(x, (r + 1) * rh - 4 - bh, bw - 0.8, bh)
          c.fillStyle = 'rgba(255,255,255,0.4)'
          c.fillRect(x + 1, (r + 1) * rh - 4 - bh * 0.8, bw - 2.8, 1.6)
        }
        x += bw
        i++
      }
    }
  },
  /** Flettet kurv eller rotting. */
  weave: (p, col) => (c, w, h) => {
    const s = num(p.size, 9)
    c.strokeStyle = col(p.color, 'rgba(90,56,22,0.32)')
    c.lineWidth = 1.7
    c.beginPath()
    for (let y = 0, r = 0; y < h; y += s, r++)
      for (let x = r % 2 ? -s : 0; x < w; x += s * 2) {
        c.moveTo(x, y + s * 0.2)
        c.quadraticCurveTo(x + s, y + s * 0.95, x + s * 2, y + s * 0.2)
      }
    c.stroke()
  },
  /** Glassruter i en ramme. */
  panes: (p, col) => (c, w, h) => {
    const nx = num(p.n, 2)
    const ny = num(p.rows, 2)
    c.fillStyle = 'rgba(196,226,232,0.75)'
    c.fillRect(4, 4, w - 8, h - 8)
    c.fillStyle = 'rgba(255,255,255,0.45)'
    c.beginPath()
    c.moveTo(w * 0.15, h - 5)
    c.lineTo(w * 0.5, 5)
    c.lineTo(w * 0.68, 5)
    c.lineTo(w * 0.33, h - 5)
    c.fill()
    c.strokeStyle = col(p.color, '#F6F1E6')
    c.lineWidth = 3
    c.beginPath()
    for (let i = 1; i < nx; i++) (c.moveTo((w * i) / nx, 2), c.lineTo((w * i) / nx, h - 2))
    for (let j = 1; j < ny; j++) (c.moveTo(2, (h * j) / ny), c.lineTo(w - 2, (h * j) / ny))
    c.stroke()
  },
  /** Familiebilder i rammer. */
  photos: (p, col) => (c, w, h) => {
    const rows = num(p.rows, 3)
    const rh = h / rows
    const tints = ['#D9C6A5', '#C8B090', '#E0CDAE', '#BFA888']
    for (let r = 0; r < rows; r++) {
      const wide = r % 2 === 0
      const pw = w * (wide ? 0.66 : 0.46)
      const ph = rh * 0.68
      const x = (w - pw) / 2 + (r % 2 ? w * 0.08 : 0)
      const y = r * rh + rh * 0.16
      c.fillStyle = col(p.color, '#C9A24A')
      c.fillRect(x - 2.5, y - 2.5, pw + 5, ph + 5)
      c.fillStyle = tints[(r + num(p.seed, 0)) % tints.length]
      c.fillRect(x, y, pw, ph)
      c.fillStyle = 'rgba(70,48,28,0.7)'
      const n = wide ? 2 : 1
      for (let i = 0; i < n; i++) {
        const px = x + (pw * (i + 1)) / (n + 1)
        c.beginPath()
        c.arc(px, y + ph * 0.4, ph * 0.14, 0, Math.PI * 2)
        c.fill()
        c.fillRect(px - ph * 0.17, y + ph * 0.55, ph * 0.34, ph * 0.45)
      }
    }
  },
  /** Et stort snøfnugg midt på flaten. */
  snow: (p, col) => (c, w, h) => {
    const r = Math.min(w, h) * num(p.size, 0.36)
    c.strokeStyle = col(p.color, '#FFFDF8')
    c.lineWidth = Math.max(2, r * 0.09)
    c.lineCap = 'round'
    c.beginPath()
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2
      const [cx, cy] = [w / 2, h / 2]
      c.moveTo(cx, cy)
      c.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r)
      for (const s of [-0.5, 0.5]) {
        c.moveTo(cx + Math.cos(a) * r * 0.6, cy + Math.sin(a) * r * 0.6)
        c.lineTo(cx + Math.cos(a + s * 0.6) * r * 0.92, cy + Math.sin(a + s * 0.6) * r * 0.92)
      }
    }
    c.stroke()
  },
}

export const DECO_NAMES: ReadonlySet<string> = new Set(Object.keys(MAKERS))

/** Lager tegnefunksjonen for en dekor. Farger kan peke på møbelets palett med `$navn`. */
export function decoFor(spec: DecoSpec, palette: Record<string, string>): Deco {
  const make = MAKERS[spec.k]
  if (!make) return () => {}
  const color = (c: string | number | undefined, fallback: string): string => {
    if (typeof c !== 'string') return fallback
    return c.startsWith('$') ? (palette[c.slice(1)] ?? fallback) : c
  }
  return make(spec, color)
}
