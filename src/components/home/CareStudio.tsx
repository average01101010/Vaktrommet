import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { CARE, TALKS } from '@/data/care'
import { EXTRA_BY_ID } from '@/data/wardrobe'
import { hairExtras, type CareOutcome } from '@/engine/care'
import { minuteOfDay } from '@/engine/time'
import { FURNI } from '@/furni/catalog'
import { roomShapeFor } from '@/furni/grid'
import type { V2 } from '@/furni/types'
import { cx } from '@/lib/format'
import { sound } from '@/services/sound'
import { useGame } from '@/store/gameStore'
import { useGameState } from '@/store/selectors'
import type { CareTask } from '@/types'
import { Icon } from '../ui/Icon'
import { RoomResident } from '../ward/furni/resident'
import { residentStyleFor } from '../ward/plan/planAgents'
import { P } from '../ward/plan/planKit'
import { drawBlanket, drawBrush, drawHand, drawProgress, drawSparkles, drawTea, nailSpots } from '../ward/scene/careProps'
import type { View } from '../ward/scene/iso'
import { playerStyle } from '../ward/scene/playerStyle'
import { STORY_STYLES } from '../ward/scene/storyStyles'
import { CareGlyph } from './CareGlyph'
import { FigureThumb } from './FigureThumb'
import { RoomCanvas, type RoomFrame } from './RoomCanvas'

const POLISH = ['#C2453B', '#E58FA2', '#8E5A8C', '#F2C879']

/** Samme beboer og samme stund gir samme ord, også om man går ut og inn igjen. */
const choose = <T,>(list: T[], salt: number): T => list[Math.abs(Math.imul(salt, 2654435761) >>> 7) % list.length]

/**
 * En liten stund på rommet til en beboer. Man bruker hendene: stryker, holder,
 * drar eller trykker. Ingenting haster, og ingenting kan gjøres feil.
 */
