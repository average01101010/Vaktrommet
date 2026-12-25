import { useMemo, useState } from 'react'
import { BALANCE, SHIFTS, TIERS } from '@/data/balance'
import { WARD_TYPE_ORDER, WARD_TYPES } from '@/data/wards'
import { avvikCloseCost, calmStart, canRotate, onboardingVisible } from '@/engine/actions'
import { avvikCheckStatus } from '@/engine/avvik'
import { DILEMMA_BY_ID } from '@/data/dilemmas'
import { STORIES, STORY_ORDER } from '@/data/stories'
import { chapterWishMet } from '@/engine/home'
import { storyPhase } from '@/engine/rooms'
import { SYNERGY_BY_ID } from '@/data/synergies'
import { tierProgress } from '@/engine/modifiers'
import { dayNumber, formatClock, minutesLeftInShift, gameMinutesToRealMs, shiftProgress, getTimeInfo, weekdayName } from '@/engine/time'
import { cx, fmtCompact, fmtDuration, fmtInt, fmtPct } from '@/lib/format'
import { useGame } from '@/store/gameStore'
import { useCurrentShift, useGameState, useLiveMinute, useShiftEvaluation } from '@/store/selectors'
import type { GameEvent, ShiftId } from '@/types'
import { Chip, Meter, SectionTitle } from '../ui/bits'
import { Icon, type IconName } from '../ui/Icon'
import { CorkBoard } from './CorkBoard'
import { MorgenkaffeCard, RivalCard, ThanksPanel } from './Retention'
import { ResidentsPanel } from './ResidentsPanel'
import type { TabId } from '../layout/BottomNav'
import { AvvikSheet } from './AvvikSheet'
import { OnboardingCard, type OnboardingTarget } from './OnboardingCard'
import { RotationSheet } from './RotationSheet'
import type { AgentInput } from './scene/agents'
import type { SceneNote } from './scene/layout'
import { WardScene } from './WardScene'
import { WardMap } from './WardMap'
import { RoomSheet } from './RoomSheet'
import { RoomStudio } from './RoomStudio'
import { StoryCard } from './StoryCard'
import { careTaskIn, catWaiting, roomWishIn } from '@/engine/care'
import type { CareTask } from '@/types'
import { CareStudio } from '../home/CareStudio'
import { CatCard, CatSheet } from '../home/CatSheet'
import { GiftSheet } from '../home/GiftSheet'
import { HomeDock } from '../home/HomeDock'
import { GardenBar } from '../home/GardenBar'
import { MeStudio } from '../home/MeStudio'
import type { BubbleKind } from './scene/careIcons'
import { playerStyle } from './scene/playerStyle'
import { bedRoomId } from './plan/floorPlan'
import type { PlanRoom } from './plan/floorPlan'

const SHIFT_ICON: Record<ShiftId, IconName> = { dag: 'sol', aften: 'kveld', natt: 'mane' }

const EVENT_STYLE: Record<GameEvent['kind'], { icon: IconName; tone: string }> = {
  syk: { icon: 'puls', tone: 'text-fare bg-fare-soft' },
  fravaer: { icon: 'klokke', tone: 'text-rav-2 bg-rav-soft' },
  vikar: { icon: 'bruker', tone: 'text-petrol bg-petrol-soft' },
  avvik: { icon: 'hake', tone: 'text-skog bg-skog-soft' },
  paaroerende: { icon: 'folk', tone: 'text-petrol bg-petrol-soft' },
  frisk: { icon: 'hake', tone: 'text-skog bg-skog-soft' },
  kurs: { icon: 'kurs', tone: 'text-petrol bg-petrol-soft' },
  nivaa: { icon: 'stjerner', tone: 'text-rav-2 bg-rav-soft' },
  avdeling: { icon: 'pokal', tone: 'text-rav-2 bg-rav-soft' },
  beboer: { icon: 'bytt', tone: 'text-petrol bg-petrol-soft' },
  oppdagelse: { icon: 'stjerner', tone: 'text-skog bg-skog-soft' },
  takk: { icon: 'hjerte', tone: 'text-[#C2566A] bg-[#F8E1E5]' },
}

