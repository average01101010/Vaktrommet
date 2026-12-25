import type { CareKind } from '@/types'

/** Ikonene for de små stundene, i 24 × 24. Brukes både på kartet (canvas) og i grensesnittet (SVG). */
export type BubbleKind = CareKind | 'rom'

export const CARE_ICON: Record<BubbleKind, { d: string; fill: string; color: string }> = {
  haar: { d: 'M4 7.5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2V10H4zM6 10v8M9 10v8M12 10v8M15 10v8M18 10v8', fill: 'M4 7.5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2V10H4z', color: '#A85C80' },
  te: { d: 'M5 10h11v5a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4zM16 11h1.6a2.4 2.4 0 0 1 0 4.8H16M8 7c0-1.4 1.2-1.4 1.2-2.8M12 7c0-1.4 1.2-1.4 1.2-2.8', fill: 'M5 10h11v5a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4z', color: '#B9702F' },
  teppe: { d: 'M4 18V8.5M4 14h16v4M20 14c0-3-2-4.6-5-4.6H10V14M6.8 11.6a1.4 1.4 0 1 0 0-.1', fill: 'M10 9.4h5c3 0 5 1.6 5 4.6H10z', color: '#5B7FB0' },
  negler: { d: 'M10 3.5h4V9h-4zM8.5 9h7l1 3v6.5a2 2 0 0 1-2 2h-5a2 2 0 0 1-2-2V12z', fill: 'M7.7 13.4h8.6v5.1a2 2 0 0 1-2 2h-4.6a2 2 0 0 1-2-2z', color: '#C2453B' },
  krem: { d: 'M7 12V6.6a1.4 1.4 0 0 1 2.8 0V11V4.9a1.4 1.4 0 0 1 2.8 0V11V6a1.4 1.4 0 0 1 2.8 0v6-2.4a1.4 1.4 0 0 1 2.8 0V15a6 6 0 0 1-6 6h-.8a6 6 0 0 1-5-2.7L4 14.6a1.4 1.4 0 0 1 2.3-1.6L7 14z', fill: 'M7 12h11.2v3a6 6 0 0 1-6 6h-.8a6 6 0 0 1-5-2.7L7 14z', color: '#2C7A5E' },
  rom: { d: 'M7 11V6.5A2.5 2.5 0 0 1 9.5 4h5A2.5 2.5 0 0 1 17 6.5V11M4.5 12.5a1.75 1.75 0 0 1 3.5 0V14h8v-1.5a1.75 1.75 0 0 1 3.5 0V18h-15zM6.5 18v2M17.5 18v2', fill: 'M4.5 12.5a1.75 1.75 0 0 1 3.5 0V14h8v-1.5a1.75 1.75 0 0 1 3.5 0V18h-15z', color: '#3F7F9A' },
  prat: { d: 'M4.5 6.5a2 2 0 0 1 2-2h11a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H11l-4.2 4v-4h-.3a2 2 0 0 1-2-2zM8.5 9h7M8.5 12h4.4', fill: '', color: '#C2566A' },
}
