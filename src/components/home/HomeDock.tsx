import { giftProgress, giftsWaiting } from '@/engine/care'
import { cx } from '@/lib/format'
import { useGameState } from '@/store/selectors'
import { Icon } from '../ui/Icon'
import { playerStyle } from '../ward/scene/playerStyle'
import { FigureThumb } from './FigureThumb'

/** Nederst på kartet: deg selv, og hjertene på vei mot neste gave. */
export function HomeDock({ onMe, onGift }: { onMe: () => void; onGift: () => void }) {
  const game = useGameState()
  const waiting = giftsWaiting(game)
  const { have, need } = giftProgress(game)
  return (
    <div className="absolute bottom-8 left-2.5 z-10 flex items-center gap-2">
      <button onClick={onMe} aria-label="Deg selv og garderoben" className="grid h-12 w-12 place-items-center overflow-hidden rounded-full border-[3px] border-papir bg-skog-soft shadow-kort active:scale-95">
        <FigureThumb style={playerStyle(game.home.me)} crop="hode" size={44} />
      </button>
      {waiting > 0 ? (
        <button onClick={onGift} className="flex animate-inn items-center gap-1.5 rounded-full bg-[#C2566A] py-2 pr-3.5 pl-3 text-[12.5px] font-extrabold text-white shadow-kort active:scale-95">
          <Icon name="gave" size={16} /> Åpne gaven
        </button>
      ) : (
        <div className="pointer-events-none flex items-center gap-1.5 rounded-full bg-papir/92 py-1.5 pr-3 pl-2 shadow-kort backdrop-blur" role="img" aria-label={`${have} av ${need} hjerter til neste gave`}>
          <Icon name="hjerte" size={16} filled className="text-[#D9534F]" />
          <span className="block h-1.5 w-14 overflow-hidden rounded-full bg-blekk/10">
            <span className={cx('block h-full rounded-full bg-[#D9534F] transition-[width] duration-700')} style={{ width: `${(have / need) * 100}%` }} />
          </span>
          <Icon name="gave" size={15} className="text-blekk-3" />
        </div>
      )}
    </div>
  )
}
