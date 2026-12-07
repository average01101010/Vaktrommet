import { useEffect, useMemo, useRef, useState } from 'react'
import { liveMinute, minuteOfDay } from '@/engine/time'
import { cx } from '@/lib/format'
import { sound } from '@/services/sound'
import { Sheet } from '../ui/Sheet'
import { CATALOG, FAMILIES, FURNI } from './furni/catalog'
import { drawRoom, floorPoint, screenBox, type HeldFurni } from './furni/drawRoom'
import { footprintOf } from './furni/render'
import { RoomResident } from './furni/resident'
import { canPlace, checkRoom, firstFreeSpot, PROTO_ROOM, sanitize } from './furni/room'
import { renderContactSheet, thumbURL } from './furni/thumb'
import { TILE, type FurniFamily, type Placement, type Rot } from './furni/types'
import type { View } from './scene/iso'

const STORE_KEY = 'vaktrommet.proverom.v1'
const ROOM = PROTO_ROOM

/** Slik rommet står første gang: furumøbler, en plante og en fillerye. */
const STANDARD: Placement[] = [
  { uid: 1, id: 'felles.fillerye', x: 1, y: 2, rot: 0 },
  { uid: 2, id: 'furu.seng', x: 0, y: 0, rot: 0 },
  { uid: 3, id: 'furu.nattbord', x: 1, y: 0, rot: 0 },
  { uid: 4, id: 'furu.lampe', x: 3, y: 0, rot: 0 },
  { uid: 5, id: 'furu.stol', x: 3, y: 2, rot: 0 },
  { uid: 6, id: 'furu.kommode', x: 2, y: 5, rot: 0 },
  { uid: 7, id: 'felles.plante', x: 0, y: 5, rot: 0 },
]

function load(): Placement[] {
  try {
    const raw = localStorage.getItem(STORE_KEY)
    if (!raw) return STANDARD
    const data: unknown = JSON.parse(raw)
    if (!Array.isArray(data)) return STANDARD
    const list = data.filter(
      (p): p is Placement => typeof p === 'object' && p !== null && typeof (p as Placement).id === 'string' && Number.isInteger((p as Placement).x) && Number.isInteger((p as Placement).y) && Number.isInteger((p as Placement).uid),
    )
    return sanitize(ROOM, list, FURNI)
  } catch {
    return STANDARD
  }
}

function save(placements: Placement[]): void {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(placements))
  } catch {
    /* Lagring kan være slått av i nettleseren – rommet virker likevel. */
  }
}

interface ProtoRoomProps {
  minute: number
  lastTickAt: number
}

/**
 * Prøverommet: ett beboerrom på rutenett der møbler kan settes ut, flyttes,
 * snus og fjernes, mens en beboer bruker det som står der. Rommet er en
 * utprøving av møbleringen og er ikke koblet til spilltilstanden.
 */
