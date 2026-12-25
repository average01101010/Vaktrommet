import { useMemo, useState } from 'react'
import { BALANCE, RARITY } from '@/data/balance'
import { BANNER_ORDER, BANNERS } from '@/data/economy'
import { PROFESSIONS, SKILLS, TRAITS } from '@/data/professions'
import { applicantCost, applicantsFor, applicantsUntil } from '@/engine/actions'
import { gameMinutesToRealMs } from '@/engine/time'
import { cx, fmtDuration, fmtInt } from '@/lib/format'
import { useGame } from '@/store/gameStore'
import { useGameState } from '@/store/selectors'
import type { BannerId, StaffId, StaffMember } from '@/types'
import { Amount, Chip, CupPrice } from '../ui/bits'
import { Icon } from '../ui/Icon'
import { Sheet } from '../ui/Sheet'
import { Avatar } from './Avatar'
import { IdCard, topSkills } from './IdCard'

const RARITY_TONE: Record<string, string> = {
  vanlig: 'bg-blekk/[0.07] text-blekk-2',
  erfaren: 'bg-petrol-soft text-petrol',
  spesialist: 'bg-rav-soft text-rav-2',
  ildsjel: 'bg-[#FBE9B8] text-[#8A6410]',
}

/** Én søker: hvem det er, hva vedkommende kan, og hva det koster. */
function Applicant({ staff, price, cups, disabled, onHire }: { staff: StaffMember; price: number; cups: boolean; disabled: boolean; onHire: () => void }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl bg-papir/80 p-2.5">
      <Avatar avatar={staff.avatar} profession={staff.profession} className="h-14 w-14 shrink-0 rounded-xl" />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <span className="truncate text-[14px] font-extrabold">{staff.name}</span>
          <span className={cx('shrink-0 rounded-full px-2 py-0.5 text-[10.5px] font-extrabold', RARITY_TONE[staff.rarity])}>{RARITY[staff.rarity].name}</span>
        </div>
        <div className="text-[12px] text-blekk-2">{PROFESSIONS[staff.profession].name}</div>
        <div className="mt-0.5 truncate text-[12px] font-bold text-blekk-2">
          {topSkills(staff, 3)
            .map((s) => `${SKILLS[s].name} ${staff.skills[s]}`)
            .join(' · ')}
        </div>
        {staff.trait && <div className="truncate text-[11.5px] text-blekk-3">{TRAITS[staff.trait].name}</div>}
      </div>
      <button className={cx('knapp shrink-0 flex-col !gap-0.5 !px-3 !py-2 !text-[12.5px]', cups ? 'knapp-rav' : 'knapp-primar')} disabled={disabled} onClick={onHire}>
        Ansett
        {cups ? (
          <CupPrice cups={price} size={12} className="text-[11.5px]" />
        ) : (
          <Amount kind="budget" size={12} className="text-[11.5px] [&_svg]:text-krem/85">
            {fmtInt(price)}
          </Amount>
        )}
      </button>
    </div>
  )
}

export function RecruitPanel({ onOpenStaff }: { onOpenStaff: (id: StaffId) => void }) {
  const game = useGameState()
  const [hiredId, setHiredId] = useState<StaffId | null>(null)
  const { recruit, refreshApplicants } = useGame.getState()
  const full = game.staffOrder.length >= BALANCE.staffCap
  const until = applicantsUntil(game)
  const lists = useMemo(
    () => Object.fromEntries(BANNER_ORDER.map((id) => [id, applicantsFor(game, id)])) as Record<BannerId, StaffMember[]>,
    [game.createdAt, until, game.monetization.recruiting.rounds],
  )
  const hired = hiredId ? game.staff[hiredId] : null

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3 px-0.5">
        <p className="text-[13px] text-blekk-2">Se hvem som har søkt, og velg den dere trenger. Nye søkere om {fmtDuration(gameMinutesToRealMs(until - game.minute))}.</p>
        <Chip tone={full ? 'bad' : 'neutral'} className="shrink-0 font-mono">
          <Icon name="folk" size={12} /> {game.staffOrder.length}/{BALANCE.staffCap}
        </Chip>
      </div>
      {full && <p className="rounded-xl bg-fare-soft px-3 py-2 text-[12.5px] font-bold text-fare">Staben er full. Avslutt et arbeidsforhold før du ansetter flere.</p>}

      <div className="grid gap-3 lg:grid-cols-2">
        {BANNER_ORDER.map((id) => {
          const b = BANNERS[id]
          const cups = b.currency === 'kaffekopper'
          return (
            <section
              key={id}
              aria-label={b.name}
              className={cx('rounded-[1.1rem] border p-3.5 shadow-kort', cups ? 'border-rav/30 bg-gradient-to-br from-[#FFF6EA] to-rav-soft' : 'border-blekk/[0.07] bg-krem')}
            >
              <div className="flex items-start justify-between gap-3 px-0.5">
                <div>
                  <h3 className="text-[17px] leading-tight font-extrabold tracking-tight">{b.name}</h3>
                  <p className="mt-0.5 text-[12.5px] text-blekk-2">{b.blurb}</p>
                </div>
                <button className="shrink-0 rounded-full bg-papir px-2.5 py-1.5 text-[11.5px] font-bold text-blekk-2" onClick={() => void refreshApplicants(id)}>
                  Nye nå <span className="text-rav-2">· reklame</span>
                </button>
              </div>
              <div className="mt-2.5 space-y-2">
                {lists[id].map((a, i) => {
                  const price = applicantCost(game, id, a.rarity)
                  return (
                    <Applicant
                      key={`${a.badgeNo}-${i}`}
                      staff={a}
                      price={price}
                      cups={cups}
                      disabled={full || game.resources[b.currency] < price}
                      onHire={() => setHiredId(recruit(id, i))}
                    />
                  )
                })}
              </div>
            </section>
          )
        })}
      </div>

      <Sheet open={Boolean(hired)} onClose={() => setHiredId(null)} title="Ny kollega!">
        {hired && (
          <div className="flex flex-col items-center">
            <p className="mb-2 text-center text-[13px] text-blekk-2">Kontrakten er signert og nøkkelkortet laminert.</p>
            <div className="w-48 animate-pop">
              <div className="origin-top animate-sving">
                <IdCard staff={hired} />
              </div>
            </div>
            <div className="mt-5 grid w-full grid-cols-2 gap-2">
              <button className="knapp knapp-primar" onClick={() => setHiredId(null)}>
                Velkommen
              </button>
              <button
                className="knapp knapp-lys"
                onClick={() => {
                  const id = hired.id
                  setHiredId(null)
                  onOpenStaff(id)
                }}
              >
                Se detaljer
              </button>
            </div>
          </div>
        )}
      </Sheet>
    </div>
  )
}
