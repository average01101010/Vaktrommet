import { STORIES, STORY_ORDER } from '@/data/stories'
import { chapterWishMet } from '@/engine/home'
import { storyPhase, waitsFor } from '@/engine/rooms'
import { gameMinutesToRealMs } from '@/engine/time'
import { cx, fmtDuration } from '@/lib/format'
import { useGameState } from '@/store/selectors'
import type { StoryId } from '@/types'
import { Icon } from '../ui/Icon'

/** Hva hovedpersonen gjør mens man venter på neste kapittel. */
const MEANWHILE: Record<StoryId, string[]> = {
  astrid: ['pakker ut og hilser på fjorden', 'strikker i gyngestolen', 'steller pelargonien', 'nynner på en vals'],
  halvard: ['står opp klokka ett, tre og fem', 'fører logg over parkeringsplassen', 'koker kaffe til to', 'leser høyt fra loggboka'],
  grete: ['måler gardinene', 'legger opp uniformer', 'sover godt, med ansiktet mot veggen', 'ler av noe Astrid sa i 1954'],
}

/** Hovedpersonene øverst på avdelingen: hvem vil deg noe akkurat nå? */
export function StoryCard({ onOpen, className }: { onOpen: (room: number) => void; className?: string }) {
  const game = useGameState()
  return (
    <>
      {STORY_ORDER.map((id) => {
        const def = STORIES[id]
        const phase = storyPhase(game, id)
        const progress = game.stories[id]
        if (phase === 'ferdig' || !game.residents.some((r) => r.story === id)) return null

        const [sub, obj] = def.pronoun
        const Sub = sub === 'han' ? 'Han' : 'Hun'
        if (phase === 'venter') {
          const gate = waitsFor(game, id)
          return (
            <button
              key={id}
              onClick={() => onOpen(def.room)}
              className={cx('kort flex w-full items-center gap-2.5 px-3.5 py-2.5 text-left', className)}
            >
              <Icon name="hjerte" size={16} className="shrink-0 text-[#C2566A]" />
              <span className="min-w-0 flex-1 text-[13px] leading-snug">
                <b>{def.name}</b> {MEANWHILE[id][progress.chapter - 1] ?? 'har det fint'}.
              </span>
              <span className="shrink-0 font-mono text-[11px] font-bold text-blekk-3">{gate ? `venter på ${STORIES[gate].name}` : fmtDuration(gameMinutesToRealMs(progress.readyAt - game.minute))}</span>
            </button>
          )
        }

        const chapter = def.chapters[progress.chapter]
        const ready = phase === 'onske' && chapterWishMet(game, id)
        return (
          <section key={id} aria-label={`${def.name}: ${chapter.title}`} className={cx('kort relative animate-inn overflow-hidden border-[#C2566A]/20 bg-gradient-to-br from-[#FBE9E4] to-papir p-4', className)}>
            <div className="etikett text-[#C2566A]">{progress.chapter === 0 && phase === 'ny' ? `${Sub} flytter inn i dag` : chapter.title}</div>
            <h2 className="mt-0.5 text-[18px] leading-tight font-extrabold tracking-tight">
              {phase === 'ny' ? (progress.chapter === 0 ? `Ta imot ${def.name}` : `${def.name} vil fortelle deg noe`) : ready ? `${def.name} venter på å få se` : chapter.wishText}
            </h2>
            <p className="mt-1 text-[13px] leading-snug text-blekk-2">
              {phase === 'ny' ? (progress.chapter === 0 ? `${def.name}, ${def.age}. ${def.about}` : `${Sub} sitter på rom ${def.room}.`) : ready ? `Rommet er slik ${sub} ønsket seg.` : chapter.hint}
            </p>
            <button className="knapp knapp-primar mt-3 w-full !py-2.5" onClick={() => onOpen(def.room)}>
              {phase === 'ny' ? (progress.chapter === 0 ? `Møt ${obj} på rommet` : `Gå til ${obj}`) : ready ? `Vis ${obj} rommet` : 'Innred rommet'} <Icon name="pil" size={15} />
            </button>
          </section>
        )
      })}
    </>
  )
}