export function WardTab({ onGoToRoster, onNavigate }: { onGoToRoster: () => void; onNavigate: (tab: TabId) => void }) {
  // Oppstartssjekklista: en annen fane, eller et sted lenger ned på siden.
  const goTo = (target: OnboardingTarget) => {
    if ('tab' in target) onNavigate(target.tab)
    else document.getElementById(target.scrollTo)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }
  const game = useGameState()
  const shift = useCurrentShift()
  const ev = useShiftEvaluation(shift)
  const tp = tierProgress(game)
  const live = useLiveMinute()
  const [showRotation, setShowRotation] = useState(false)
  const [showAvvik, setShowAvvik] = useState(false)
  // Kartet over hele avdelingen er utgangspunktet; vaktrommet er nærbildet.
  const [view, setView] = useState<'kart' | 'vaktrom'>('kart')
  /** Romnummeret som innredes akkurat nå. */
  const [studio, setStudio] = useState<number | null>(null)
  const [room, setRoom] = useState<PlanRoom | null>(null)
  const [followed, setFollowed] = useState<string | null>(null)
  /** Den lille stunden man er i gang med. */
  const [care, setCare] = useState<CareTask | null>(null)
  /** Spilleren holder på med hagen: kartet viser den, og linja nederst lar en bygge videre. */
  const [garden, setGarden] = useState(false)
  const [overlay, setOverlay] = useState<'meg' | 'gave' | 'katt' | null>(null)
  // Et trykk på et rom der noen vil ha en stund, går rett dit. Hovedpersonens hjerte går foran.
  const openRoom = (r: PlanRoom) => {
    if (r.bed && heartRooms.includes(r.bed)) return setStudio(r.bed)
    const task = r.bed ? careTaskIn(game, r.bed) : null
    if (task) setCare(task)
    else if (r.bed && roomWishIn(game, r.bed)) setStudio(r.bed)
    else setRoom(r)
  }
  /** Den første stunden: bare huset og Astrid. */
  const calm = calmStart(game)
  const learning = onboardingVisible(game)
  const skipCalm = useGame((s) => s.skipCalmStart)
  const openStatus = avvikCheckStatus(game.ward.openAvvik)
  const closeCost = avvikCloseCost(game)
  const fagboker = WARD_TYPE_ORDER.filter((id) => (game.prestige.fagboker[id] ?? 0) > 0)

  const crew: AgentInput[] = useMemo(
    () =>
      ev.present.map((id) => {
        const s = game.staff[id]
        return { id, profession: s.profession, ...s.avatar, stress: s.stress, energy: s.energy }
      }),
    [ev.present, game.staff],
  )

  // Lappene på korktavla i rommet har samme farge som i grensesnittet.
  const notes: SceneNote[] = useMemo(
    () =>
      game.dilemmas.active.map((a) => ({
        color: DILEMMA_BY_ID[a.defId]?.color ?? 'gul',
        // Rød kant bare på utsatte saker som har kommet tilbake – ikke på neste steg i en historie.
        followUp: Boolean(a.followUpOf) && !DILEMMA_BY_ID[a.defId]?.chain,
      })),
    [game.dilemmas.active],
  )

  const mapResidents = useMemo(
    () => game.residents.map((r) => ({ id: r.id, name: r.name, room: r.room, profile: r.profile, story: r.story })),
    [game.residents],
  )
  const staffNames = useMemo(() => Object.fromEntries(ev.present.map((id) => [id, game.staff[id].name])), [ev.present, game.staff])
  const flaggedRooms = useMemo(
    () => game.dilemmas.active.flatMap((a) => (a.subject ? [a.subject.room] : [])),
    [game.dilemmas.active],
  )
  // Hovedpersoner som har noe å fortelle, eller som venter på å få se rommet.
  const heartRooms = useMemo(
    () => STORY_ORDER.filter((id) => storyPhase(game, id) === 'ny' || chapterWishMet(game, id)).map((id) => STORIES[id].room),
    [game.stories, game.minute, game.home.rooms],
  )
  const careRooms = useMemo(
    () => {
      const at = (id: number) => game.residents.find((r) => r.id === id)?.room
      const out: { room: number; kind: BubbleKind }[] = []
      const add = (room: number | undefined, kind: BubbleKind) => room && !out.some((o) => o.room === room) && out.push({ room, kind })
      for (const t of game.care.tasks) add(at(t.residentId), t.kind)
      if (game.care.wish) add(at(game.care.wish.residentId), 'rom')
      return out
    },
    [game.care.tasks, game.care.wish, game.residents],
  )
  const visitingBed = studio ?? (care ? game.residents.find((r) => r.id === care.residentId)?.room : null) ?? null
  const look = useMemo(
    () => ({
      uniform: game.home.uniform,
      me: playerStyle(game.home.me),
      visiting: visitingBed ? bedRoomId(visitingBed) : null,
      cat: game.home.cat,
      groomed: game.care.groomed,
    }),
    [game.home.uniform, game.home.me, game.home.cat, game.care.groomed, visitingBed],
  )
  const followedName = followed
    ? followed.startsWith('b')
      ? game.residents.find((r) => `b${r.id}` === followed)?.name
      : game.staff[followed.slice(1)]?.name
    : undefined

  const avgStress = ev.present.length
    ? ev.present.reduce((n, id) => n + game.staff[id].stress, 0) / ev.present.length
    : 0
  const bonuses = ev.synergies.filter((s) => s.tone === 'bonus')
  const problems = ev.synergies.filter((s) => s.tone === 'malus')
  const left = gameMinutesToRealMs(minutesLeftInShift(live))

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:items-start">
      {/* Venstre kolonne står fast på brede skjermer, så rommet alltid er synlig. */}
      <div className="min-w-0 space-y-4 lg:sticky lg:top-[4.75rem]">
        {/* ---- Avdelingsvisning ---- */}
        <div className="kort relative overflow-hidden">
          <div
            className={cx(
              'absolute inset-0 transition-colors duration-[3000ms]',
              shift === 'dag' ? 'bg-[#FBF7EE]' : shift === 'aften' ? 'bg-[#F6E8D6]' : 'bg-[#DCDDE6]',
            )}
          />
          {view === 'kart' ? (
            <WardMap
              className="relative aspect-square w-full sm:aspect-[10/8]"
              minute={game.minute}
              lastTickAt={game.lastTickAt}
              wardType={game.wardType}
              beds={ev.beds}
              residents={mapResidents}
              crew={crew}
              staffNames={staffNames}
              coverage={ev.coverage}
              avgStress={avgStress}
              flaggedRooms={flaggedRooms}
              heartRooms={heartRooms}
              care={careRooms}
              look={look}
              onCat={() => setOverlay('katt')}
              rooms={game.home.rooms}
              notes={game.dilemmas.active.length}
              selected={room?.id ?? null}
              followed={followedName ? followed : null}
              onRoom={openRoom}
              onStopFollow={() => setFollowed(null)}
              gardenLevel={game.house.hage}
              gardenOpen={garden}
              onGarden={() => setGarden(true)}
            />
          ) : (
            <WardScene
              className="relative aspect-[10/7] w-full"
              minute={game.minute}
              lastTickAt={game.lastTickAt}
              upgrades={game.upgrades}
              wardType={game.wardType}
              beds={ev.beds}
              trivsel={game.ward.trivsel}
              coverage={ev.coverage}
              avgStress={avgStress}
              thanksActive={ev.thanksBoost}
              uniform={game.home.uniform}
              notes={notes}
              crew={crew}
            />
          )}
          <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between p-2.5 sm:p-3">
            <div className="flex items-center gap-2 rounded-full bg-papir/90 py-1 pr-3 pl-1 shadow-kort backdrop-blur">
              <span
                className={cx(
                  'grid h-7 w-7 place-items-center rounded-full text-white',
                  shift === 'dag' ? 'bg-rav' : shift === 'aften' ? 'bg-[#B4612A]' : 'bg-petrol',
                )}
              >
                <Icon name={SHIFT_ICON[shift]} size={15} />
              </span>
              <span className="text-[12.5px] leading-none font-extrabold">{SHIFTS[shift].name}</span>
              <span className="font-mono text-[12.5px] leading-none font-bold text-blekk-2">{formatClock(live)}</span>
            </div>
            <div className="flex items-center gap-1.5 rounded-full bg-papir/90 py-1.5 pr-3 pl-3 font-mono text-[11px] font-bold text-blekk-2 shadow-kort backdrop-blur">
              {getTimeInfo(live).weekend && <span className="rounded-full bg-rav px-1.5 py-px font-sans text-[10px] font-extrabold text-white">Helg</span>}
              <span className="font-sans font-extrabold text-blekk">{weekdayName(live)}</span> · Døgn {dayNumber(live)}
            </div>
          </div>
          <div className="absolute top-11 left-2.5 flex flex-col items-start gap-1.5 sm:top-12 sm:left-3">
            <div className={cx('flex rounded-full bg-papir/92 p-0.5 text-[11.5px] font-extrabold shadow-kort backdrop-blur', calm && 'hidden')} role="tablist" aria-label="Visning">
              {(['kart', 'vaktrom'] as const).map((id) => (
                <button
                  key={id}
                  role="tab"
                  aria-selected={view === id}
                  onClick={() => setView(id)}
                  className={cx('rounded-full px-2.5 py-1 transition-colors', view === id ? 'bg-skog text-white' : 'text-blekk-2')}
                >
                  {id === 'kart' ? 'Avdelingen' : 'Vaktrommet'}
                </button>
              ))}
            </div>
            {view === 'kart' && followedName && (
              <button
                onClick={() => setFollowed(null)}
                className="flex animate-inn items-center gap-1.5 rounded-full bg-rav py-1 pr-2 pl-2.5 text-[11.5px] font-extrabold text-white shadow-kort"
              >
                Følger {followedName.split(' ')[0]} <Icon name="kryss" size={12} />
              </button>
            )}
          </div>
          {ev.present.length === 0 && (
            <button
              onClick={onGoToRoster}
              className="absolute inset-x-6 bottom-8 animate-inn rounded-2xl bg-fare px-4 py-2.5 text-center text-[13px] font-bold text-white shadow-loft"
            >
              Ingen på vakt! Sett opp {SHIFTS[shift].name.toLowerCase()} i turnusen →
            </button>
          )}
          {view === 'kart' && game.profile.onboarded && !garden && (
            <HomeDock onMe={() => setOverlay('meg')} onGift={() => setOverlay('gave')} onGarden={() => setGarden(true)} />
          )}
          {view === 'kart' && garden && <GardenBar onClose={() => setGarden(false)} />}
          {/* Framdrift i vakta */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center gap-2 bg-gradient-to-t from-papir/95 to-papir/0 px-3 pt-5 pb-2">
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-blekk/10">
              <div className="h-full rounded-full bg-skog transition-[width] duration-1000 ease-linear" style={{ width: `${shiftProgress(live) * 100}%` }} />
            </div>
            <span className="font-mono text-[10.5px] font-bold text-blekk-2">vaktskifte om {fmtDuration(left)}</span>
          </div>
        </div>

        <StoryCard onOpen={setStudio} className="lg:hidden" />
        {catWaiting(game) && <CatCard onOpen={() => setOverlay('katt')} className="lg:hidden" />}
        {!calm && <OnboardingCard onNavigate={goTo} className="lg:hidden" />}
        {calm && <CalmNote onSkip={skipCalm} className="lg:hidden" />}

        {!calm && (
        <>
        {/* ---- Nøkkeltall ---- */}
        <div className="grid grid-cols-4 gap-2">
          <Stat icon="hjerte" label="Trivsel" value={`${Math.round(game.ward.trivsel)}`} unit="%" tone={game.ward.trivsel >= 60 ? 'good' : game.ward.trivsel >= 40 ? 'mid' : 'bad'}>
            <Meter value={game.ward.trivsel} color="#C2566A" height={4} />
          </Stat>
          <Stat icon="folk" label="Dekning" value={`${Math.round(ev.coverage * 100)}`} unit="%" tone={ev.coverage >= 0.9 ? 'good' : ev.coverage >= 0.6 ? 'mid' : 'bad'}>
            <Meter value={Math.min(1, ev.coverage)} max={1} color="#1E4D40" height={4} />
          </Stat>
          <Stat icon="puls" label="Stress" value={`${Math.round(avgStress)}`} tone={avgStress >= 65 ? 'bad' : avgStress >= 40 ? 'mid' : 'good'}>
            <Meter value={avgStress} color={avgStress >= 65 ? '#B4432F' : '#D97736'} height={4} />
          </Stat>
          <Stat
            icon="avvik"
            label="Avvik"
            value={String(game.ward.openAvvik)}
            tone={openStatus === 'ok' ? 'good' : openStatus === 'advarsel' ? 'mid' : 'bad'}
            onClick={() => setShowAvvik(true)}
            ariaLabel={`${game.ward.openAvvik} ulukkede avvik. Lukk avvik eller hold pårørendesamtale`}
          >
            <div className="truncate text-[9.5px] leading-tight font-bold text-blekk-3">ulukkede</div>
            <div
              className={cx(
                'mt-1 flex items-center justify-center gap-0.5 truncate rounded-md px-1 py-[3px] text-[9.5px] leading-none font-extrabold',
                game.ward.openAvvik > 0 ? 'bg-skog text-krem' : 'bg-blekk/[0.06] text-blekk-3',
              )}
            >
              {game.ward.openAvvik > 0 ? (
                <>
                  Lukk <span className="font-mono opacity-80">{fmtInt(closeCost)}</span>
                </>
              ) : (
                'Pårørende'
              )}
            </div>
          </Stat>
        </div>

        {/* ---- Inntjening og synergier ---- */}
        <div className="kort p-3.5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex gap-5">
              <div>
                <div className="etikett">Fagpoeng</div>
                <div className="font-mono text-[17px] font-extrabold text-skog">
                  +{ev.rates.fagpoeng.toFixed(1).replace('.', ',')}
                  <span className="text-[11px] font-semibold text-blekk-3">/t</span>
                </div>
              </div>
              <div>
                <div className="etikett">Budsjett</div>
                <div className="font-mono text-[17px] font-extrabold text-petrol">
                  +{fmtInt(ev.rates.budgetNet)}
                  <span className="text-[11px] font-semibold text-blekk-3"> kr/t</span>
                </div>
              </div>
            </div>
            <button className="knapp knapp-lys !py-2 !text-[12.5px]" onClick={onGoToRoster}>
              <Icon name="turnus" size={15} /> Turnus
            </button>
          </div>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {ev.thanksBoost && (
              <Chip tone="rav" title="Takkekort fra pårørende løfter trivselsmålet">
                <Icon name="hjerte" size={12} filled /> Takkekort +{Math.round(BALANCE.thanksTrivselBoost * 100)} %
              </Chip>
            )}
            {bonuses.map((s) =>
              game.discoveries.synergies.includes(s.id) ? (
                <Chip key={s.id} tone="good" title={s.description}>
                  <Icon name="stjerner" size={12} /> {s.name}
                </Chip>
              ) : (
                <Chip key={s.id} tone="rav" className="animate-puls">
                  <Icon name="stjerner" size={12} /> Ny synergi …
                </Chip>
              ),
            )}
            {problems.map((s) => (
              <Chip key={s.id} tone="bad" title={s.description}>
                <Icon name="avvik" size={12} /> {s.name}
              </Chip>
            ))}
            {ev.synergies.length === 0 && <span className="text-[12px] text-blekk-3">Ingen aktive synergier på denne vakta.</span>}
          </div>
        </div>
        </>
        )}
      </div>

      <div className="min-w-0 space-y-4">
        <StoryCard onOpen={setStudio} className="max-lg:hidden" />
        {catWaiting(game) && <CatCard onOpen={() => setOverlay('katt')} className="max-lg:hidden" />}
        {!calm && <OnboardingCard onNavigate={goTo} className="hidden lg:block" />}
        {calm && <CalmNote onSkip={skipCalm} className="max-lg:hidden" />}

        {!calm && !learning && <MorgenkaffeCard />}

        {!calm && (
        <>

        {/* ---- Korktavle ---- */}
        <div id="korktavla" className="scroll-mt-24">
          <SectionTitle
            right={
              game.dilemmas.active.length > 0 && (
                <span className="text-[11px] font-bold text-rav-2">{game.dilemmas.active.length} venter på deg</span>
              )
            }
          >
            Korktavla
          </SectionTitle>
          <CorkBoard />
        </div>

        {/* Mens man lærer, kommer lappene før kaffen. */}
        {learning && <MorgenkaffeCard />}

        <ThanksPanel />

        <ResidentsPanel />

        <RivalCard compact />

        <div id="vaktrapport" className="scroll-mt-24">
          <ShiftReportCard />
        </div>

        {/* ---- Avdelingsnivå ---- */}
        <div className="kort p-3.5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="etikett">Avdelingsnivå {tp.tier + 1}</div>
              <div className="text-[15px] font-extrabold tracking-tight">{TIERS[tp.tier].name}</div>
            </div>
            <Icon name="pokal" size={22} className="text-rav" />
          </div>
          <p className="mt-0.5 text-[12px] text-blekk-2">{TIERS[tp.tier].tagline}</p>
          {tp.next !== null ? (
            <>
              <Meter className="mt-2.5" value={tp.progress} max={1} color="#D97736" />
              <div className="mt-1 flex justify-between font-mono text-[10.5px] font-semibold text-blekk-3">
                <span>{fmtCompact(game.lifetime.fagpoeng)} Fagpoeng totalt</span>
                <span>
                  {TIERS[tp.tier + 1].name}: {fmtCompact(tp.next)}
                </span>
              </div>
            </>
          ) : (
            <p className="mt-2 text-[12px] font-bold text-skog">Høyeste nivå nådd. Avdelingen er klar til å overleveres.</p>
          )}
          {(game.prestige.rotations > 0 || fagboker.length > 0) && (
            <div className="mt-3 border-t border-blekk/[0.07] pt-2.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <Chip tone="rav" title={`+${Math.round(game.prestige.renomme * BALANCE.renommeFagpoeng * 100)} % Fagpoeng og budsjett`}>
                  <Icon name="stjerner" size={12} /> Renommé <span className="font-mono">{game.prestige.renomme}</span>
                </Chip>
                <Chip>{WARD_TYPES[game.wardType].name}</Chip>
                <Chip className="font-mono">Oppdrag {game.prestige.rotations + 1}</Chip>
              </div>
              {fagboker.map((id) => (
                <div key={id} className="mt-1.5 flex items-center gap-2 text-[11.5px]">
                  <Icon name="kurs" size={13} className="shrink-0 text-petrol" />
                  <span className="min-w-0 flex-1 truncate font-bold">«{WARD_TYPES[id].fagbok.name}»</span>
                  <span className="shrink-0 font-mono text-[10.5px] font-semibold text-blekk-3">
                    nivå {game.prestige.fagboker[id]} · {WARD_TYPES[id].fagbok.effectText}
                  </span>
                </div>
              ))}
            </div>
          )}
          {canRotate(game) && (
            <button className="knapp knapp-rav mt-3 w-full !text-[13px]" onClick={() => setShowRotation(true)}>
              <Icon name="bytt" size={15} /> Overlever avdelingen og ta nytt oppdrag
            </button>
          )}
        </div>
        </>
        )}
        <AvvikSheet open={showAvvik} onClose={() => setShowAvvik(false)} />
      {studio !== null && (
        <RoomStudio
          key={studio}
          bed={studio}
          onClose={() => setStudio(null)}
          onShop={() => {
            setStudio(null)
            onNavigate('tilsyn')
          }}
        />
      )}
      {care && (
        <CareStudio
          key={care.id}
          task={care}
          onClose={() => setCare(null)}
          onNext={setCare}
        />
      )}
      {overlay === 'meg' && <MeStudio onClose={() => setOverlay(null)} />}
      {overlay === 'katt' && <CatSheet onClose={() => setOverlay(null)} />}
      {overlay === 'gave' && <GiftSheet onClose={() => setOverlay(null)} onFurnish={() => { setOverlay(null); setStudio(1) }} onDress={() => setOverlay('meg')} />}
      <RoomSheet
        room={room}
        onClose={() => setRoom(null)}
        onFollow={(key) => {
          setView('kart')
          setFollowed(key)
        }}
        onEnterVaktrom={() => setView('vaktrom')}
        onFurnish={setStudio}
        onOpenAvvik={() => setShowAvvik(true)}
        onNavigate={onNavigate}
      />
      <RotationSheet open={showRotation} onClose={() => setShowRotation(false)} />

        {/* ---- Logg ---- */}
        {!calm && game.events.length > 0 && (
          <div>
            <SectionTitle>Siste nytt</SectionTitle>
            <div className="kort divide-y divide-blekk/[0.06]">
              {game.events.slice(0, 5).map((e) => (
                <div key={e.id} className="flex items-center gap-2.5 px-3 py-2">
                  <span className={cx('grid h-6 w-6 shrink-0 place-items-center rounded-full', EVENT_STYLE[e.kind].tone)}>
                    <Icon name={EVENT_STYLE[e.kind].icon} size={13} />
                  </span>
                  <span className="min-w-0 flex-1 truncate text-[12.5px] font-semibold">{e.text}</span>
                  <span className="shrink-0 font-mono text-[10px] text-blekk-3">
                    d{dayNumber(e.at)} {formatClock(e.at)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

/** Forklarer hvorfor det er så stille, og lar de utålmodige se alt. */
function CalmNote({ onSkip, className }: { onSkip: () => void; className?: string }) {
  return (
    <p className={cx('px-1 text-center text-[12.5px] leading-relaxed text-blekk-3', className)}>
      Avdelingen går av seg selv imens. Resten av jobben får du når Astrid er på plass.{' '}
      <button onClick={onSkip} className="font-bold text-blekk-2 underline underline-offset-2">
        Vis alt nå
      </button>
    </p>
  )
}

function Stat({
  icon,
  label,
  value,
  unit,
  tone,
  children,
  onClick,
  ariaLabel,
}: {
  icon: IconName
  label: string
  value: string
  unit?: string
  tone: 'good' | 'mid' | 'bad'
  children?: React.ReactNode
  /** Gjør kortet klikkbart (åpner et handlingsark). */
  onClick?: () => void
  ariaLabel?: string
}) {
  const color = tone === 'good' ? 'text-skog' : tone === 'mid' ? 'text-rav-2' : 'text-fare'
  const Tag = onClick ? 'button' : 'div'
  return (
    <Tag
      onClick={onClick}
      aria-label={ariaLabel}
      className={cx('kort min-w-0 px-2.5 py-2.5 text-left', onClick && 'transition-transform hover:-translate-y-0.5 active:translate-y-0')}
    >
      <div className="flex items-center gap-1 text-blekk-3">
        <Icon name={icon} size={12} className="hidden shrink-0 min-[400px]:block" />
        <span className="truncate text-[9px] font-bold tracking-wide uppercase">{label}</span>
      </div>
      <div className={cx('mt-0.5 font-mono text-[19px] leading-tight font-extrabold', color)}>
        {value}
        {unit && <span className="text-[11px] font-semibold opacity-70">{unit}</span>}
      </div>
      <div className="mt-1">{children}</div>
    </Tag>
  )
}

/** Rapport fra forrige vakt + rewarded ad for dobbel utbetaling. */
function ShiftReportCard() {
  const last = useGame((s) => s.game.shift.last)
  const doubleLastShift = useGame((s) => s.doubleLastShift)
  const claimShiftReport = useGame((s) => s.claimShiftReport)
  if (!last) {
    return (
      <div className="kort border-dashed p-3.5">
        <div className="etikett">Vaktrapport</div>
        <p className="mt-1 text-[12.5px] text-blekk-2">Rapporten kommer når første vakt er ferdig.</p>
      </div>
    )
  }
  const names = last.synergyIds.map((id) => SYNERGY_BY_ID[id]).filter(Boolean)
  return (
    <div className="kort overflow-hidden">
      <div className="flex items-center justify-between bg-skog px-3.5 py-2 text-krem">
        <div className="flex items-center gap-2">
          <Icon name="tavle" size={16} />
          <span className="text-[13px] font-extrabold">Rapport fra {SHIFTS[last.shift].name.toLowerCase()}</span>
        </div>
        <span className="font-mono text-[10.5px] font-semibold opacity-80">døgn {last.day}</span>
      </div>
      <div className="grid grid-cols-4 divide-x divide-blekk/[0.07] text-center">
        {[
          { label: 'Fagpoeng', value: `+${fmtInt(last.fagpoeng * (last.doubled ? 2 : 1))}`, tone: 'text-skog' },
          { label: 'Budsjett', value: `+${fmtCompact(last.budget * (last.doubled ? 2 : 1))}`, tone: 'text-petrol' },
          { label: 'Dekning', value: fmtPct(last.avgCoverage), tone: 'text-blekk' },
          { label: 'Avvik', value: String(last.avvik), tone: last.avvik > 1 ? 'text-fare' : 'text-blekk' },
        ].map((c) => (
          <div key={c.label} className="px-1 py-2.5">
            <div className={cx('font-mono text-[15px] leading-none font-extrabold', c.tone)}>{c.value}</div>
            <div className="mt-1 text-[9px] font-bold tracking-wide text-blekk-3 uppercase">{c.label}</div>
          </div>
        ))}
      </div>
      {names.length > 0 && (
        <div className="flex flex-wrap gap-1 border-t border-blekk/[0.07] px-3 py-2">
          {names.map((s) => (
            <Chip key={s.id} tone={s.tone === 'bonus' ? 'good' : 'bad'} className="!text-[10.5px]">
              {s.name}
            </Chip>
          ))}
        </div>
      )}
      <div className="space-y-2 border-t border-blekk/[0.07] p-2.5">
        {!last.seen && (
          <button className="knapp knapp-primar w-full !text-[13px]" onClick={() => claimShiftReport()}>
            <Icon name="hake" size={14} /> Signer rapporten
          </button>
        )}
        {last.doubled ? (
          <div className="flex items-center justify-center gap-1.5 rounded-xl bg-skog-soft py-2 text-[12.5px] font-bold text-skog">
            <Icon name="hake" size={14} /> Utbetalingen er doblet
          </div>
        ) : (
          <button className="knapp knapp-rav w-full !text-[13px]" onClick={() => void doubleLastShift()}>
            <Icon name="spill" size={14} filled /> Dobbel vaktutbetaling
            <span className="rounded-full bg-white/20 px-1.5 py-0.5 text-[10px] font-bold">Reklame</span>
          </button>
        )}
      </div>
    </div>
  )
}
