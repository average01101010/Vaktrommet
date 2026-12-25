import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { STORIES, type StoryChapter } from '@/data/stories'
import { expectedRates } from '@/engine/actions'
import { canPay } from '@/engine/home'
import { roomWishIn } from '@/engine/care'
import { storyPhase, wishMet, wishTarget } from '@/engine/rooms'
import { gameMinutesToRealMs, minuteOfDay } from '@/engine/time'
import { CATALOG, FAMILIES, FURNI } from '@/furni/catalog'
import { standardDesign } from '@/furni/designs'
import { footprintOf } from '@/furni/geometry'
import { canPlace, checkRoom, firstFreeSpot, roomShapeFor } from '@/furni/grid'
import { NOT_FOR_SALE, priceOf, surfacePrice, type Price } from '@/furni/prices'
import { ROOM_FLOORS, WALLS, type SurfaceDef } from '@/furni/surfaces'
import { TILE, type FurniFamily, type Placement, type Rot, type V2 } from '@/furni/types'
import { cx, fmtCompact, fmtDuration, fmtInt } from '@/lib/format'
import { sound } from '@/services/sound'
import { useGame } from '@/store/gameStore'
import { useGameState } from '@/store/selectors'
import type { GameState, Reward, RoomDesign } from '@/types'
import { Amount, CupPrice } from '../ui/bits'
import { Icon } from '../ui/Icon'
import { drawRoom, floorPoint, screenBox, type HeldFurni } from './furni/drawRoom'
import { RoomResident } from './furni/resident'
import { swatchURL } from './furni/swatch'
import { thumbURL } from './furni/thumb'
import { residentStyleFor } from './plan/planAgents'
import type { FigureStyle } from './scene/character'
import type { View } from './scene/iso'
import { playerStyle } from './scene/playerStyle'
import { STORY_STYLES } from './scene/storyStyles'
import { StoryTalk } from './StoryTalk'
import { BeforeAfter } from './BeforeAfter'

type Panel = 'mobler' | 'vegg' | 'gulv'
type Shelf = FurniFamily | 'lager'

/** Det som skjer mellom deg og hovedpersonen akkurat nå. */
interface TalkState {
  kind: 'intro' | 'reaksjon'
  chapter: StoryChapter
  reward: Reward | null
}

/** Pris i kroner eller kaffekopper. */
function PriceTag({ price, className }: { price: Price; className?: string }) {
  return price.kaffekopper ? (
    <CupPrice cups={price.kaffekopper} size={12} className={className} />
  ) : (
    <Amount kind="budget" size={12} className={className}>
      {fmtInt(price.budget ?? 0)}
    </Amount>
  )
}

/** Hva som mangler for å ha råd, og når man har det med dagens inntjening. */
function shortfall(game: GameState, price: Price): string {
  if (price.kaffekopper) return `Mangler ${fmtInt(price.kaffekopper - game.resources.kaffekopper)} kaffekopper`
  const missing = (price.budget ?? 0) - game.resources.budget
  const ms = gameMinutesToRealMs((missing / expectedRates(game).budget) * 60)
  return `Mangler ${fmtCompact(missing)} kr · om ca. ${fmtDuration(ms)}`
}

/**
 * Et beboerrom på nært hold, over hele skjermen. Her innreder spilleren, og
 * her møter hun hovedpersonene: ønsket fortelles i rommet det gjelder, og det
 * vises fram på samme sted. Klokka i spillet står imens.
 */
