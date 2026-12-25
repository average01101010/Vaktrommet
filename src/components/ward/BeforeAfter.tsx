import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { FURNI } from '@/furni/catalog'
import { standardDesign } from '@/furni/designs'
import { roomShapeFor } from '@/furni/grid'
import type { CatState, RoomDesign } from '@/types'
import { Icon } from '../ui/Icon'
import { drawRoom } from './furni/drawRoom'
import { RoomResident } from './furni/resident'
import type { FigureStyle } from './scene/character'

interface Shot {
  bed: number
  design: RoomDesign
  resident: FigureStyle | null
  cat: Pick<CatState, 'coat' | 'collar'> | null
}

/** Ett stillbilde av rommet: slik det var da spilleren fikk det, eller slik det er nå. */
function shoot(shot: Shot, before: boolean, w: number, h: number, dpr: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(w * dpr)
  canvas.height = Math.round(h * dpr)
  const light = document.createElement('canvas')
  const room = roomShapeFor(shot.bed)
  const design = before ? standardDesign(shot.bed) : shot.design
  const figure = new RoomResident(room)
  const chair = design.placements.find((p) => FURNI[p.id]?.sit)
  if (chair) figure.place(chair.uid, design.placements, FURNI)
  let cat: RoomResident | null = null
  if (shot.cat && !before) {
    cat = new RoomResident(room)
    const spot = cat.clearSpot([figure.goal(design.placements, FURNI)], design.placements, FURNI)
    if (spot && cat.walkTo(spot, design.placements, FURNI)) for (let i = 0; i < 80 && cat.pose === 'gaar'; i++) cat.update(0.1, design.placements, FURNI)
  }
  drawRoom(
    canvas.getContext('2d')!,
    w,
    h,
    dpr,
    {
      room,
      bed: shot.bed,
      wall: design.wall,
      floor: design.floor,
      defs: FURNI,
      placements: design.placements,
      held: null,
      editing: false,
      resident: shot.resident ? figure : null,
      style: shot.resident ?? { top: '#fff', trousers: '#fff', skin: '#fff', hair: '#fff', hairStyle: 0, accessory: 0, staff: false },
      cat: cat && shot.cat ? { figure: cat, cat: shot.cat } : null,
      beacon: false,
      signal: null,
      boxes: 0,
      joy: null,
      minuteOfDay: 12 * 60,
      time: 1,
    },
    light,
    light.getContext('2d')!,
  )
  return canvas
}

/** Begge bildene på ett ark, til å lagre eller sende videre. */
async function saveSheet(shot: Shot): Promise<void> {
  await document.fonts.load("700 46px 'Caveat Variable'").catch(() => undefined)
  const W = 1080
  const sheet = document.createElement('canvas')
  sheet.width = W
  sheet.height = 1500
  const ctx = sheet.getContext('2d')!
  ctx.fillStyle = '#FBF7EE'
  ctx.fillRect(0, 0, sheet.width, sheet.height)
  ;[true, false].forEach((before, i) => {
    const y = 30 + i * 735
    ctx.fillStyle = '#FFFDF8'
    ctx.fillRect(40, y, W - 80, 705)
    ctx.drawImage(shoot(shot, before, W - 120, 640, 1), 60, y + 10)
    ctx.fillStyle = '#1C2526'
    ctx.font = "700 46px 'Caveat Variable', cursive"
    ctx.fillText(before ? 'Før' : 'Etter', 76, y + 678)
  })
  const blob = await new Promise<Blob | null>((done) => sheet.toBlob(done, 'image/png'))
  if (!blob) return
  const file = new File([blob], 'for-og-etter.png', { type: 'image/png' })
  if (navigator.canShare?.({ files: [file] })) {
    await navigator.share({ files: [file] }).catch(() => undefined)
    return
  }
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = file.name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 5000)
}

const ease = (t: number) => 1 - Math.pow(1 - t, 3)

