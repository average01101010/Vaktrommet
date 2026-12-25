import type { CareKind } from '@/types'
import { CARE_ICON } from '../ward/scene/careIcons'

export function CareGlyph({ kind, size = 28 }: { kind: CareKind; size?: number }) {
  const icon = CARE_ICON[kind]
  return (
    <span className="grid shrink-0 place-items-center rounded-full" style={{ width: size, height: size, background: `${icon.color}1f` }}>
      <svg viewBox="0 0 24 24" width={size * 0.66} height={size * 0.66} fill="none" stroke={icon.color} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {icon.fill && <path d={icon.fill} fill={icon.color} fillOpacity="0.28" stroke="none" />}
        <path d={icon.d} />
      </svg>
    </span>
  )
}