export function RoomStudio({ bed, onClose, onShop }: { bed: number; onClose: () => void; onShop: () => void }) {
  const game = useGameState()
  const act = useGame.getState
  const wrapRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const shape = roomShapeFor(bed)
  const design: RoomDesign = game.home.rooms[bed]
  const resident = game.residents.find((r) => r.room === bed)
  const storyId = resident?.story ?? null
  const phase = storyId ? storyPhase(game, storyId) : null
  const chapter = storyId && phase === 'onske' ? STORIES[storyId].chapters[game.stories[storyId].chapter] : null

  /** Ønsket til en vanlig beboer, og takken når det er oppfylt. */
  const roomWish = storyId ? null : roomWishIn(game, bed)
  const wanted = chapter ?? roomWish
  const [thanks, setThanks] = useState<{ thanks: string; hearts: number; giftReady: boolean } | null>(null)

  const [held, setHeld] = useState<HeldFurni | null>(null)
  const [panel, setPanel] = useState<Panel>('mobler')
  const [shelf, setShelf] = useState<Shelf>('lager')
  const [night, setNight] = useState(false)
  /** Bildet av rommet før og etter, og om spilleren nettopp har vist det fram. */
  const [compare, setCompare] = useState(false)
  const [proud, setProud] = useState(false)
  const [note, setNote] = useState<string | null>(null)
  const [hint, setHint] = useState(false)
  const [talk, setTalk] = useState<TalkState | null>(() =>
    storyId && phase === 'ny' ? { kind: 'intro', chapter: STORIES[storyId].chapters[game.stories[storyId].chapter], reward: null } : null,
  )
  const joyAt = useRef<number | null>(null)
  const signalAt = useRef<number | null>(null)

  const groomed = resident ? game.care.groomed[resident.id]?.extra : undefined
  const style = useMemo(() => {
    const base = storyId
      ? STORY_STYLES[storyId]
      : resident
        ? residentStyleFor({ id: resident.id, name: resident.name, room: bed, profile: resident.profile }, game.wardType)
        : STORY_STYLES.astrid
    return groomed ? { ...base, extra: groomed } : base
  }, [storyId, resident, bed, game.wardType, groomed])
  const beacon = storyId === 'astrid' && game.stories.astrid.done.length >= STORIES.astrid.chapters.length

  const boxes = storyId ? STORIES[storyId].chapters.filter((c, i) => i >= game.stories[storyId].chapter && c.brings).length : 0

  // Spillet holder pusten mens man innreder.
  useEffect(() => {
    act().setCalm(true)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
      act().setCalm(false)
    }
  }, [act])

  const placements = design.placements
  const check = useMemo(() => checkRoom(shape, placements, FURNI), [shape, placements])
  const changed = useMemo(() => {
    const first = standardDesign(bed)
    const key = (d: RoomDesign) => d.wall + d.floor + d.placements.map((p) => `${p.id}${p.x}${p.y}${p.rot}`).sort().join()
    return key(first) !== key(design)
  }, [bed, design])
  const goal = useMemo(() => (wanted ? wishTarget(wanted.wish, shape, placements) : null), [wanted, shape, placements])
  const wishRight = wanted ? wishMet(wanted.wish, shape, placements) : false
  /** Alt står der det skal, men ingen kommer fram til det. */
  const wishStuck = wishRight && !goal?.reachable
  const wishDone = wishRight && !wishStuck

  const me = useMemo(() => playerStyle(game.home.me), [game.home.me])
  const now = { design, held, night, style, beacon, talk, boxes, me, cat: game.home.cat, minute: game.minute }
  const live = useRef(now)
  live.current = now
  const viewRef = useRef<View | null>(null)
  const residentRef = useRef<RoomResident | null>(null)
  const castRef = useRef<{ you: RoomResident; guest: RoomResident; visit: { style: FigureStyle; seat: number | null; at: number } | null } | null>(null)
  const hasResident = Boolean(resident)

  /** Holder møbelet innenfor rommet og regner ut om det får stå der. */
  const settle = (h: Omit<HeldFurni, 'valid'>): HeldFurni => {
    const def = FURNI[h.id]
    const [fw, fd] = footprintOf(def, h.rot)
    const x = Math.max(0, Math.min(shape.cols - fw, h.x))
    const y = Math.max(0, Math.min(shape.rows - fd, h.y))
    return { ...h, x, y, valid: canPlace(shape, def, x, y, h.rot, placements, FURNI, h.uid) }
  }
  const settleRef = useRef(settle)
  settleRef.current = settle

  useEffect(() => {
    const wrap = wrapRef.current
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!wrap || !canvas || !ctx) return
    const lightCanvas = document.createElement('canvas')
    const lctx = lightCanvas.getContext('2d')!
    const figure = new RoomResident(shape)
    residentRef.current = figure
    // Du står innenfor døra og går dit du trykker. Katten finner på sitt.
    const you = new RoomResident(shape)
    you.hold = true
    you.speed = 1.6
    // En av de andre hovedpersonene kan komme på besøk når noe vises fram.
    const guest = new RoomResident(shape)
    guest.hold = true
    castRef.current = { you, guest, visit: null }
    let greeted = false
    const cat = new RoomResident(shape)
    cat.speed = 1.15
    if (import.meta.env.DEV) Object.assign(window, { __vaktrommetRoom: { resident: figure } })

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
    const moveHeld = (sx: number, sy: number) => {
      const s = live.current
      const v = viewRef.current
      if (!s.held || !v) return
      const [fw, fd] = footprintOf(FURNI[s.held.id], s.held.rot)
      const [wx, wy] = floorPoint(v, sx, sy)
      const next = settleRef.current({ ...s.held, x: Math.round(wx / TILE - fw / 2), y: Math.round(wy / TILE - fd / 2) })
      if (next.x !== s.held.x || next.y !== s.held.y) {
        setHeld(next)
        if (next.valid) sound.play('tap')
      }
    }
    /** Møbelet under fingeren, forfra og bakover. Tepper tas bare om ingenting står oppå. */
    const pick = (sx: number, sy: number): Placement | null => {
      const v = viewRef.current
      if (!v) return null
      const sorted = [...live.current.design.placements].sort((a, b) => {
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
      const s = live.current
      if (s.talk) return
      const p = at(e)
      if (!s.held) {
        const hit = pick(p.x, p.y)
        if (!hit) {
          const v = viewRef.current
          if (!v) return
          const [wx, wy] = floorPoint(v, p.x, p.y)
          you.walkTo([Math.floor(wx / TILE), Math.floor(wy / TILE)], s.design.placements, FURNI)
          return
        }
        setHeld(settleRef.current({ id: hit.id, x: hit.x, y: hit.y, rot: hit.rot, uid: hit.uid }))
        setNote(null)
        sound.play('tap')
      } else moveHeld(p.x, p.y)
      canvas.setPointerCapture(e.pointerId)
      dragging = true
    }
    const move = (e: PointerEvent) => {
      if (!dragging) return
      const p = at(e)
      moveHeld(p.x, p.y)
    }
    const up = () => (dragging = false)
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
      const solid = s.held?.uid ? s.design.placements.filter((p) => p.uid !== s.held!.uid) : s.design.placements
      figure.hold = s.talk !== null
      // Du går litt inn i rommet, og unna der beboeren står.
      if (time > 0.4 && time - dt <= 0.4) {
        const spot = you.clearSpot(hasResident ? [figure.goal(solid, FURNI)] : [], solid, FURNI)
        if (spot) you.walkTo(spot, solid, FURNI)
      }
      const visit = castRef.current?.visit
      const guestHere = Boolean(visit && now >= visit.at)
      if (visit && guestHere) {
        if (!greeted) {
          greeted = true
          const spot = visit.seat !== null && guest.goTo(visit.seat, solid, FURNI) ? null : guest.clearSpot([figure.goal(solid, FURNI), you.goal(solid, FURNI)], solid, FURNI)
          if (spot) guest.walkTo(spot, solid, FURNI)
        }
        guest.update(dt, solid, FURNI)
        figure.avoid = guest.target
      }
      you.update(dt, solid, FURNI)
      cat.avoid = figure.target
      if (!guestHere) figure.avoid = cat.pose === 'gaar' ? null : cat.target
      if (s.cat) cat.update(dt, solid, FURNI)
      if (hasResident) figure.update(dt, solid, FURNI)
      const joy = joyAt.current === null ? null : (now - joyAt.current) / 1000
      viewRef.current = drawRoom(
        ctx,
        w,
        h,
        dpr,
        {
          room: shape,
          bed,
          wall: s.design.wall,
          floor: s.design.floor,
          defs: FURNI,
          placements: s.design.placements,
          held: s.held,
          editing: s.talk === null,
          resident: hasResident ? figure : null,
          style: s.style,
          me: { figure: you, style: s.me },
          guest: visit && guestHere ? { figure: guest, style: visit.style } : null,
          cat: s.cat ? { figure: cat, cat: s.cat } : null,
          beacon: s.beacon,
          boxes: s.talk?.kind === 'intro' ? s.boxes : 0,
          joy: joy !== null && joy < 6 ? joy : null,
          signal: signalAt.current === null ? null : (now - signalAt.current) / 1000,
          minuteOfDay: s.night ? 23 * 60 : Math.max(8 * 60, Math.min(17 * 60, minuteOfDay(s.minute))),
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
  }, [shape, bed, hasResident])

  // ---- Handlinger ----
  const storage = game.home.storage
  const stored = Object.keys(storage).filter((id) => FURNI[id])
  const heldDef = held ? FURNI[held.id] : null
  /** Prisen på møbelet man holder, når det ikke er eid fra før. */
  const heldPrice = held && !held.uid && !storage[held.id] ? priceOf(held.id) : null
  const canAfford = !heldPrice || canPay(game, heldPrice)

  const takeNew = (id: string) => {
    const spot = firstFreeSpot(shape, FURNI[id], placements, FURNI)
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
    // Snu til neste retning som får plass; ellers bare ett hakk.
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
    if (!held?.valid || !canAfford) return
    const { uid, id, x, y, rot } = held
    if (heldPrice && !act().buyFurni(id)) return
    const next = uid
      ? placements.map((p) => (p.uid === uid ? { ...p, x, y, rot } : p))
      : [...placements, { uid: placements.reduce((max, p) => Math.max(max, p.uid), 0) + 1, id, x, y, rot }]
    if (act().furnishRoom(bed, { ...design, placements: next })) setHeld(null)
  }
  const putAway = () => {
    if (held?.uid) act().furnishRoom(bed, { ...design, placements: placements.filter((p) => p.uid !== held.uid) })
    else sound.play('paper')
    setHeld(null)
  }
  const useSurface = (kind: 'wall' | 'floor', id: string) => {
    if (!game.home.surfaces.includes(id)) {
      const price = surfacePrice(id)
      if (!price) return
      if (!canPay(game, price)) {
        setNote(shortfall(game, price))
        return
      }
      if (!act().buySurface(id)) return
    }
    setNote(null)
    act().furnishRoom(bed, { ...design, [kind]: id } as RoomDesign)
  }

  // ---- Historien ----
  const beginWish = () => {
    if (!storyId || !talk) return
    act().startChapter(storyId)
    setTalk(null)
    setPanel('mobler')
    setShelf(talk.chapter.brings ? 'lager' : 'kommunal')
  }
  const show = () => {
    if (!wanted) return
    const target = goal?.item
    if (!chapter || !storyId) {
      const r = act().finishRoomWish()
      if (!r) return
      setHeld(null)
      setThanks(r)
      setProud(true)
      joyAt.current = performance.now() + 500
      if (target) residentRef.current?.goTo(target.uid, placements, FURNI, true)
      return
    }
    const reward = act().finishChapter(storyId)
    if (!reward) return
    setHeld(null)
    setNight(Boolean(chapter.atNight))
    // I siste kapittel tennes og slukkes lampa før hjertene kommer.
    signalAt.current = chapter.atNight ? performance.now() + 1800 : null
    joyAt.current = performance.now() + (chapter.atNight ? 6500 : 900)
    if (target) residentRef.current?.goTo(target.uid, placements, FURNI, true)
    const cast = castRef.current
    if (cast && residentRef.current) {
      const chair = chapter.guest ? placements.find((p) => p.uid !== target?.uid && FURNI[p.id]?.sit) : undefined
      if (chapter.guest) cast.visit = { style: STORY_STYLES[chapter.guest], seat: chair?.uid ?? null, at: performance.now() + 900 }
      // Du går til side, så dere ser hverandre alle sammen.
      const others = [residentRef.current.goal(placements, FURNI), ...(chair ? [[(chair.x + 0.5) * TILE, (chair.y + 0.5) * TILE] as V2] : [])]
      const spot = cast.you.clearSpot(others, placements, FURNI)
      if (spot) cast.you.walkTo(spot, placements, FURNI)
    }
    setTalk({ kind: 'reaksjon', chapter, reward })
  }

  const chip = 'rounded-full px-3 py-1.5 text-[12.5px] font-extrabold transition-colors'
  const shelves: { id: Shelf; name: string }[] = [
    { id: 'lager', name: `Lageret${stored.length ? ` (${stored.reduce((n, id) => n + storage[id], 0)})` : ''}` },
    ...FAMILIES.filter((f) => !NOT_FOR_SALE.has(f.id)),
  ]
  const items = shelf === 'lager' ? stored.map((id) => FURNI[id]) : CATALOG.filter((d) => d.family === shelf)

  return createPortal(
    <div className="fixed inset-0 z-50 flex animate-inn flex-col bg-[#FBF7EE] lg:flex-row" role="dialog" aria-modal="true" aria-label={resident ? `Rommet til ${resident.name}` : `Rom ${bed}`}>
      {/* ---- Rommet ---- */}
      <div ref={wrapRef} className={cx('relative min-h-0 flex-1 transition-colors duration-700', night && 'bg-[#DCDDE6]')}>
        <canvas
          ref={canvasRef}
          className={cx('absolute inset-0 block h-full w-full touch-none outline-none', held ? 'cursor-grabbing' : 'cursor-pointer')}
          role="img"
          aria-label="Rommet på nært hold. Trykk på et møbel for å flytte det."
        />
        <div className="pointer-events-none absolute inset-x-0 top-0 pt-safe">
          <div className="flex items-start justify-between gap-2 p-3">
          <button
            onClick={onClose}
            className="pointer-events-auto flex items-center gap-1.5 rounded-full bg-papir/95 py-2 pr-4 pl-3 text-[13px] font-extrabold shadow-kort backdrop-blur"
          >
            <Icon name="pil" size={15} className="rotate-180" /> {resident ? `Rommet til ${resident.name}` : `Rom ${bed}`}
          </button>
          <div className="flex flex-col items-end gap-1.5">
            <div className="flex items-center gap-2.5 rounded-full bg-papir/95 px-3 py-2 text-[12.5px] shadow-kort backdrop-blur">
              <Amount kind="budget">{fmtCompact(game.resources.budget)}</Amount>
              <Amount kind="kaffekopper">{fmtInt(game.resources.kaffekopper)}</Amount>
            </div>
            <button
              onClick={() => setNight(!night)}
              aria-pressed={night}
              className={cx('pointer-events-auto grid h-9 w-9 place-items-center rounded-full shadow-kort backdrop-blur', night ? 'bg-petrol text-white' : 'bg-papir/95 text-blekk-2')}
              aria-label={night ? 'Vis rommet om dagen' : 'Vis rommet om natta'}
            >
              <Icon name={night ? 'sol' : 'mane'} size={16} />
            </button>
            {changed && !talk && (
              <button
                onClick={() => setCompare(true)}
                className="pointer-events-auto grid h-9 w-9 place-items-center rounded-full bg-papir/95 text-blekk-2 shadow-kort backdrop-blur"
                aria-label="Se rommet før og etter"
              >
                <Icon name="bilde" size={17} />
              </button>
            )}
          </div>
          </div>
        </div>
        {!talk && !check.ok && (
          <div role="status" className="absolute inset-x-0 bottom-3 flex justify-center">
            <span className="rounded-full bg-fare px-3.5 py-1.5 text-[12.5px] font-extrabold text-white shadow-kort">{check.problems[0]}</span>
          </div>
        )}
      </div>

      {/* ---- Samtalen ---- */}
      {talk && storyId ? (
        <StoryTalk
          name={STORIES[storyId].name}
          chapter={talk.chapter}
          kind={talk.kind}
          reward={talk.reward}
          onDone={
            talk.kind === 'intro'
              ? beginWish
              : () => {
                  setTalk(null)
                  setProud(true)
                }
          }
          onLater={talk.kind === 'intro' ? onClose : undefined}
        />
      ) : (
        <div className="h-[21.5rem] shrink-0 space-y-2.5 overflow-y-auto border-t border-blekk/10 bg-papir px-3 pt-2.5 pb-3 pb-safe shadow-loft lg:h-auto lg:w-[390px] lg:overflow-y-auto lg:border-t-0 lg:border-l lg:p-5">
          {/* ---- Ønsket ---- */}
          {thanks && !held && (
            <div className="animate-inn rounded-2xl bg-[#FBF1E6] px-3.5 py-2.5">
              <p className="text-[14px] leading-snug font-bold">{thanks.thanks}</p>
              <div className="mt-1.5 flex items-center gap-1.5 text-[12.5px] font-extrabold text-[#C2566A]">
                <Icon name="hjerte" size={15} filled /> +{thanks.hearts}
                {thanks.giftReady && <span className="ml-1 rounded-full bg-rav-soft px-2.5 py-0.5 text-rav-2">En gave venter på deg</span>}
              </div>
            </div>
          )}
          {proud && changed && !held && (
            <button onClick={() => setCompare(true)} className="flex w-full animate-inn items-center gap-2.5 rounded-2xl bg-skog-soft px-3 py-2.5 text-left">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-skog text-white">
                <Icon name="bilde" size={16} />
              </span>
              <span className="flex-1 text-[13.5px] leading-tight font-extrabold">Se hva du har gjort med rommet</span>
              <Icon name="pil" size={15} className="text-skog" />
            </button>
          )}
          {wanted && !held && (
            <div className={cx('rounded-2xl px-3 py-2.5 transition-colors', wishDone ? 'bg-skog-soft' : 'bg-[#FBE9E4]')}>
              <div className="flex items-center gap-2.5">
                <span className={cx('grid h-8 w-8 shrink-0 place-items-center rounded-full text-white', wishDone ? 'bg-skog' : 'bg-[#D9534F]')}>
                  <Icon name={wishDone ? 'hake' : 'hjerte'} size={16} strokeWidth={2.6} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="text-[11px] font-bold text-blekk-3">{resident?.name} ønsker seg</div>
                  <div className="text-[13.5px] leading-tight font-extrabold">{wanted.wishText}</div>
                </div>
                {wishDone ? (
                  <button className="knapp knapp-primar shrink-0 animate-inn !px-4 !py-2 !text-[13px]" onClick={show}>
                    Vis {resident?.name}
                  </button>
                ) : (
                  <button className="shrink-0 rounded-full px-2 py-1 text-[12px] font-bold text-blekk-2 underline-offset-2 hover:underline" onClick={() => setHint(!hint)}>
                    Hint
                  </button>
                )}
              </div>
              {wishStuck && goal && (
                <p className="mt-2 text-[12.5px] leading-snug font-bold text-fare" role="status">
                  {resident?.name} kommer ikke fram til {FURNI[goal.item.id].name.toLowerCase()}. Flytt noe, så det blir plass å gå.
                </p>
              )}
              {roomWish && !wishDone && !wishStuck && !hint && <p className="mt-1.5 text-[13px] leading-snug text-blekk-2">{roomWish.ask}</p>}
              {hint && !wishDone && <p className="mt-2 text-[12.5px] leading-snug text-blekk-2">{wanted.hint}</p>}
            </div>
          )}

          {/* ---- Møbelet man holder ---- */}
          {held && heldDef ? (
            <div className="animate-inn">
              <div className="flex items-center gap-2.5">
                <img src={thumbURL(heldDef)} alt="" className="h-14 w-14 shrink-0 rounded-xl bg-blekk/[0.04]" />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[14px] font-extrabold">{heldDef.name}</div>
                  <div className={cx('text-[12px] font-bold', held.valid && canAfford ? 'text-blekk-3' : 'text-fare')}>
                    {!held.valid ? 'Får ikke plass her.' : !canAfford && heldPrice ? shortfall(game, heldPrice) : 'Dra det dit du vil ha det.'}
                  </div>
                </div>
              </div>
              <div className="mt-2.5 grid grid-cols-[1fr_1fr_1.6fr] gap-2">
                <button className="knapp knapp-flat !px-2 !py-2.5 !text-[13px]" onClick={turn}>
                  Snu
                </button>
                <button className="knapp knapp-flat !px-2 !py-2.5 !text-[13px]" onClick={putAway}>
                  {held.uid ? 'Til lager' : 'Avbryt'}
                </button>
                {!canAfford && heldPrice?.kaffekopper ? (
                  <button className="knapp knapp-rav !px-2 !py-2.5 !text-[13px]" onClick={onShop}>
                    Til butikken
                  </button>
                ) : (
                  <button className={cx('knapp !px-2 !py-2.5 !text-[13px]', held.valid && canAfford ? 'knapp-primar' : 'knapp-flat')} disabled={!held.valid || !canAfford} onClick={drop}>
                    {heldPrice ? (
                      <>
                        Kjøp <PriceTag price={heldPrice} className="[&_svg]:text-krem/80" />
                      </>
                    ) : (
                      'Sett ned'
                    )}
                  </button>
                )}
              </div>
            </div>
          ) : (
            <>
              <div className="flex gap-1 rounded-2xl bg-blekk/[0.06] p-1" role="tablist" aria-label="Hva vil du endre?">
                {(
                  [
                    ['mobler', 'Møbler'],
                    ['vegg', 'Vegger'],
                    ['gulv', 'Gulv'],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    role="tab"
                    aria-selected={panel === id}
                    onClick={() => {
                      setPanel(id)
                      setNote(null)
                    }}
                    className={cx('flex-1 rounded-xl py-1.5 text-[13px] font-bold', panel === id ? 'bg-papir text-skog shadow-kort' : 'text-blekk-2')}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {panel === 'mobler' && (
                <div>
                  <div className="no-scrollbar -mx-3 flex gap-1.5 overflow-x-auto px-3 pb-2 lg:mx-0 lg:flex-wrap lg:px-0" role="tablist" aria-label="Stil">
                    {shelves.map((f) => (
                      <button
                        key={f.id}
                        role="tab"
                        aria-selected={shelf === f.id}
                        onClick={() => setShelf(f.id)}
                        className={cx(chip, 'shrink-0 !py-1', shelf === f.id ? 'bg-blekk text-white' : 'bg-blekk/[0.07] text-blekk-2')}
                      >
                        {f.name}
                      </button>
                    ))}
                  </div>
                  {items.length === 0 ? (
                    <p className="py-4 text-center text-[12.5px] leading-snug text-blekk-3">Lageret er tomt. Det du tar bort fra et rom, legges her.</p>
                  ) : (
                    <div className="no-scrollbar -mx-3 flex gap-2 overflow-x-auto px-3 lg:mx-0 lg:grid lg:grid-cols-3 lg:px-0">
                      {items.map((def) => {
                        const price = priceOf(def.id)
                        const own = storage[def.id] ?? 0
                        return (
                          <button
                            key={def.id}
                            onClick={() => takeNew(def.id)}
                            className="flex w-[104px] shrink-0 flex-col items-center rounded-2xl bg-blekk/[0.045] p-1.5 text-center transition-transform active:scale-95 lg:w-auto"
                          >
                            <img src={thumbURL(def)} alt="" className="h-[74px] w-[74px]" />
                            <span className="line-clamp-2 min-h-[2.4em] text-[11px] leading-[1.2] font-bold">{def.name}</span>
                            <span className="mt-0.5 text-[11px]">
                              {own > 0 ? (
                                <span className="font-extrabold text-skog">På lager{own > 1 ? `: ${own}` : ''}</span>
                              ) : (
                                price && <PriceTag price={price} className={canPay(game, price) ? '' : 'opacity-55'} />
                              )}
                            </span>
                          </button>
                        )
                      })}
                    </div>
                  )}
                </div>
              )}

              {panel !== 'mobler' && (
                <div className="no-scrollbar -mx-3 flex gap-2 overflow-x-auto px-3 lg:mx-0 lg:grid lg:grid-cols-3 lg:px-0">
                  {(panel === 'vegg' ? WALLS : ROOM_FLOORS).map((def: SurfaceDef<string>) => {
                    const own = game.home.surfaces.includes(def.id)
                    const active = (panel === 'vegg' ? design.wall : design.floor) === def.id
                    const price = surfacePrice(def.id)
                    return (
                      <button
                        key={def.id}
                        aria-pressed={active}
                        onClick={() => useSurface(panel === 'vegg' ? 'wall' : 'floor', def.id)}
                        className={cx('flex w-[96px] shrink-0 flex-col items-center rounded-2xl p-1.5 text-center transition-transform active:scale-95 lg:w-auto', active ? 'bg-skog-soft ring-2 ring-skog' : 'bg-blekk/[0.045]')}
                      >
                        <img src={swatchURL(def)} alt="" className="h-[58px] w-full rounded-xl object-cover" />
                        <span className="mt-1 text-[11px] leading-tight font-bold">{def.name}</span>
                        <span className="mt-0.5 text-[11px]">
                          {active ? (
                            <span className="font-extrabold text-skog">I bruk</span>
                          ) : own ? (
                            <span className="font-bold text-blekk-3">Din</span>
                          ) : (
                            price && <PriceTag price={price} className={canPay(game, price) ? '' : 'opacity-55'} />
                          )}
                        </span>
                      </button>
                    )
                  })}
                </div>
              )}
              {panel !== 'mobler' && !note && <p className="text-[11.5px] text-blekk-3">Når du har kjøpt et mønster, kan du bruke det i alle rom.</p>}
              {note && <p className="text-[12px] font-bold text-fare">{note}</p>}
            </>
          )}
        </div>
      )}
      {compare && (
        <BeforeAfter
          shot={{ bed, design, resident: resident ? style : null, cat: game.home.cat }}
          title={resident ? `Hos ${resident.name}` : `Rom ${bed}`}
          onClose={() => setCompare(false)}
        />
      )}
    </div>,
    document.body,
  )
}