export function ProtoRoom(props: ProtoRoomProps) {
  const wrapRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const sheetRef = useRef<HTMLCanvasElement>(null)
  const [placements, setPlacements] = useState<Placement[]>(load)
  const [held, setHeld] = useState<HeldFurni | null>(null)
  const [editing, setEditing] = useState(false)
  const [family, setFamily] = useState<FurniFamily>('furu')
  const [night, setNight] = useState(false)
  const [sheet, setSheet] = useState(false)
  const [note, setNote] = useState<string | null>(null)

  const live = useRef({ props, placements, held, editing, night })
  live.current = { props, placements, held, editing, night }
  const viewRef = useRef<View | null>(null)
  const residentRef = useRef<RoomResident | null>(null)
  const setHeldRef = useRef(setHeld)
  setHeldRef.current = setHeld

  useEffect(() => save(placements), [placements])
  const check = useMemo(() => checkRoom(ROOM, placements, FURNI), [placements])
  const items = useMemo(() => CATALOG.filter((d) => d.family === family), [family])

  /** Holder møbelet innenfor veggene og regner ut om det får stå der. */
  const settle = (h: Omit<HeldFurni, 'valid'>, list = placements): HeldFurni => {
    const def = FURNI[h.id]
    const [fw, fd] = footprintOf(def, h.rot)
    const x = Math.max(0, Math.min(ROOM.cols - fw, h.x))
    const y = Math.max(0, Math.min(ROOM.rows - fd, h.y))
    return { ...h, x, y, valid: canPlace(ROOM, def, x, y, h.rot, list, FURNI, h.uid) }
  }
  const settleRef = useRef(settle)
  settleRef.current = settle

  useEffect(() => {
    const wrap = wrapRef.current
    const canvas = canvasRef.current
    if (!wrap || !canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const lightCanvas = document.createElement('canvas')
    const lctx = lightCanvas.getContext('2d')!
    const resident = new RoomResident(ROOM)
    residentRef.current = resident
    if (import.meta.env.DEV) Object.assign(window, { __vaktrommetRoom: { resident } })

    let w = 1
    let h = 1
    let dpr = 1
    const resize = () => {
      const rect = wrap.getBoundingClientRect()
      dpr = Math.min(2.5, window.devicePixelRatio || 1)
      w = Math.max(1, Math.round(rect.width))
      h = Math.max(1, Math.round(rect.height))
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
    }
    resize()
    const ro = new ResizeObserver(resize)
    ro.observe(wrap)

    // ---- Trykk og dra ----
    let dragging = false
    const at = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect()
      return { x: e.clientX - rect.left, y: e.clientY - rect.top }
    }
    /** Flytter møbelet man holder til ruta under fingeren. */
    const moveHeld = (sx: number, sy: number) => {
      const s = live.current
      const v = viewRef.current
      if (!s.held || !v) return
      const def = FURNI[s.held.id]
      const [fw, fd] = footprintOf(def, s.held.rot)
      const [wx, wy] = floorPoint(v, sx, sy)
      const next = settleRef.current({ ...s.held, x: Math.round(wx / TILE - fw / 2), y: Math.round(wy / TILE - fd / 2) })
      if (next.x !== s.held.x || next.y !== s.held.y) {
        setHeldRef.current(next)
        if (next.valid) sound.play('tap')
      }
    }
    /** Møbelet under fingeren, forfra og bakover. Tepper tas bare om ingenting står oppå. */
    const pick = (sx: number, sy: number): Placement | null => {
      const v = viewRef.current
      if (!v) return null
      const sorted = [...live.current.placements].sort((a, b) => {
        const rugA = FURNI[a.id]?.layer === 'gulv' ? 1 : 0
        const rugB = FURNI[b.id]?.layer === 'gulv' ? 1 : 0
        return rugA - rugB || b.x + b.y - (a.x + a.y)
      })
      for (const p of sorted) {
        const def = FURNI[p.id]
        if (!def) continue
        const [fw, fd] = footprintOf(def, p.rot)
        const [x0, y0, x1, y1] = screenBox(v, p.x * TILE, p.y * TILE, fw * TILE, fd * TILE, Math.max(0.05, def.height))
        if (sx >= x0 && sx <= x1 && sy >= y0 && sy <= y1) return p
      }
      return null
    }
    const down = (e: PointerEvent) => {
      const p = at(e)
      const s = live.current
      if (s.held) {
        canvas.setPointerCapture(e.pointerId)
        dragging = true
        moveHeld(p.x, p.y)
        return
      }
      const hit = pick(p.x, p.y)
      if (!hit) return
      if (s.editing) {
        // Løft møbelet: det kan dras med en gang
        setHeldRef.current(settleRef.current({ id: hit.id, x: hit.x, y: hit.y, rot: hit.rot, uid: hit.uid }))
        canvas.setPointerCapture(e.pointerId)
        dragging = true
        sound.play('tap')
      } else if (resident.goTo(hit.uid, s.placements, FURNI)) {
        sound.play('tap')
      }
    }
    const move = (e: PointerEvent) => {
      if (!dragging) return
      const p = at(e)
      moveHeld(p.x, p.y)
    }
    const up = () => {
      dragging = false
    }
    canvas.addEventListener('pointerdown', down)
    canvas.addEventListener('pointermove', move)
    canvas.addEventListener('pointerup', up)
    canvas.addEventListener('pointercancel', up)

    let raf = 0
    let last = performance.now()
    let time = 0
    let visible = true
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame)
      const dt = Math.min(0.1, (now - last) / 1000)
      last = now
      if (!visible) return
      time += dt
      const s = live.current
      // Møbelet man holder teller ikke som hinder før det er satt ned.
      const solid = s.held?.uid ? s.placements.filter((p) => p.uid !== s.held!.uid) : s.placements
      resident.update(dt, solid, FURNI)
      viewRef.current = drawRoom(
        ctx,
        w,
        h,
        dpr,
        {
          room: ROOM,
          defs: FURNI,
          placements: s.placements,
          held: s.held,
          editing: s.editing,
          resident,
          minuteOfDay: s.night ? 23 * 60 : minuteOfDay(liveMinute(s.props, Date.now())),
          time,
        },
        lightCanvas,
        lctx,
      )
    }
    raf = requestAnimationFrame(frame)
    const onVisibility = () => {
      visible = document.visibilityState === 'visible'
      last = performance.now()
    }
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      document.removeEventListener('visibilitychange', onVisibility)
      canvas.removeEventListener('pointerdown', down)
      canvas.removeEventListener('pointermove', move)
      canvas.removeEventListener('pointerup', up)
      canvas.removeEventListener('pointercancel', up)
    }
  }, [])

  useEffect(() => {
    if (sheet && sheetRef.current) {
      const size = renderContactSheet(sheetRef.current, CATALOG)
      sheetRef.current.style.width = `${size.width}px`
      sheetRef.current.style.height = `${size.height}px`
    }
  }, [sheet])

  // ---- Handlinger ----
  const takeNew = (id: string) => {
    const spot = firstFreeSpot(ROOM, FURNI[id], placements, FURNI)
    if (!spot) {
      setNote(`Det er ikke plass til ${FURNI[id].name.toLowerCase()} nå. Flytt eller fjern noe først.`)
      return
    }
    setNote(null)
    setHeld(settle({ id, ...spot }))
    sound.play('card')
  }
  const turn = () => {
    if (!held) return
    // Snu til neste retning som får plass i rommet; ellers bare ett hakk.
    for (let i = 1; i <= 4; i++) {
      const next = settle({ ...held, rot: ((held.rot + i) % 4) as Rot })
      if (next.valid || i === 4) {
        setHeld(i === 4 ? settle({ ...held, rot: ((held.rot + 1) % 4) as Rot }) : next)
        break
      }
    }
    sound.play('tap')
  }
  const drop = () => {
    if (!held || !held.valid) return
    setPlacements((list) => {
      if (held.uid) return list.map((p) => (p.uid === held.uid ? { ...p, x: held.x, y: held.y, rot: held.rot } : p))
      const uid = list.reduce((max, p) => Math.max(max, p.uid), 0) + 1
      return [...list, { uid, id: held.id, x: held.x, y: held.y, rot: held.rot }]
    })
    setHeld(null)
    sound.play('stamp')
  }
  const remove = () => {
    if (!held) return
    if (held.uid) setPlacements((list) => list.filter((p) => p.uid !== held.uid))
    setHeld(null)
    sound.play('paper')
  }
  const stopEditing = () => {
    setHeld(null)
    setEditing(false)
    setNote(null)
  }

  const heldDef = held ? FURNI[held.id] : null
  const chip = 'rounded-full px-3 py-1.5 text-[12.5px] font-extrabold transition-colors'
  return (
    <div>
      <div ref={wrapRef} className="relative aspect-[10/11] w-full sm:aspect-[10/7]">
        <canvas
          ref={canvasRef}
          className={cx('block h-full w-full touch-none outline-none', held ? 'cursor-grabbing' : 'cursor-pointer')}
          role="img"
          aria-label="Prøverommet. Trykk på et møbel for å flytte det, eller velg et nytt fra lista under."
        />
      </div>

      <div className="relative space-y-2.5 border-t border-blekk/10 bg-papir px-3 pt-2.5 pb-3">
        {/* ---- Status og brytere ---- */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span
            role="status"
            className={cx('mr-auto rounded-full px-2.5 py-1 text-[12px] font-extrabold', check.ok ? 'bg-skog-soft text-skog' : 'bg-fare-soft text-fare')}
          >
            {check.ok ? 'Rommet virker' : check.problems[0]}
          </span>
          <button className={cx(chip, night ? 'bg-petrol text-white' : 'bg-blekk/[0.07] text-blekk-2')} aria-pressed={night} onClick={() => setNight(!night)}>
            Natt
          </button>
          <button className={cx(chip, 'bg-blekk/[0.07] text-blekk-2')} onClick={() => setSheet(true)}>
            Kontaktark
          </button>
          <button className={cx(chip, editing ? 'bg-skog text-white' : 'bg-rav text-white')} aria-pressed={editing} onClick={() => (editing ? stopEditing() : setEditing(true))}>
            {editing ? 'Ferdig' : 'Møbler'}
          </button>
        </div>

        {!editing && <p className="text-[12.5px] leading-snug text-blekk-2">Trykk på et møbel, så går Astrid dit. Velg «Møbler» for å innrede rommet.</p>}

        {/* ---- Møbelet man holder ---- */}
        {editing && held && heldDef && (
          <div className="animate-inn rounded-2xl bg-blekk/[0.05] p-2.5">
            <div className="flex items-center gap-2.5">
              <img src={thumbURL(heldDef)} alt="" className="h-12 w-12 shrink-0 rounded-xl bg-white/70" />
              <div className="min-w-0 flex-1">
                <div className="truncate text-[13.5px] font-extrabold">{heldDef.name}</div>
                <div className={cx('text-[12px] font-bold', held.valid ? 'text-blekk-3' : 'text-fare')}>
                  {held.valid ? 'Dra det dit du vil ha det.' : 'Får ikke plass her.'}
                </div>
              </div>
            </div>
            <div className="mt-2 grid grid-cols-3 gap-2">
              <button className="knapp knapp-flat !py-2 !text-[13px]" onClick={turn}>
                Snu
              </button>
              <button className="knapp knapp-flat !py-2 !text-[13px]" onClick={remove}>
                {held.uid ? 'Fjern' : 'Avbryt'}
              </button>
              <button className={cx('knapp !py-2 !text-[13px]', held.valid ? 'knapp-primar' : 'knapp-flat')} disabled={!held.valid} onClick={drop}>
                Sett ned
              </button>
            </div>
          </div>
        )}

        {/* ---- Katalogen ---- */}
        {editing && !held && (
          <div>
            <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1.5" role="tablist" aria-label="Stilfamilie">
              {FAMILIES.map((f) => (
                <button
                  key={f.id}
                  role="tab"
                  aria-selected={family === f.id}
                  onClick={() => setFamily(f.id)}
                  className={cx(chip, 'shrink-0 !py-1', family === f.id ? 'bg-blekk text-white' : 'bg-blekk/[0.07] text-blekk-2')}
                >
                  {f.name}
                </button>
              ))}
            </div>
            <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
              {items.map((def) => (
                <button
                  key={def.id}
                  onClick={() => takeNew(def.id)}
                  className="w-[86px] shrink-0 rounded-2xl bg-blekk/[0.05] p-1.5 text-center transition-transform active:scale-95"
                >
                  <img src={thumbURL(def)} alt="" className="mx-auto h-[66px] w-[66px]" />
                  <span className="mt-0.5 block text-[11px] leading-tight font-bold">{def.name}</span>
                </button>
              ))}
            </div>
            {note && <p className="mt-1.5 text-[12px] font-bold text-fare">{note}</p>}
            <div className="mt-2 flex gap-2">
              <button className="knapp knapp-flat flex-1 !py-1.5 !text-[12.5px]" onClick={() => setPlacements(STANDARD)}>
                Standardoppsett
              </button>
              <button className="knapp knapp-flat flex-1 !py-1.5 !text-[12.5px]" onClick={() => setPlacements([])}>
                Tøm rommet
              </button>
            </div>
          </div>
        )}
      </div>

      <Sheet open={sheet} onClose={() => setSheet(false)} title="Kontaktark">
        <p className="text-[12.5px] leading-snug text-blekk-2">
          Alle møblene, tegnet av spillet selv: fire retninger, med figur, og om natta. {CATALOG.length} møbler.
        </p>
        <div className="mt-3 max-h-[62vh] overflow-auto rounded-xl border border-blekk/10">
          <canvas ref={sheetRef} className="block max-w-none" />
        </div>
      </Sheet>
    </div>
  )
}
