import { useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  BEARD_NAMES, CLOTH_COLORS, DEFAULT_LOOK, EXTRAS, GLASSES_NAMES, HAIR_NAMES, TROUSER_COLORS, UNIFORMS, WEAR_BY_ID, WEARS, wardrobeItem, wardrobeKey,
} from '@/data/wardrobe'
import { PROFESSION_ORDER } from '@/data/professions'
import { canPay } from '@/engine/home'
import { minuteOfDay } from '@/engine/time'
import { NAME_MAX, ownsWardrobe } from '@/engine/wardrobe'
import { FURNI } from '@/furni/catalog'
import type { Price } from '@/furni/prices'
import { TILE } from '@/furni/types'
import { cx, fmtCompact, fmtInt } from '@/lib/format'
import { sound } from '@/services/sound'
import { useGame } from '@/store/gameStore'
import { useGameState } from '@/store/selectors'
import type { PlayerLook } from '@/types'
import { Amount, CupPrice } from '../ui/bits'
import { Icon } from '../ui/Icon'
import { RoomResident } from '../ward/furni/resident'
import { styleFor } from '../ward/scene/character'
import { HAIR_COLORS, HAIR_STYLE, SCARF_COLORS, SKIN_TONES } from '../ward/scene/palette'
import { playerStyle } from '../ward/scene/playerStyle'
import { FigureThumb } from './FigureThumb'
import { RoomCanvas } from './RoomCanvas'
import { WARDROBE_BED, WARDROBE_ROOM, WARDROBE_SHAPE } from './wardrobeRoom'

type Tab = 'hode' | 'klaer' | 'pynt' | 'avdeling'

const TABS: { id: Tab; name: string }[] = [
  { id: 'hode', name: 'Hår og ansikt' },
  { id: 'klaer', name: 'Klær' },
  { id: 'pynt', name: 'Pynt' },
  { id: 'avdeling', name: 'Arbeidstøy' },
]

function Swatches({ colors, value, onPick, label }: { colors: string[]; value: number; onPick: (i: number) => void; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-2">
      {colors.map((c, i) => (
        <button
          key={c}
          role="radio"
          aria-checked={i === value}
          aria-label={`${label} ${i + 1}`}
          onClick={() => onPick(i)}
          className={cx('h-9 w-9 rounded-full border-2 border-papir shadow-kort transition-transform active:scale-90', i === value && 'ring-[3px] ring-skog')}
          style={{ background: c }}
        />
      ))}
    </div>
  )
}

function Row({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="mb-1.5 text-[12px] font-bold text-blekk-3">{title}</div>
      {children}
    </div>
  )
}

function PriceLine({ price, className }: { price: Price; className?: string }) {
  return price.kaffekopper ? (
    <CupPrice cups={price.kaffekopper} size={11} className={className} />
  ) : (
    <Amount kind="budget" size={11} className={className}>
      {fmtInt(price.budget ?? 0)}
    </Amount>
  )
}

