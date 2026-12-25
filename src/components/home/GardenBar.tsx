import { HOUSE_BY_ID } from '@/data/house'
import { houseStatus } from '@/engine/actions'
import { cx, fmtCompact, fmtDuration } from '@/lib/format'
import { useGame } from '@/store/gameStore'
import { useGameState } from '@/store/selectors'
import { Amount } from '../ui/bits'
import { Icon } from '../ui/Icon'
import { nextInGarden } from '../ward/plan/gardenPlan'

/** Linja nederst på kartet når man er i hagen: hva som kommer nå, og hva det koster. */
export function GardenBar({ onClose }: { onClose: () => void }) {
  const game = useGameState()
  const build = useGame((s) => s.buildHouse)
  const def = HOUSE_BY_ID.hage
  const st = houseStatus(game, def)
  const ready = st.affordable && !st.locked
  return (
    <div className="absolute inset-x-2.5 bottom-7 z-10 animate-inn rounded-2xl bg-papir/96 p-2.5 pl-3.5 shadow-loft backdrop-blur" role="region" aria-label="Hagen">
      <div className="flex items-center gap-2.5">
        <div className="min-w-0 flex-1">
          <div className="text-[11px] leading-tight font-bold text-blekk-3">{st.level === 0 ? 'Hagen er helt ny. Sett ut' : 'Neste i hagen'}</div>
          <div className="text-[14.5px] leading-tight font-extrabold">{nextInGarden(st.level)}</div>
          <div className="mt-0.5 text-[11px] leading-tight font-bold text-skog">{st.locked ?? '+2 % budsjett, for alltid'}</div>
        </div>
        <button className={cx('knapp shrink-0 !px-3.5 !py-2.5', ready ? 'knapp-primar' : 'knapp-flat')} disabled={!ready} onClick={() => build('hage')}>
          {st.locked ? (
            <Icon name="las" size={15} />
          ) : (
            <span className="flex flex-col items-center leading-tight">
              <Amount kind={def.currency} className={ready ? '[&_svg]:text-krem/80' : ''}>
                {fmtCompact(st.cost)}
              </Amount>
              {!ready && <span className="text-[10px] font-bold">om ca. {fmtDuration(st.waitMs)}</span>}
            </span>
          )}
        </button>
        <button onClick={onClose} aria-label="Tilbake til huset" className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-blekk/[0.06] text-blekk-2">
          <Icon name="kryss" size={15} />
        </button>
      </div>
    </div>
  )
}
