import { useMemo, useRef, useState } from 'react'
import { CAT_COATS, COLLARS, wardrobeKey } from '@/data/wardrobe'
import { catHungry, FEED_GAP } from '@/engine/care'
import { canPay } from '@/engine/home'
import { gameMinutesToRealMs, minuteOfDay } from '@/engine/time'
import { NAME_MAX, ownsWardrobe } from '@/engine/wardrobe'
import { FURNI } from '@/furni/catalog'
import { TILE } from '@/furni/types'
import { cx, fmtDuration, fmtInt } from '@/lib/format'
import { sound } from '@/services/sound'
import { useGame } from '@/store/gameStore'
import { useGameState } from '@/store/selectors'
import { Amount, CupPrice } from '../ui/bits'
import { Icon } from '../ui/Icon'
import { Sheet } from '../ui/Sheet'
import { RoomResident } from '../ward/furni/resident'
import { P } from '../ward/plan/planKit'
import { drawSparkles } from '../ward/scene/careProps'
import type { View } from '../ward/scene/iso'
import { playerStyle } from '../ward/scene/playerStyle'
import { RoomCanvas } from './RoomCanvas'
import { WARDROBE_BED, WARDROBE_ROOM, WARDROBE_SHAPE } from './wardrobeRoom'

/** Katten på nært hold: her flytter den inn, og her klør man den bak øret. */
export function CatSheet({ onClose }: { onClose: () => void }) {
  const game = useGameState()
  const act = useGame.getState
  const cat = game.home.cat
  const [coat, setCoat] = useState(0)
  const [name, setName] = useState('')
  const [note, setNote] = useState<string | null>(null)
  const viewRef = useRef<View | null>(null)
  const pet = useRef({ k: 0, down: false, x: 0, y: 0, at: -1e9, sparkles: [] as { x: number; y: number; at: number }[] })
  const joy = useRef<number | null>(null)

  const { figure, you } = useMemo(() => {
    const f = new RoomResident(WARDROBE_SHAPE)
    f.hold = true
    f.x = 1.9 * TILE
    f.y = 3.4 * TILE
    const y = new RoomResident(WARDROBE_SHAPE)
    y.hold = true
    y.x = 2.9 * TILE
    y.y = 2.9 * TILE
    y.flip = -1
    return { figure: f, you: y }
  }, [])

  const stroke = (x: number, y: number) => {
    const p = pet.current
    const v = viewRef.current
    if (!p.down || !v || !cat) return
    const [cx0, cy0] = P(v, figure.x, figure.y, 0.2)
    const step = Math.min(50, Math.hypot(x - p.x, y - p.y))
    p.x = x
    p.y = y
    if (Math.hypot(cx0 - x, cy0 - y) > v.tw * 0.6) return
    p.at = performance.now()
    p.k += step / (v.tw * 2.4)
    if (p.sparkles.length < 12 && Math.random() < step / 60) p.sparkles.push({ x, y, at: p.at })
    if (p.sparkles.length >= 12) p.sparkles.shift()
    if (p.k < 1) return
    p.k = 0
    joy.current = p.at
    const hearts = act().petCat()
    setNote(hearts > 0 ? `${cat.name} dytter hodet inn i hånda di. Du får ett hjerte.` : `${cat.name} maler så hele skapet dirrer.`)
    sound.play('good')
  }

  const hungry = catHungry(game)
  const canvas = (
    <RoomCanvas
      className="h-52 w-full overflow-hidden rounded-2xl bg-[#FBF7EE]"
      label={cat ? `${cat.name}. Stryk over katten for å kose.` : 'En katt på matta'}
      viewRef={viewRef}
      onDown={(x, y) => Object.assign(pet.current, { down: true, x, y })}
      onMove={stroke}
      onUp={() => (pet.current.down = false)}
      over={(ctx, _v, f) => drawSparkles(ctx, pet.current.sparkles, f.now)}
      paint={({ time, now }) => ({
        room: WARDROBE_SHAPE, bed: WARDROBE_BED, wall: WARDROBE_ROOM.wall, floor: WARDROBE_ROOM.floor, defs: FURNI, placements: WARDROBE_ROOM.placements,
        held: null, editing: false, resident: null, style: playerStyle(game.home.me), me: { figure: you, style: playerStyle(game.home.me) },
        cat: { figure, cat: cat ?? { coat, collar: 'katt.ingen' }, happy: now - pet.current.at < 500 },
        beacon: false, signal: null, boxes: 0, joy: joy.current !== null && now - joy.current < 5000 ? (now - joy.current) / 1000 : null, joyAt: figure, time,
        minuteOfDay: Math.max(8 * 60, Math.min(19 * 60, minuteOfDay(game.minute))),
        focus: { x: figure.x + 0.1, y: figure.y - 0.1, z: 0.28, k: 3.1, at: [0.5, 0.6] },
      })}
    />
  )

  if (!cat) {
    return (
      <Sheet open onClose={onClose} title="Noen klorer på kjøkkendøra">
        {canvas}
        <p className="mt-3 text-[13.5px] leading-snug text-blekk-2">En katt har fulgt lukta av fiskekaker helt inn. Den ser ut som om den alltid har bodd her. Hvordan ser den ut, og hva skal den hete?</p>
        <div className="mt-3 grid grid-cols-3 gap-1.5" role="radiogroup" aria-label="Pels">
          {CAT_COATS.map((c, i) => (
            <button key={c.name} role="radio" aria-checked={coat === i} onClick={() => setCoat(i)} className={cx('flex items-center gap-1.5 rounded-xl px-2 py-2 text-left text-[11.5px] leading-tight font-bold', coat === i ? 'bg-skog-soft ring-2 ring-skog' : 'bg-blekk/[0.05]')}>
              <span className="h-5 w-5 shrink-0 rounded-full border border-blekk/10" style={{ background: `linear-gradient(135deg, ${c.base} 55%, ${c.kind === 'ensfarget' ? c.base : c.kind === 'sokker' ? c.belly : c.mark} 55%)` }} />
              {c.name}
            </button>
          ))}
        </div>
        <form
          className="mt-3 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            act().adoptCat(name, coat)
          }}
        >
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={NAME_MAX} placeholder="Navnet på katten" aria-label="Navnet på katten" autoComplete="off" className="min-w-0 flex-1 rounded-xl border border-blekk/15 bg-papir px-3.5 py-2.5 text-[15px] font-bold outline-none focus:border-skog" />
          <button className="knapp knapp-primar" disabled={!name.trim()}>
            Slipp den inn
          </button>
        </form>
      </Sheet>
    )
  }

  return (
    <Sheet open onClose={onClose} title={cat.name}>
      {canvas}
      <p className="mt-2 min-h-5 text-center text-[13px] font-bold text-blekk-2" role="status">
        {note ?? 'Stryk over pelsen for å kose.'}
      </p>
      <button
        className="knapp knapp-primar mt-2 w-full"
        disabled={!hungry}
        onClick={() => {
          const r = act().feedCat()
          if (r) setNote(r.kaffekopper ? `${cat.name} la en kaffekopp foran føttene dine. Ingen vet hvor den er fra.` : `${cat.name} kom med en konvolutt. Det lå ${fmtInt(r.budget ?? 0)} kr i den.`)
        }}
      >
        {hungry ? 'Fyll matskåla' : `Mett · sulten igjen om ${fmtDuration(gameMinutesToRealMs(FEED_GAP - (game.minute - cat.fedAt)))}`}
      </button>
      <div className="mt-4 mb-1.5 text-[12px] font-bold text-blekk-3">Pynt til {cat.name}</div>
      <div className="grid grid-cols-3 gap-2">
        {COLLARS.map((c) => {
          const own = ownsWardrobe(game, wardrobeKey('katt', c.id))
          const active = cat.collar === c.id
          const can = own || !c.price || canPay(game, c.price)
          return (
            <button
              key={c.id}
              aria-pressed={active}
              disabled={!can}
              onClick={() => (own || act().buyWardrobe(c.id)) && act().dressCat(c.id)}
              className={cx('flex flex-col items-center rounded-2xl px-2 py-2.5 text-center disabled:opacity-55', active ? 'bg-skog-soft ring-2 ring-skog' : 'bg-blekk/[0.045]')}
            >
              <span className="h-5 w-5 rounded-full border border-blekk/10" style={{ background: c.color ?? 'transparent' }} />
              <span className="mt-1 text-[11.5px] leading-tight font-bold">{c.name}</span>
              <span className="mt-0.5 text-[11px]">
                {active ? (
                  <b className="text-skog">På</b>
                ) : own ? (
                  <span className="text-blekk-3">Ta på</span>
                ) : c.price?.kaffekopper ? (
                  <CupPrice cups={c.price.kaffekopper} size={11} />
                ) : (
                  <Amount kind="budget" size={11}>
                    {fmtInt(c.price?.budget ?? 0)}
                  </Amount>
                )}
              </span>
            </button>
          )
        })}
      </div>
    </Sheet>
  )
}

/** Kortet på avdelingen når katten sitter utenfor. */
export function CatCard({ onOpen, className }: { onOpen: () => void; className?: string }) {
  return (
    <button onClick={onOpen} className={cx('kort flex w-full animate-inn items-center gap-3 bg-gradient-to-br from-rav-soft to-papir p-3.5 text-left', className)}>
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-papir text-rav-2">
        <Icon name="hjerte" size={20} />
      </span>
      <span className="min-w-0 flex-1">
        <b className="block text-[15px] leading-tight">Noen klorer på kjøkkendøra</b>
        <span className="text-[12.5px] text-blekk-2">Det høres ut som en katt.</span>
      </span>
      <Icon name="pil" size={16} />
    </button>
  )
}