/** Speilet: her lager man seg selv, prøver klær før man kjøper dem, og kler opp hele avdelingen. */
export function MeStudio({ first = false, onClose }: { first?: boolean; onClose: () => void }) {
  const game = useGameState()
  const act = useGame.getState
  const saved = game.home.me ?? DEFAULT_LOOK
  const [draft, setDraft] = useState<PlayerLook>(saved)
  const [tab, setTab] = useState<Tab>('hode')
  const patch = (p: Partial<PlayerLook>) => {
    setDraft((d) => ({ ...d, ...p }))
    sound.play('tap')
  }

  const figure = useMemo(() => {
    const f = new RoomResident(WARDROBE_SHAPE)
    f.hold = true
    f.tile = [2, 3]
    f.x = 2 * TILE
    f.y = 3.5 * TILE
    return f
  }, [])
  const cat = useMemo(() => {
    const f = new RoomResident(WARDROBE_SHAPE)
    f.speed = 1.1
    return f
  }, [])
  const zoom = useRef(1)
  const style = playerStyle(draft)
  const scarf = draft.hairStyle === HAIR_STYLE.hijab

  /** Det man prøver, men ikke eier ennå. */
  const trying = [wardrobeKey('plagg', draft.wear), wardrobeKey('pynt', draft.extra)].find((k) => !ownsWardrobe(game, k))
  const item = trying ? wardrobeItem(trying)! : null
  const affordable = !item?.price || canPay(game, item.price)
  const nameOk = draft.name.trim().length > 0

  const done = () => {
    const wear = ownsWardrobe(game, wardrobeKey('plagg', draft.wear)) ? draft.wear : saved.wear
    const extra = ownsWardrobe(game, wardrobeKey('pynt', draft.extra)) ? draft.extra : saved.extra
    if (act().setLook({ ...draft, wear, extra })) onClose()
  }

  const tile = 'relative flex flex-col items-center rounded-2xl p-1.5 text-center transition-transform active:scale-95'
  const picked = 'bg-skog-soft ring-2 ring-skog'
  const idle = 'bg-blekk/[0.045]'

  return createPortal(
    <div className="fixed inset-0 z-50 flex animate-inn flex-col bg-[#FBF7EE] lg:flex-row" role="dialog" aria-modal="true" aria-label="Deg selv">
      <div className="relative min-h-0 flex-1">
        <RoomCanvas
          className="h-full w-full"
          label="Du står foran speilet i garderoben"
          onDown={() => (figure.flip = figure.flip === 1 ? -1 : 1)}
          paint={({ dt, time, height, width }) => {
            zoom.current += ((height > 420 || width > 700 ? 2.3 : 2) - zoom.current) * (1 - Math.exp(-dt * 5))
            if (game.home.cat) cat.update(dt, WARDROBE_ROOM.placements, FURNI)
            return {
              room: WARDROBE_SHAPE, bed: WARDROBE_BED, wall: WARDROBE_ROOM.wall, floor: WARDROBE_ROOM.floor, defs: FURNI, placements: WARDROBE_ROOM.placements,
              held: null, editing: false, resident: figure, style, beacon: false, signal: null, boxes: 0, joy: null, time,
              cat: game.home.cat ? { figure: cat, cat: game.home.cat } : null,
              minuteOfDay: Math.max(8 * 60, Math.min(17 * 60, minuteOfDay(game.minute))),
              focus: { x: figure.x, y: figure.y, z: 0.55, k: zoom.current, at: [0.5, 0.56] },
            }
          }}
        />
        <div className="pointer-events-none absolute inset-x-0 top-0 pt-safe">
          <div className="flex items-start justify-between gap-2 p-3">
            {first ? (
              <span className="rounded-full bg-papir/95 px-4 py-2 text-[14px] font-extrabold shadow-kort">Hvem er du?</span>
            ) : (
              <button onClick={done} className="pointer-events-auto flex items-center gap-1.5 rounded-full bg-papir/95 py-2 pr-4 pl-3 text-[13px] font-extrabold shadow-kort">
                <Icon name="pil" size={15} className="rotate-180" /> {saved.name || 'Deg'}
              </button>
            )}
            {!first && (
              <div className="flex items-center gap-2.5 rounded-full bg-papir/95 px-3 py-2 text-[12.5px] shadow-kort">
                <Amount kind="budget">{fmtCompact(game.resources.budget)}</Amount>
                <Amount kind="kaffekopper">{fmtInt(game.resources.kaffekopper)}</Amount>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="flex h-[23rem] shrink-0 flex-col border-t border-blekk/10 bg-papir shadow-loft lg:h-auto lg:w-[400px] lg:border-t-0 lg:border-l">
        <div className="flex shrink-0 gap-1.5 overflow-x-auto px-3 pt-3 pb-2 no-scrollbar">
          {TABS.filter((t) => !first || t.id !== 'avdeling').map((t) => (
            <button key={t.id} onClick={() => setTab(t.id)} className={cx('shrink-0 rounded-full px-3 py-1.5 text-[12.5px] font-extrabold', tab === t.id ? 'bg-skog text-white' : 'bg-blekk/[0.06] text-blekk-2')}>
              {t.name}
            </button>
          ))}
        </div>
        <div className="min-h-0 flex-1 space-y-3.5 overflow-y-auto px-3 pb-3">
          {tab === 'hode' && (
            <>
              <label className="block">
                <span className="text-[12px] font-bold text-blekk-3">Fornavnet beboerne bruker</span>
                <input
                  value={draft.name}
                  onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value.slice(0, NAME_MAX) }))}
                  maxLength={NAME_MAX}
                  autoComplete="off"
                  placeholder="Skriv et navn"
                  className="mt-1 w-full rounded-xl border border-blekk/15 bg-krem px-3.5 py-2 text-[15px] font-bold outline-none focus:border-skog"
                />
              </label>
              <Row title="Hud">
                <Swatches label="Hudfarge" colors={SKIN_TONES} value={draft.skin} onPick={(skin) => patch({ skin })} />
              </Row>
              <Row title="Hår">
                <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar lg:grid lg:grid-cols-4">
                  {HAIR_NAMES.map((name, i) => (
                    <button key={name} aria-pressed={draft.hairStyle === i} onClick={() => patch({ hairStyle: i })} className={cx(tile, 'w-[74px] shrink-0 lg:w-auto', draft.hairStyle === i ? picked : idle)}>
                      <FigureThumb style={playerStyle({ ...draft, hairStyle: i, extra: 'ingen' })} crop="hode" size={52} />
                      <span className="text-[10.5px] leading-tight font-bold">{name}</span>
                    </button>
                  ))}
                </div>
              </Row>
              <Row title={scarf ? 'Farge på sjalet' : 'Hårfarge'}>
                <Swatches label="Hårfarge" colors={scarf ? SCARF_COLORS : HAIR_COLORS} value={draft.hair} onPick={(hair) => patch({ hair })} />
              </Row>
              <div className="grid grid-cols-2 gap-3">
                <Row title="Briller">
                  <div className="flex gap-1.5">
                    {GLASSES_NAMES.map((name, i) => (
                      <button key={name} aria-label={`Briller: ${name}`} aria-pressed={draft.glasses === i} onClick={() => patch({ glasses: i })} className={cx(tile, draft.glasses === i ? picked : idle)}>
                        <FigureThumb style={playerStyle({ ...draft, glasses: i, extra: 'ingen' })} crop="hode" size={40} />
                      </button>
                    ))}
                  </div>
                </Row>
                <Row title="Skjegg">
                  <div className="flex gap-1.5">
                    {BEARD_NAMES.map((name, i) => (
                      <button key={name} aria-label={`Skjegg: ${name}`} aria-pressed={draft.beard === i} onClick={() => patch({ beard: i })} className={cx(tile, draft.beard === i ? picked : idle)}>
                        <FigureThumb style={playerStyle({ ...draft, beard: i, extra: 'ingen' })} crop="hode" size={40} />
                      </button>
                    ))}
                  </div>
                </Row>
              </div>
            </>
          )}

          {tab === 'klaer' && (
            <>
              <div className="grid grid-cols-4 gap-2">
                {WEARS.map((w) => {
                  const own = ownsWardrobe(game, wardrobeKey('plagg', w.id))
                  return (
                    <button key={w.id} aria-pressed={draft.wear === w.id} onClick={() => patch({ wear: w.id })} className={cx(tile, draft.wear === w.id ? picked : idle)}>
                      <FigureThumb style={playerStyle({ ...draft, wear: w.id, extra: 'ingen' })} size={62} />
                      <span className="text-[10.5px] leading-tight font-bold">{w.name}</span>
                      {!own && w.price && <PriceLine price={w.price} className="mt-0.5 text-[10.5px]" />}
                    </button>
                  )
                })}
              </div>
              {!WEAR_BY_ID[draft.wear]?.fixed && (
                <>
                  <Row title="Farge">
                    <Swatches label="Farge på plagget" colors={CLOTH_COLORS} value={draft.color} onPick={(color) => patch({ color })} />
                  </Row>
                  <Row title="Bukse">
                    <Swatches label="Farge på buksa" colors={TROUSER_COLORS} value={draft.trousers} onPick={(trousers) => patch({ trousers })} />
                  </Row>
                </>
              )}
            </>
          )}

          {tab === 'pynt' && (
            <div className="grid grid-cols-4 gap-2">
              {EXTRAS.map((x) => {
                const own = ownsWardrobe(game, wardrobeKey('pynt', x.id))
                return (
                  <button key={x.id} aria-pressed={draft.extra === x.id} onClick={() => patch({ extra: x.id })} className={cx(tile, draft.extra === x.id ? picked : idle)}>
                    <FigureThumb style={playerStyle({ ...draft, extra: x.id })} crop="byste" size={58} />
                    <span className="mt-0.5 text-[10.5px] leading-tight font-bold">{x.name}</span>
                    {!own && x.price && <PriceLine price={x.price} className="mt-0.5 text-[10.5px]" />}
                  </button>
                )
              })}
            </div>
          )}

          {tab === 'avdeling' && (
            <>
              <p className="text-[12.5px] text-blekk-2">Dette går alle på jobb i, på kartet og i vaktrommet.</p>
              <div className="grid grid-cols-2 gap-2">
                {UNIFORMS.map((u) => {
                  const key = wardrobeKey('uniform', u.id)
                  const own = ownsWardrobe(game, key)
                  const active = game.home.uniform === u.id
                  const can = own || !u.price || canPay(game, u.price)
                  return (
                    <button
                      key={u.id}
                      aria-pressed={active}
                      disabled={!can}
                      onClick={() => {
                        if (!own && !act().buyWardrobe(key)) return
                        act().setUniform(u.id)
                      }}
                      className={cx(tile, 'disabled:opacity-60', active ? picked : idle)}
                    >
                      <span className="flex">
                        {PROFESSION_ORDER.map((p, i) => (
                          <FigureThumb key={p} className="-mx-2.5" size={62} style={styleFor({ profession: p, skin: i, hair: i, hairStyle: [2, 0, 3, 4][i], accessory: 0 }, u.id)} />
                        ))}
                      </span>
                      <span className="text-[11.5px] font-bold">{u.name}</span>
                      {active ? <span className="text-[11px] font-extrabold text-skog">I bruk</span> : own ? <span className="text-[11px] font-bold text-blekk-3">Ta på</span> : u.price && <PriceLine price={u.price} className="text-[11px]" />}
                    </button>
                  )
                })}
              </div>
            </>
          )}
        </div>

        <div className="shrink-0 border-t border-blekk/[0.07] px-3 pt-2.5 pb-3 pb-safe">
          {item?.price ? (
            <div className="flex items-center gap-2">
              <div className="min-w-0 flex-1 text-[12.5px] leading-tight">
                <b className="block truncate">{item.name}</b>
                <span className={affordable ? 'text-blekk-3' : 'font-bold text-fare'}>{affordable ? 'Du prøver den nå' : 'Du har ikke råd ennå'}</span>
              </div>
              <button className="knapp knapp-lys !px-3 !py-2.5 !text-[13px]" onClick={() => setDraft((d) => ({ ...d, wear: ownsWardrobe(game, wardrobeKey('plagg', d.wear)) ? d.wear : saved.wear, extra: ownsWardrobe(game, wardrobeKey('pynt', d.extra)) ? d.extra : saved.extra }))}>
                Ta av
              </button>
              <button className={cx('knapp !px-3.5 !py-2.5 !text-[13px]', item.price.kaffekopper ? 'knapp-rav' : 'knapp-primar')} disabled={!affordable} onClick={() => act().buyWardrobe(trying!)}>
                Kjøp <PriceLine price={item.price} className="[&_svg]:text-krem/85" />
              </button>
            </div>
          ) : (
            <button className="knapp knapp-primar w-full !py-3" disabled={!nameOk} onClick={done}>
              {!nameOk ? 'Skriv et navn først' : first ? 'Dette er meg' : 'Ferdig'}
            </button>
          )}
        </div>
      </div>
    </div>,
    document.body,
  )
}
