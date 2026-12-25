import { CLOTH_COLORS, DEFAULT_LOOK, TROUSER_COLORS, WEAR_BY_ID } from '@/data/wardrobe'
import type { PlayerLook } from '@/types'
import type { FigureStyle } from './character'
import { HAIR_COLORS, HAIR_STYLE, SCARF_COLORS, SKIN_TONES } from './palette'

const at = <T,>(list: T[], i: number): T => list[((i % list.length) + list.length) % list.length]

/** Spilleren slik den ser ut overalt: på kartet, i rommene og i speilet. */
export function playerStyle(look: PlayerLook | null): FigureStyle {
  const l = look ?? DEFAULT_LOOK
  const wear = WEAR_BY_ID[l.wear] ?? WEAR_BY_ID[DEFAULT_LOOK.wear]
  return {
    top: wear.fixed?.top ?? at(CLOTH_COLORS, l.color),
    trousers: wear.fixed?.trousers ?? at(TROUSER_COLORS, l.trousers),
    inner: wear.fixed?.inner ?? '#F4EEE2',
    skin: at(SKIN_TONES, l.skin),
    hair: at(l.hairStyle === HAIR_STYLE.hijab ? SCARF_COLORS : HAIR_COLORS, l.hair),
    hairStyle: l.hairStyle,
    accessory: l.glasses === 2 ? 3 : l.glasses,
    beard: l.beard,
    extra: l.extra,
    garment: wear.garb === 'tunika' ? undefined : wear.garb,
    pattern: wear.pattern,
    patternColor: wear.patternColor,
    staff: false,
    shoes: '#F4F1EA',
  }
}
