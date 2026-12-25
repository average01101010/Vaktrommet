import { useState } from 'react'
import type { StoryChapter } from '@/data/stories'
import { FURNI } from '@/furni/catalog'
import type { Reward } from '@/types'
import { cx } from '@/lib/format'
import { Icon } from '../ui/Icon'
import { RewardLine } from '../ui/RewardLine'
import { thumbURL } from './furni/thumb'

interface StoryTalkProps {
  name: string
  chapter: StoryChapter
  kind: 'intro' | 'reaksjon'
  reward: Reward | null
  onDone: () => void
  /** Finnes når samtalen kan utsettes. */
  onLater?: () => void
}

/** Ting som pakkes ut eller blir gitt bort. */
function Things({ items }: { items: Record<string, number> }) {
  return (
    <div className="flex gap-2">
      {Object.keys(items).map((id) => (
        <div key={id} className="flex items-center gap-2 rounded-2xl bg-blekk/[0.05] py-1.5 pr-3.5 pl-1.5">
          <img src={thumbURL(FURNI[id])} alt="" className="h-12 w-12" />
          <span className="text-[12.5px] leading-tight font-extrabold">{FURNI[id].name}</span>
        </div>
      ))}
    </div>
  )
}

/**
 * En samtale med en hovedperson, avsnitt for avsnitt. Etter at rommet er vist
 * fram, ender den med det som skrives i minneboka.
 */
export function StoryTalk({ name, chapter, kind, reward, onDone, onLater }: StoryTalkProps) {
  const lines = kind === 'intro' ? chapter.intro : chapter.reaction
  const [line, setLine] = useState(0)
  const atMemory = kind === 'reaksjon' && line >= lines.length
  const lastLine = kind === 'intro' && line === lines.length - 1

  return (
    <div className="flex h-[21.5rem] shrink-0 flex-col overflow-y-auto border-t border-blekk/10 bg-papir px-5 pt-4 pb-4 pb-safe shadow-loft lg:h-auto lg:w-[390px] lg:justify-center lg:border-t-0 lg:border-l lg:px-7">
      {atMemory ? (
        <div className="flex flex-1 animate-inn flex-col lg:flex-none">
          <div className="etikett text-[#C2566A]">{name}s minnebok</div>
          <h2 className="mt-0.5 hand text-[30px] leading-tight font-bold">{chapter.memory.title}</h2>
          <p className="mt-1.5 text-[14.5px] leading-relaxed text-blekk-2">{chapter.memory.text}</p>
          {chapter.gifts && (
            <div className="mt-3">
              <div className="mb-1.5 text-[12px] font-bold text-blekk-3">Du får av {name}</div>
              <Things items={chapter.gifts} />
            </div>
          )}
          {reward && <RewardLine reward={reward} className="mt-3 !text-[13px]" />}
          <button className="knapp knapp-primar mt-auto w-full !py-3 lg:mt-4" onClick={onDone}>
            Legg i minneboka
          </button>
        </div>
      ) : (
        <>
          <div className="etikett text-[#C2566A]">{chapter.title}</div>
          <p key={line} className="mt-1.5 min-h-[5.4em] animate-inn text-[16px] leading-relaxed text-blekk lg:min-h-[8em]">
            {lines[line]}
          </p>
          {lastLine && chapter.brings && (
            <div className="mt-1 mb-1 animate-inn">
              <Things items={chapter.brings} />
            </div>
          )}
          <div className="mt-auto flex items-center gap-3 pt-3 lg:mt-3">
            <div className="flex gap-1.5" aria-hidden="true">
              {lines.map((_, i) => (
                <span key={i} className={cx('h-1.5 w-1.5 rounded-full', i <= line ? 'bg-[#C2566A]' : 'bg-blekk/15')} />
              ))}
            </div>
            {onLater && (
              <button className="ml-auto text-[12.5px] font-bold text-blekk-3" onClick={onLater}>
                Senere
              </button>
            )}
            <button className={cx('knapp knapp-primar !px-5 !py-2.5', !onLater && 'ml-auto')} onClick={() => (lastLine ? onDone() : setLine(line + 1))}>
              {lastLine ? 'Jeg ordner det' : 'Videre'} <Icon name="pil" size={14} />
            </button>
          </div>
        </>
      )}
    </div>
  )
}