export function CareStudio({ task, onClose, onNext }: { task: CareTask; onClose: () => void; onNext: (task: CareTask) => void }) {
  const game = useGameState()
  const act = useGame.getState
  const def = CARE[task.kind]
  // Beboeren holdes fast, også om hun skrives ut mens dere sitter der.
  const [resident] = useState(() => game.residents.find((r) => r.id === task.residentId)!)
  const [night] = useState(() => task.kind === 'teppe')
  const talk = task.kind === 'prat' ? choose(TALKS, task.id * 31 + task.residentId) : null
  const me = game.home.me
  const [outcome, setOutcome] = useState<(CareOutcome & { line: string }) | null>(null)
  const [polish, setPolish] = useState(POLISH[0])

  const bed = resident.room
  const shape = roomShapeFor(bed)
  const design = game.home.rooms[bed]
  const style = useMemo(() => {
    const base = resident.story ? STORY_STYLES[resident.story] : residentStyleFor({ id: resident.id, name: resident.name, room: bed, profile: resident.profile }, game.wardType)
    const extra = game.care.groomed[resident.id]?.extra
    return extra ? { ...base, extra } : base
  }, [resident, bed, game.wardType, game.care.groomed])

  // ---- Hvor alle er i rommet ----
  const { them, you } = useMemo(() => {
    const p = design.placements
    const figure = new RoomResident(shape)
    figure.hold = true
    const beds = p.filter((q) => FURNI[q.id]?.lie)
    const seats = p.filter((q) => FURNI[q.id]?.sit)
    if (night) beds.some((b) => figure.place(b.uid, p, FURNI)) || seats.some((s) => figure.place(s.uid, p, FURNI))
    else seats.some((s) => figure.place(s.uid, p, FURNI)) || beds.some((b) => figure.place(b.uid, p, FURNI, true))
    const other = new RoomResident(shape)
    other.hold = true
    other.standBeside([figure.x, figure.y], figure.tile, p, FURNI)
    return { them: figure, you: other }
  }, [design, shape, night])

  // ---- Det hendene har gjort til nå ----
  const work = useRef({ k: 0, x: 0, y: 0, down: false, angle: 0, nails: [null, null, null, null, null] as (string | null)[], sparkles: [] as { x: number; y: number; at: number }[], tick: 0, doneAt: null as number | null })
  const zoom = useRef(1)
  const viewRef = useRef<View | null>(null)
  const size = useRef({ w: 1, h: 1 })

  const finish = (line: string) => {
    if (work.current.doneAt !== null) return
    work.current.doneAt = performance.now()
    work.current.k = 1
    const r = act().finishCare(task.id)
    setOutcome({ ...(r ?? { hearts: 0, memory: null, giftReady: false }), line })
  }
  const thanks = () => finish(me?.name && task.id % 4 === 1 ? `«Takk, ${me.name}.»` : choose(def.thanks, task.id * 17 + task.residentId))
  const advance = (n: number) => {
    const w = work.current
    if (w.doneAt !== null) return
    w.k = Math.min(1, w.k + n)
    if (w.k >= 1) thanks()
  }
  const sparkle = (x: number, y: number) => {
    const list = work.current.sparkles
    list.push({ x: x + (Math.random() - 0.5) * 30, y: y + (Math.random() - 0.5) * 30, at: performance.now() })
    if (list.length > 14) list.shift()
  }

  const headAt = (): V2 => {
    const v = viewRef.current
    if (!v) return [0, 0]
    return P(v, them.x, them.y, them.z + (them.pose === 'ligger' ? 0.1 : 0.98)) as V2
  }
  const handAt = () => {
    const { w, h } = size.current
    const S = Math.min(w * 0.72, h * 0.66, 380)
    return { cx: w / 2, cy: h * 0.6, S }
  }

  const down = (x: number, y: number) => {
    const w = work.current
    if (outcome) return
    Object.assign(w, { down: true, x, y })
    if (task.kind === 'negler') {
      const { cx: hx, cy, S } = handAt()
      const spots = nailSpots(hx, cy, S)
      let best = -1
      let near = Math.max(34, S * 0.13)
      spots.forEach(([nx, ny], i) => {
        const d = Math.hypot(nx - x, ny - y)
        if (!w.nails[i] && d < near) {
          near = d
          best = i
        }
      })
      if (best < 0) return
      w.nails[best] = polish
      sparkle(...spots[best])
      sound.play('tap')
      advance(0.2)
    }
  }
  const move = (x: number, y: number) => {
    const w = work.current
    if (!w.down || outcome) {
      w.x = x
      w.y = y
      return
    }
    const dx = x - w.x
    const dy = y - w.y
    const dist = Math.hypot(dx, dy)
    w.x = x
    w.y = y
    if (dist > 2) w.angle += (Math.max(-0.5, Math.min(0.5, dx / 40)) - w.angle) * 0.2
    const step = Math.min(dist, 60)
    if (task.kind === 'haar') {
      const [hx, hy] = headAt()
      const r = (viewRef.current?.tw ?? 100) * 0.36
      if (Math.hypot(hx - x, hy - y) < r * 1.7) {
        advance(step / (r * 11))
        w.tick += step
      }
    } else if (task.kind === 'krem') {
      const { cx: hx, cy, S } = handAt()
      if (Math.abs(x - hx) < S * 0.42 && Math.abs(y - cy) < S * 0.55) {
        advance(step / (S * 3.4))
        w.tick += step
      }
    } else if (task.kind === 'teppe' && dy < 0) {
      advance(Math.min(40, -dy) / (size.current.h * 0.42))
      w.tick += -dy
    }
    if (w.tick > 70) {
      w.tick = 0
      sparkle(x, y)
      sound.play('tap')
    }
  }
  const up = () => (work.current.down = false)

  // Tastatur: mellomrom eller Enter gjør et lite strøk.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      if ((e.key === ' ' || e.key === 'Enter') && task.kind !== 'prat' && !(e.target instanceof HTMLButtonElement)) {
        e.preventDefault()
        const i = work.current.nails.findIndex((n) => !n)
        if (task.kind === 'negler' && i >= 0) work.current.nails[i] = polish
        advance(0.2)
      }
    }
    document.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  })

  const over = (ctx: CanvasRenderingContext2D, v: View, f: RoomFrame) => {
    size.current = { w: f.width, h: f.height }
    const w = work.current
    const closing = w.doneAt === null ? 0 : Math.min(1, Math.max(0, (f.now - w.doneAt - 700) / 500))
    if (task.kind === 'teppe') drawBlanket(ctx, v, them, w.k)
    if (task.kind === 'negler' || task.kind === 'krem') {
      const { cx: hx, cy, S } = handAt()
      ctx.save()
      ctx.globalAlpha = 1 - closing
      ctx.translate(0, closing * 60)
      drawHand(ctx, hx, cy, S, style.skin, style.top, w.nails, task.kind === 'krem' ? w.k : -1)
      ctx.restore()
    }
    if (task.kind === 'te') {
      if (w.down && w.doneAt === null) advance(f.dt / 2.1)
      ctx.save()
      ctx.globalAlpha = 1 - closing
      drawTea(ctx, f.width / 2, f.height * 0.72, Math.min(230, f.width * 0.5, f.height * 0.42), w.k, w.down && w.doneAt === null, f.time)
      ctx.restore()
    }
    if (task.kind === 'haar' && w.doneAt === null) {
      const [hx, hy] = headAt()
      const bx = w.x || hx + v.tw * 0.35
      const by = w.y || hy - v.tw * 0.1
      drawBrush(ctx, bx, by, v.tw * 0.36, w.angle + 0.35)
    }
    drawSparkles(ctx, w.sparkles, f.now)
    if (task.kind !== 'prat' && w.doneAt === null) drawProgress(ctx, f.width / 2, 84, w.k)
  }

  const joyAt = work.current.doneAt
  const next = game.care.tasks.find((t) => t.id !== task.id) ?? null
  const nextResident = next && game.residents.find((r) => r.id === next.residentId)

  return createPortal(
    <div className={cx('fixed inset-0 z-50 flex animate-inn flex-col lg:flex-row', night ? 'bg-[#DCDDE6]' : 'bg-[#FBF7EE]')} role="dialog" aria-modal="true" aria-label={`${def.name}: ${resident.name}`}>
      <div className="relative min-h-0 flex-1">
        <RoomCanvas
          className="h-full w-full cursor-pointer"
          label={`${resident.name} på rommet. ${def.how}.`}
          viewRef={viewRef}
          onDown={down}
          onMove={move}
          onUp={up}
          over={over}
          paint={({ dt, time, now }) => {
            const w = work.current
            const near = task.kind === 'negler' || task.kind === 'krem' ? 2.1 : task.kind === 'teppe' ? 1.9 : 2.7
            const goal = w.doneAt !== null && now - w.doneAt > 900 ? 1.9 : near
            zoom.current += (goal - zoom.current) * (1 - Math.exp(-dt * 3.2))
            const lying = them.pose === 'ligger'
            return {
              room: shape, bed, wall: design.wall, floor: design.floor, defs: FURNI, placements: design.placements, held: null, editing: false,
              resident: them, style, me: { figure: you, style: playerStyle(me) }, beacon: false, signal: null, boxes: 0,
              happy: w.k > 0.12 && task.kind !== 'prat' && (w.down || w.doneAt !== null),
              joy: joyAt !== null && now - joyAt < 6000 ? (now - joyAt) / 1000 : null,
              minuteOfDay: night ? 22 * 60 : Math.max(8 * 60, Math.min(20 * 60, minuteOfDay(game.minute))),
              time,
              focus: { x: them.x, y: them.y, z: them.z + (lying ? 0.1 : 0.75), k: zoom.current, at: [0.5, task.kind === 'te' || task.kind === 'negler' || task.kind === 'krem' ? 0.36 : 0.5] },
            }
          }}
        />
        <div className="pointer-events-none absolute inset-x-0 top-0 pt-safe">
          <div className="p-3">
            <button onClick={onClose} className="pointer-events-auto flex items-center gap-1.5 rounded-full bg-papir/95 py-2 pr-4 pl-3 text-[13px] font-extrabold shadow-kort">
              <Icon name="pil" size={15} className="rotate-180" /> {resident.name}
            </button>
          </div>
        </div>
      </div>

      <div className="flex min-h-[13.5rem] shrink-0 flex-col border-t border-blekk/10 bg-papir px-5 pt-4 pb-4 pb-safe shadow-loft lg:w-[380px] lg:justify-center lg:border-t-0 lg:border-l lg:px-7">
        <div className="flex items-center gap-2">
          <CareGlyph kind={task.kind} size={30} />
          <span className="etikett">{def.name}</span>
        </div>
        {outcome ? (
          <div className="flex flex-1 animate-inn flex-col lg:flex-none">
            <p className="mt-2 text-[17px] leading-snug font-bold">{outcome.line}</p>
            {outcome.hearts > 0 && (
              <div className="mt-2 flex items-center gap-1.5 text-[13px] font-extrabold text-[#C2566A]">
                <Icon name="hjerte" size={17} filled /> +{outcome.hearts}
                {outcome.giftReady && <span className="ml-1 rounded-full bg-rav-soft px-2.5 py-1 text-rav-2">En gave venter på deg</span>}
              </div>
            )}
            {task.kind === 'haar' && (
              <div className="mt-3 flex gap-1.5 overflow-x-auto pb-1" role="radiogroup" aria-label="Pynt i håret">
                {hairExtras(game).map((id) => (
                  <button
                    key={id}
                    role="radio"
                    aria-checked={style.extra === id || (id === 'ingen' && !style.extra)}
                    aria-label={EXTRA_BY_ID[id].name}
                    onClick={() => act().styleHair(resident.id, id)}
                    className={cx('shrink-0 rounded-2xl p-1', style.extra === id ? 'bg-skog-soft ring-2 ring-skog' : 'bg-blekk/[0.045]')}
                  >
                    <FigureThumb style={{ ...style, extra: id }} crop="hode" size={52} />
                  </button>
                ))}
              </div>
            )}
            {outcome.memory && (
              <div className="mt-2.5 rounded-2xl bg-[#FBF1E6] px-3.5 py-2.5">
                <div className="text-[11px] font-bold text-blekk-3">{resident.name} forteller</div>
                <p className="hand text-[20px] leading-tight font-bold">{outcome.memory}</p>
              </div>
            )}
            <div className="mt-auto flex gap-2 pt-3 lg:mt-4">
              <button className="knapp knapp-lys flex-1 !py-3" onClick={onClose}>
                Ferdig
              </button>
              {next && nextResident && (
                <button className="knapp knapp-primar flex-[1.5] !py-3" onClick={() => onNext(next)}>
                  Videre til {nextResident.name.split(' ')[0]} <Icon name="pil" size={14} />
                </button>
              )}
            </div>
          </div>
        ) : talk ? (
          <>
            <p className="mt-2 text-[17px] leading-snug font-bold">{talk.ask}</p>
            <div className="mt-auto grid gap-2 pt-3 lg:mt-4">
              {talk.options.map(([text, reply]) => (
                <button key={text} className="knapp knapp-lys !justify-start !py-3 !text-left !text-[14.5px]" onClick={() => finish(reply)}>
                  {text}
                </button>
              ))}
            </div>
          </>
        ) : (
          <>
            <p className="mt-2 text-[17px] leading-snug font-bold">{choose(def.asks, task.id * 13 + task.residentId)}</p>
            <p className="mt-1.5 text-[14px] text-blekk-2">{def.how}.</p>
            {task.kind === 'negler' && (
              <div className="mt-3 flex gap-2.5" role="radiogroup" aria-label="Neglelakk">
                {POLISH.map((c, i) => (
                  <button key={c} role="radio" aria-checked={polish === c} aria-label={`Lakk ${i + 1}`} onClick={() => setPolish(c)} className={cx('h-10 w-10 rounded-full border-2 border-papir shadow-kort', polish === c && 'ring-[3px] ring-skog')} style={{ background: c }} />
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>,
    document.body,
  )
}