/** Rommet før og etter, med et skille man drar over bildet. */
export function BeforeAfter({ shot, title, onClose }: { shot: Shot; title: string; onClose: () => void }) {
  const boxRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  /** Hvor skillet står, 0–1. Alt til venstre er slik det var. */
  const [split, setSplit] = useState(1)
  const splitRef = useRef(split)
  splitRef.current = split
  const touched = useRef(false)
  const paint = useRef<() => void>(() => {})
  const shotRef = useRef(shot)

  useEffect(() => {
    const box = boxRef.current
    const canvas = canvasRef.current
    if (!box || !canvas) return
    let pair: [HTMLCanvasElement, HTMLCanvasElement] | null = null
    paint.current = () => {
      if (!pair) return
      const ctx = canvas.getContext('2d')!
      const x = Math.round(canvas.width * splitRef.current)
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      if (x > 0) ctx.drawImage(pair[0], 0, 0, x, canvas.height, 0, 0, x, canvas.height)
      if (x < canvas.width) ctx.drawImage(pair[1], x, 0, canvas.width - x, canvas.height, x, 0, canvas.width - x, canvas.height)
    }
    const resize = () => {
      const { width: w, height: h } = box.getBoundingClientRect()
      const dpr = Math.min(2.5, window.devicePixelRatio || 1)
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      pair = [shoot(shotRef.current, true, w, h, dpr), shoot(shotRef.current, false, w, h, dpr)]
      paint.current()
    }
    resize()
    const ro = new ResizeObserver(resize)
    ro.observe(box)
    // Først ser man rommet slik det var, så glir skillet og viser hva som er gjort.
    const start = performance.now() + 900
    let raf = 0
    const sweep = (now: number) => {
      if (touched.current) return
      const t = Math.max(0, Math.min(1, (now - start) / 1500))
      setSplit(1 - ease(t) * 0.86)
      if (t < 1) raf = requestAnimationFrame(sweep)
    }
    raf = requestAnimationFrame(sweep)
    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
    }
  }, [])

  useEffect(() => paint.current(), [split])

  const slide = (clientX: number) => {
    const rect = boxRef.current!.getBoundingClientRect()
    touched.current = true
    setSplit(Math.max(0, Math.min(1, (clientX - rect.left) / rect.width)))
  }

  return createPortal(
    <div className="fixed inset-0 z-[60] flex animate-inn flex-col items-center justify-center bg-[#E9E1D2] p-4" role="dialog" aria-modal="true" aria-label="Rommet før og etter">
      <div className="w-full max-w-[640px] rotate-[-0.6deg] rounded-md bg-papir p-3 pb-4 shadow-loft">
        <div
          ref={boxRef}
          className="relative aspect-[10/11] w-full touch-none overflow-hidden bg-[#FBF7EE] select-none sm:aspect-[10/8]"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId)
            slide(e.clientX)
          }}
          onPointerMove={(e) => e.buttons > 0 && slide(e.clientX)}
        >
          <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
          <span className={`absolute top-3 left-3 rounded-full bg-blekk/75 px-3 py-1 text-[12px] font-extrabold text-white transition-opacity ${split > 0.2 ? '' : 'opacity-0'}`}>Før</span>
          <span className={`absolute top-3 right-3 rounded-full bg-skog px-3 py-1 text-[12px] font-extrabold text-white transition-opacity ${split < 0.8 ? '' : 'opacity-0'}`}>Nå</span>
          <div className="pointer-events-none absolute inset-y-0 w-[3px] -translate-x-1/2 bg-white shadow-[0_0_8px_rgb(28_37_38/0.35)]" style={{ left: `${split * 100}%` }}>
            <span className="absolute top-1/2 left-1/2 grid h-10 w-10 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white text-skog shadow-kort">
              <Icon name="bytt" size={18} />
            </span>
          </div>
        </div>
        <div className="mt-2 flex items-end justify-between gap-3 px-1">
          <p className="hand text-[28px] leading-none font-bold">{title}</p>
          <input
            type="range"
            min={0}
            max={100}
            value={Math.round(split * 100)}
            onChange={(e) => {
              touched.current = true
              setSplit(Number(e.target.value) / 100)
            }}
            aria-label="Flytt skillet mellom før og nå"
            className="sr-only"
          />
        </div>
      </div>
      <div className="mt-5 flex gap-2.5">
        {__CAN_DOWNLOAD__ && (
          <button className="knapp knapp-lys !px-4" onClick={() => void saveSheet(shotRef.current)}>
            <Icon name="nedlast" size={16} /> Lagre bildet
          </button>
        )}
        <button className="knapp knapp-primar !px-6" onClick={onClose} autoFocus>
          Tilbake til rommet
        </button>
      </div>
    </div>,
    document.body,
  )
}
