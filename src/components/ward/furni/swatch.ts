import type { SurfaceDef } from '@/furni/surfaces'
import { surfaceDeco } from './surfaces'

const swatches = new Map<string, string>()

/** Prøvelapp av maling, tapet eller gulv. */
export function swatchURL(def: SurfaceDef<string>): string {
  const known = swatches.get(def.id)
  if (known) return known
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 132
  const ctx = canvas.getContext('2d')
  if (!ctx) return ''
  ctx.scale(1.2, 1.2)
  surfaceDeco(def)(ctx, 110, 110)
  const url = canvas.toDataURL('image/png')
  swatches.set(def.id, url)
  return url
}
