import { C, onPlaneY, poly, quad, roundRect, tiles, WALL_H, type Scene } from './planKit'

/** Badet i hjørnet av et beboerrom: to ganger to ruter med fliser, toalett og vask. */
export const BATH = 1.4

const zc = (z: number) => (WALL_H - z) * 100

/**
 * Tegner badet med hjørnet lengst bak i (x, y). På nordrom står det inntil
 * bakveggen, så speil og håndkle henger der; på sørrom er veggen skåret ned.
 */
export function drawBath(sc: Scene, x: number, y: number, north: boolean, towel: string): void {
  poly(sc.ctx, quad(sc.v, x, y, BATH, BATH, 0.002), '#D3E3E8')
  sc.floor(x, y, BATH, BATH, tiles(35, 'rgba(43,91,108,0.16)'))
  // Skillevegg mot rommet, med åpning ved siden av
  const h = north ? 1.05 : 0.7
  sc.box(x, y, 0, 0.07, BATH, h, C.wallSide, { whole: true, bias: -0.35 })
  sc.box(x - 0.01, y, h, 0.09, BATH, 0.04, C.oak, { whole: true, bias: -0.34 })
  sc.box(x + 0.85, y + BATH - 0.07, 0, BATH - 0.85, 0.07, h, C.wallSide, { whole: true })
  sc.box(x + 0.85, y + BATH - 0.08, h, BATH - 0.85, 0.09, 0.04, C.oak, { whole: true, bias: 0.01 })
  // Vask på vegg eller fot, og toalett
  if (north) {
    sc.box(x + 0.2, y + 0.02, 0.62, 0.44, 0.32, 0.14, '#FFFFFF', { whole: true })
    sc.wallDecor.push(() =>
      onPlaneY(sc.ctx, sc.v, y, WALL_H, () => {
        const c = sc.ctx
        c.fillStyle = '#F4EEE2'
        roundRect(c, (x + 0.23) * 100, zc(1.78), 38, 64, 5)
        c.fill()
        c.fillStyle = '#BFDDE6'
        roundRect(c, (x + 0.23) * 100 + 4, zc(1.78) + 4, 30, 56, 3)
        c.fill()
        c.fillStyle = 'rgba(255,255,255,0.6)'
        c.fillRect((x + 0.23) * 100 + 8, zc(1.78) + 8, 5, 30)
        c.fillStyle = towel
        roundRect(c, (x + 0.72) * 100, zc(1.5), 17, 50, 4)
        c.fill()
      }),
    )
  } else {
    sc.box(x + 0.34, y + 0.12, 0, 0.12, 0.12, 0.62, '#E3E7E8', { whole: true })
    sc.box(x + 0.2, y + 0.06, 0.62, 0.44, 0.32, 0.14, '#FFFFFF', { whole: true })
  }
  sc.box(x + 0.96, y + 0.06, 0, 0.34, 0.18, 0.72, '#FBFBF7', { whole: true })
  sc.box(x + 0.94, y + 0.24, 0, 0.38, 0.44, 0.38, '#FFFFFF', { whole: true })
}
