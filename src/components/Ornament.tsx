// The Islamic ornament of the look: an eight-point star (khatam), a girih lattice band, a pointed arch and a divider.
// All drawn in the gold of the theme (var(--gold)); purely decorative, so hidden from screen readers.
import { useId, type ReactNode } from 'react'

/** the points of an eight-point star (two overlapping squares) centred on cx, cy with outer radius R */
export function starPts(cx: number, cy: number, R: number) {
  const r = (R * Math.cos(Math.PI / 4)) / Math.cos(Math.PI / 8)
  const pts: string[] = []
  for (let i = 0; i < 16; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 8, rr = i % 2 ? r : R
    pts.push(`${(cx + rr * Math.cos(a)).toFixed(2)},${(cy + rr * Math.sin(a)).toFixed(2)}`)
  }
  return pts.join(' ')
}

export const StarIcon = ({ size = 18, className = '' }: { size?: number; className?: string }) => (
  <svg className={'star-icon ' + className} width={size} height={size} viewBox="0 0 24 24" aria-hidden>
    <polygon points={starPts(12, 12, 10.5)} fill="var(--gold-soft)" stroke="var(--gold)" strokeWidth={1.4} strokeLinejoin="round" />
  </svg>
)

/** A star-shaped badge with something inside (a level number, a tick, an award icon). */
export function Khatam({ size, children, tone = 'tint', className = '' }: { size: number; children?: ReactNode; tone?: 'tint' | 'gold' | 'off'; className?: string }) {
  return (
    <span className={`khatam ${tone} ${className}`} style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
        <polygon points={starPts(12, 12, 11.3)} strokeWidth={(1.5 * 24) / size} strokeLinejoin="round" />
      </svg>
      <span className="khatam-in">{children}</span>
    </span>
  )
}

/** The girih band behind the top of a screen: stars on a 56px lattice, fading out downwards. */
export function Girih({ height = 240 }: { height?: number }) {
  const id = useId().replace(/:/g, '')
  const T = 56
  return (
    <svg className="girih" height={height} aria-hidden>
      <defs>
        <pattern id={id} width={T} height={T} patternUnits="userSpaceOnUse" x={-8} y={-6}>
          <g fill="none" stroke="var(--gold)" strokeWidth={1.2}>
            {[[T / 2, T / 2], [0, 0], [T, 0], [0, T], [T, T]].map(([x, y]) => <polygon key={`${x}-${y}`} points={starPts(x, y, 15)} />)}
            <path d={`M${T / 2} ${T / 2 - 15}V0M${T / 2} ${T / 2 + 15}V${T}M${T / 2 - 15} ${T / 2}H0M${T / 2 + 15} ${T / 2}H${T}`} />
            <rect x={T / 2 - 6} y={T / 2 - 6} width={12} height={12} transform={`rotate(45 ${T / 2} ${T / 2})`} />
          </g>
        </pattern>
      </defs>
      <rect width="100%" height={height} fill={`url(#${id})`} />
    </svg>
  )
}

/** A divider: two gold hairlines with a star between them. */
export const Ornament = ({ className = '' }: { className?: string }) => (
  <div className={'ornament ' + className} aria-hidden><i /><StarIcon /><i /></div>
)

/**
 * A pointed arch (mihrab) filling its card, with a gold hairline inside. Drawn for a 358×318 card and stretched to the
 * card's size (the hairline keeps its width).
 */
export function Arch() {
  const w = 358, h = 318, a = 70, R = 22, i = 9, r = 13, wi = w - 2 * i
  const p = `M0 ${a} C0 ${a * 0.42} ${w * 0.3} ${a * 0.14} ${w / 2} 0 C${w * 0.7} ${a * 0.14} ${w} ${a * 0.42} ${w} ${a} V${h - R} Q${w} ${h} ${w - R} ${h} H${R} Q0 ${h} 0 ${h - R} Z`
  const p2 = `M${i} ${a + i - 2} C${i} ${a * 0.42 + i} ${i + wi * 0.3} ${a * 0.14 + i + 2} ${w / 2} ${i + 2} C${i + wi * 0.7} ${a * 0.14 + i + 2} ${w - i} ${a * 0.42 + i} ${w - i} ${a + i - 2} V${h - i - r} Q${w - i} ${h - i} ${w - i - r} ${h - i} H${i + r} Q${i} ${h - i} ${i} ${h - i - r} Z`
  return (
    <svg className="arch" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" aria-hidden>
      <path d={p} fill="var(--card)" />
      <path d={p2} fill="none" stroke="var(--gold)" strokeWidth={1} vectorEffect="non-scaling-stroke" opacity={0.7} />
    </svg>
  )
}
