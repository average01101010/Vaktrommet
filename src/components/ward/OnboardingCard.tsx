import { BALANCE, SHIFT_ORDER, SHIFTS } from '@/data/balance'
import { modifiersFor, slotsFor } from '@/engine/modifiers'
import { ONBOARDING_STEPS, onboardingProgress, onboardingVisible } from '@/engine/actions'
import { gameMinutesToRealMs, minutesLeftInShift } from '@/engine/time'
import { cx, fmtDuration } from '@/lib/format'
import { useGame } from '@/store/gameStore'
import { useGameState } from '@/store/selectors'
import type { OnboardingStep } from '@/types'
import type { TabId } from '../layout/BottomNav'
import { Icon, type IconName } from '../ui/Icon'

/** Hvor et steg tar spilleren: en annen fane, eller et sted lenger ned på Avdelingen. */
export type OnboardingTarget = { tab: TabId } | { scrollTo: 'korktavla' | 'vaktrapport' }

const STEPS: Record<OnboardingStep, { title: string; hint: string; icon: IconName; target: OnboardingTarget }> = {
  filledShift: {
    title: 'Sett opp turnusen',
    hint: 'Dra et ID-kort inn på en vaktplass.',
    icon: 'turnus',
    target: { tab: 'turnus' },
  },
  resolvedDilemma: {
    title: 'Ta en lapp på korktavla',
    hint: 'Vaktrommet venter på en beslutning fra deg.',
    icon: 'tavle',
    target: { scrollTo: 'korktavla' },
  },
  trainedOrUpgraded: {
    title: 'Løft fagmiljøet',
    hint: 'Kjøp en oppgradering, eller send en ansatt på kurs.',
    icon: 'kurs',
    target: { tab: 'utstyr' },
  },
  claimedReport: {
    title: 'Signer vaktrapporten',
    hint: 'Rapporten kommer når vakta er ferdig.',
    icon: 'hake',
    target: { scrollTo: 'vaktrapport' },
  },
}

/**
 * Oppstart på vaktrommet: fire steg som viser hele kjerne-loopen, ett om
 * gangen. De hukes av når spilleren faktisk gjør tingene, og et trykk tar en dit.
 */
export function OnboardingCard({ onNavigate, className }: { onNavigate: (target: OnboardingTarget) => void; className?: string }) {
  const game = useGameState()
  const claim = useGame((s) => s.claimOnboardingReward)
  const dismiss = useGame((s) => s.dismissOnboarding)
  if (!onboardingVisible(game)) return null

  const done = onboardingProgress(game)
  const total = ONBOARDING_STEPS.length
  const complete = done === total
  const report = game.shift.last
  const reward = BALANCE.onboardingReward
  // Første vakt med en ledig plass – det er dit steg 1 peker.
  const slots = slotsFor(modifiersFor(game))
  const openShift = SHIFT_ORDER.find((sh) => game.roster[sh].slice(0, slots).includes(null))
  // Ett steg om gangen: det første som ikke er gjort.
  const current = ONBOARDING_STEPS.find((k) => !game.onboarding[k]) ?? 'claimedReport'
  // Rapporten finnes ikke før første vakt er ferdig – si når den kommer.
  const hint =
    current === 'claimedReport' && !report
      ? `Kommer om ca. ${fmtDuration(gameMinutesToRealMs(minutesLeftInShift(game.minute)))}, når vakta er ferdig.`
      : current === 'filledShift' && openShift
        ? `Dra et ID-kort inn på en ledig plass. ${SHIFTS[openShift].name} mangler folk.`
        : STEPS[current].hint

  return (
    <section
      aria-label="Første vakt som avdelingsleder"
      className={cx('kort relative animate-inn overflow-hidden border-rav/25 bg-gradient-to-b from-rav-soft/60 to-papir p-3.5', className)}
    >
      <button
        onClick={dismiss}
        className="absolute top-2.5 right-3 text-[11px] font-bold text-blekk-3 underline-offset-2 hover:text-blekk hover:underline"
      >
        Hopp over
      </button>
      <div className="flex items-center gap-2 pr-16">
        <h2 className="text-[13px] leading-tight font-extrabold text-rav-2">Første vakt</h2>
        <span className="flex gap-1" role="img" aria-label={`${done} av ${total} steg fullført`}>
          {ONBOARDING_STEPS.map((k) => (
            <span key={k} className={cx('h-1.5 w-5 rounded-full', game.onboarding[k] ? 'bg-skog' : k === current ? 'bg-rav' : 'bg-blekk/12')} />
          ))}
        </span>
      </div>

      {complete ? (
        <div className="mt-3 animate-inn text-center">
          <p className="text-[13px] leading-snug text-blekk-2">Turnus, beslutninger, fagutvikling og rapport – du har vært innom hele vakta.</p>
          <button className="knapp knapp-rav mt-2.5 w-full !py-2.5 !text-[14px]" onClick={claim}>
            <Icon name="stjerner" size={16} /> Hent velkomstbonus (+{reward.kaffekopper} Kaffekopper)
          </button>
          <p className="mt-1 font-mono text-[11px] font-semibold text-blekk-3">+ {reward.budget} kr til budsjettet</p>
        </div>
      ) : (
        <button
          onClick={() => onNavigate(STEPS[current].target)}
          className="mt-2.5 flex w-full items-center gap-3 rounded-2xl border border-blekk/10 bg-papir px-3 py-2.5 text-left transition-all hover:border-rav/40 hover:shadow-kort"
        >
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-rav text-white">
            <Icon name={STEPS[current].icon} size={17} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[14.5px] leading-tight font-extrabold">{STEPS[current].title}</span>
            <span className="mt-0.5 block text-[12.5px] leading-snug text-blekk-2">{hint}</span>
          </span>
          <Icon name="pil" size={15} className="shrink-0 text-blekk/30" />
        </button>
      )}
    </section>
  )
}
