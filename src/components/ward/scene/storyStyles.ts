import type { StoryId } from '@/types'
import type { FigureStyle } from './character'

/** Hovedpersonene ser like ut overalt: på kartet, i rommet og på miniatyrer. */
export const STORY_STYLES: Record<StoryId, FigureStyle> = {
  astrid: {
    top: '#8E6F8B',
    inner: '#F1E9DA',
    trousers: '#6B6470',
    skin: '#EDC3A2',
    hair: '#D9D6D0',
    hairStyle: 3,
    accessory: 1,
    staff: false,
    garment: 'cardigan',
    shoes: '#7A6652',
    elderly: true,
  },
}
