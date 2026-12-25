import { useState } from 'react'
import { UNIFORM_BY_ID, wardrobeItem } from '@/data/wardrobe'
import type { Gift } from '@/engine/care'
import { FURNI } from '@/furni/catalog'
import { FLOOR_BY_ID, WALL_BY_ID, type FloorId, type WallId } from '@/furni/surfaces'
import type { FurniDef } from '@/furni/types'
import { useGame } from '@/store/gameStore'
import { Icon } from '../ui/Icon'
import { Sheet } from '../ui/Sheet'
import { swatchURL } from '../ward/furni/swatch'
import { thumbURL } from '../ward/furni/thumb'

/** Selve pakka. Et rekvisitt, ikke noe man eier. */
const PARCEL: FurniDef = {
  id: 'rekvisitt.pakke',
  name: 'Pakke',
  family: 'gave',
  kind: 'pynt',
  size: [1, 1],
  height: 0.62,
  palette: { paper: '#C2566A', ribbon: '#F6E3B8' },
  parts: [
    { t: 'box', at: [0.08, 0.08, 0], size: [0.54, 0.54, 0.4], color: '$paper' },
    { t: 'box', at: [0.05, 0.05, 0.36], size: [0.6, 0.6, 0.1], color: '$paper', tone: 0.12, bias: 0.01 },
    // Båndet ligger som tynne remser på lokk og sider
    { t: 'box', at: [0.31, 0.62, 0], size: [0.08, 0.006, 0.36], color: '$ribbon', bias: 0.3 },
    { t: 'box', at: [0.62, 0.31, 0], size: [0.006, 0.08, 0.36], color: '$ribbon', bias: 0.3 },
    { t: 'box', at: [0.31, 0.65, 0.36], size: [0.08, 0.006, 0.1], color: '$ribbon', bias: 0.32 },
    { t: 'box', at: [0.65, 0.31, 0.36], size: [0.006, 0.08, 0.1], color: '$ribbon', bias: 0.32 },
    { t: 'box', at: [0.31, 0.05, 0.46], size: [0.08, 0.6, 0.006], color: '$ribbon', bias: 0.33 },
    { t: 'box', at: [0.05, 0.31, 0.46], size: [0.6, 0.08, 0.006], color: '$ribbon', bias: 0.34 },
    { t: 'cyl', at: [0.27, 0.35, 0.47], r: 0.06, r2: 0.11, h: 0.11, lean: [-0.07, 0], color: '$ribbon', bias: 0.4 },
    { t: 'cyl', at: [0.43, 0.35, 0.47], r: 0.06, r2: 0.11, h: 0.11, lean: [0.07, 0], color: '$ribbon', bias: 0.41 },
  ],
}

const nameOf = (g: Gift): string =>
  g.furni ? FURNI[g.furni].name : g.wardrobe ? (wardrobeItem(g.wardrobe)?.name ?? 'Noe fint') : g.surface ? (WALL_BY_ID[g.surface as WallId] ?? FLOOR_BY_ID[g.surface as FloorId]).name : 'Noe fint'

/** En pakke fra beboerne. Man ser hva den koster i hjerter, aldri i penger. */
export function GiftSheet({ onClose, onFurnish, onDress }: { onClose: () => void; onFurnish: () => void; onDress: () => void }) {
  const [gift, setGift] = useState<Gift | null>(null)
  const surface = gift?.surface ? (WALL_BY_ID[gift.surface as WallId] ?? FLOOR_BY_ID[gift.surface as FloorId]) : null
  const uniform = gift?.wardrobe?.startsWith('uniform.') ? UNIFORM_BY_ID[gift.wardrobe.slice(8)] : null
  return (
    <Sheet open onClose={onClose} title={gift ? nameOf(gift) : 'En gave til deg'}>
      {!gift ? (
        <div className="flex flex-col items-center">
          <button className="animate-sving transition-transform active:scale-95" aria-label="Åpne pakka" onClick={() => setGift(useGame.getState().openGift())}>
            <img src={thumbURL(PARCEL)} alt="" className="h-44 w-44" />
          </button>
          <p className="mt-1 text-center text-[13.5px] text-blekk-2">Den sto på vaktrommet, pakket inn i brukt julepapir. Ingen vil si hvem den er fra.</p>
          <button className="knapp knapp-primar mt-4 w-full" onClick={() => setGift(useGame.getState().openGift())}>
            Åpne pakka
          </button>
        </div>
      ) : (
        <div className="flex animate-inn flex-col items-center">
          {gift.furni ? (
            <img src={thumbURL(FURNI[gift.furni])} alt={nameOf(gift)} className="h-44 w-44 animate-pop" />
          ) : surface ? (
            <img src={swatchURL(surface)} alt="" className="h-36 w-36 animate-pop rounded-2xl shadow-kort" />
          ) : (
            <span className="grid h-36 w-36 animate-pop place-items-center rounded-full bg-rav-soft text-rav-2">
              <Icon name="stjerner" size={54} />
            </span>
          )}
          <p className="mt-2 text-center text-[13.5px] text-blekk-2">
            {gift.furni ? 'Den ligger på lageret og kan stå på alle rom.' : gift.surface ? 'Du kan bruke mønsteret i alle rom.' : uniform ? 'Hele avdelingen kan gå i det.' : 'Den henger i garderoben din.'}
          </p>
          <div className="mt-4 grid w-full grid-cols-2 gap-2">
            <button className="knapp knapp-lys" onClick={onClose}>
              Så fint
            </button>
            <button className="knapp knapp-primar" onClick={gift.wardrobe ? onDress : onFurnish}>
              {gift.wardrobe ? 'Åpne garderoben' : 'Finn et sted til den'}
            </button>
          </div>
        </div>
      )}
    </Sheet>
  )
}
