/** The app's own minimal line icons (24×24, drawn for this project). Used instead of emoji everywhere. */
const dot = (x: number, y: number, r: number) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`
const beads = Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * 2 * Math.PI - Math.PI / 2; return dot(12 + 6.5 * Math.cos(a), 10.5 + 6.5 * Math.sin(a), 1.35) }).join('')

type Part = string | { d: string; fill: true }
const F = (d: string) => ({ d, fill: true as const })

export const ICONS = {
  chev: ['M9.5 6l6 6-6 6'],
  chevL: ['M15 5l-7 7 7 7'],
  share: ['M12 3.5v11', 'M8 7.5l4-4 4 4', 'M6 11.5H5v9h14v-9h-1'],
  download: ['M12 3.5v11', 'M8 10.5l4 4 4-4', 'M5 19.5h14'],
  palette: ['M12 3.5a8.5 8.5 0 1 0 0 17c1.3 0 1.8-.9 1.4-1.9-.5-1.1.2-2.1 1.4-2.1h1.7a4 4 0 0 0 4-4c0-5-3.8-9-8.5-9z', F(dot(7.5, 11.5, 1.3) + dot(10.5, 7.5, 1.3) + dot(15, 8, 1.3))],
  flame: [F('M12 2.8c1.2 3.6 5.6 5.7 5.6 10.6a5.6 5.6 0 0 1-11.2 0c0-2.4 1.2-4 2.6-5.1-.1 1.6.6 2.8 1.6 3.3C10.9 9 10.8 5.9 12 2.8z')],
  book: ['M3 5.5c2.7-1 6-1 9 1 3-2 6.3-2 9-1v13.5c-2.7-1-6-1-9 1-3-2-6.3-2-9-1z', 'M12 6.5v13.5'],
  books: ['M4 4h4v16H4z', 'M10 4h4v16h-4z', 'M15.6 5.2 19 4.3l3 15-3.4.9z'],
  refresh: ['M19.5 12a7.5 7.5 0 1 1-2.2-5.3', 'M19.5 4v4h-4'],
  lock: ['M7.5 11V8a4.5 4.5 0 0 1 9 0v3', 'M5 12.5A1.5 1.5 0 0 1 6.5 11h11a1.5 1.5 0 0 1 1.5 1.5v6a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 18.5z'],
  star: ['M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z'],
  starFill: [F('M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z')],
  crown: [F('M3.5 8l4.5 4 4-6.5 4 6.5 4.5-4-1.8 10.5H5.3z')],
  trophy: ['M8 4h8v5a4 4 0 0 1-8 0z', 'M8 5.5H5a3 3 0 0 0 3.2 4', 'M16 5.5h3a3 3 0 0 1-3.2 4', 'M12 13v3.5', 'M8.5 20h7', 'M10 16.5h4V20h-4z'],
  moon: ['M19.5 14.5A8 8 0 1 1 9.5 4.5a6.3 6.3 0 0 0 10 10z'],
  moonHalf: [dot(12, 12, 8), F('M12 4a8 8 0 0 1 0 16z')],
  moonFull: [F(dot(12, 12, 8))],
  headphones: ['M4 15v-3a8 8 0 0 1 16 0v3', 'M4 14.5h3V20H5.5A1.5 1.5 0 0 1 4 18.5z', 'M20 14.5h-3V20h1.5a1.5 1.5 0 0 0 1.5-1.5z'],
  check: ['M5 12.5l4.5 4.5L19 7.5'],
  close: ['M6.5 6.5l11 11M17.5 6.5l-11 11'],
  undo: ['M9 6h10a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H9l-6-6z', 'M12 9.5l5 5M17 9.5l-5 5'],
  sparkle: [F('M12 3c.7 4.3 2.7 6.3 7 7-4.3.7-6.3 2.7-7 7-.7-4.3-2.7-6.3-7-7 4.3-.7 6.3-2.7 7-7z'), F('M19 15.5c.3 1.6 1 2.3 2.5 2.5-1.5.3-2.2 1-2.5 2.5-.3-1.5-1-2.2-2.5-2.5 1.5-.2 2.2-.9 2.5-2.5z')],
  gem: ['M7 4h10l4 5-9 11L3 9z', 'M3 9h18', 'M9.5 4 8 9l4 11 4-11-1.5-5'],
  bolt: [F('M13.5 2 4.5 13.5h6.5L10 22l9-11.5h-6.5z')],
  calendar: ['M4 6.5A1.5 1.5 0 0 1 5.5 5h13A1.5 1.5 0 0 1 20 6.5v12a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18.5z', 'M4 10h16M8 3v4M16 3v4'],
  medal: ['M8 3l2.6 7M16 3l-2.6 7', dot(12, 15.5, 5), F(dot(12, 15.5, 1.8))],
  mosque: ['M4 20h16', 'M6 20v-5.5a6 6 0 0 1 12 0V20', 'M12 8.5V4.5'],
  pen: ['M4 20l4-1L19 8l-3-3L5 16z', 'M14 7l3 3'],
  snow: ['M12 3v18M4.2 7.5l15.6 9M19.8 7.5 4.2 16.5'],
  alert: ['M12 4 2.5 20h19z', 'M12 10v4.5M12 17.2v.3'],
  soundOn: ['M4 9.5h3.5L12 5.5v13l-4.5-4H4z', 'M15.5 9a4 4 0 0 1 0 6', 'M18 6.5a7.5 7.5 0 0 1 0 11'],
  soundOff: ['M4 9.5h3.5L12 5.5v13l-4.5-4H4z', 'M16 9.5l5 5M21 9.5l-5 5'],
  next: ['M5 12h14M13 6l6 6-6 6'],
  up: ['M12 19V5M6 11l6-6 6 6'],
  sun: [dot(12, 12, 4), 'M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4'],
  bell: ['M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15z', 'M10 20.5a2 2 0 0 0 4 0'],
  search: [dot(10.5, 10.5, 6.5), 'M15.5 15.5 20.5 20.5'],
  user: [dot(12, 8.5, 4), 'M4.5 20.5a7.5 7.5 0 0 1 15 0'],
  play: [F('M8 5.5v13l10.5-6.5z')],
  stop: [F('M7 7h10v10H7z')],
  back: ['M19 12H5M11 6l-6 6 6 6'],
  skip: ['M5 6l6.5 6L5 18', 'M12.5 6l6.5 6-6.5 6'],
  beads: [F(beads), 'M12 17v4'],
  heart: ['M12 20s-7.5-4.5-7.5-10A4 4 0 0 1 12 7.5 4 4 0 0 1 19.5 10c0 5.5-7.5 10-7.5 10z'],
  chat: ['M4 5.5A1.5 1.5 0 0 1 5.5 4h13A1.5 1.5 0 0 1 20 5.5v9a1.5 1.5 0 0 1-1.5 1.5H9l-5 4z'],
  megaphone: ['M4 10v4h3l8 4V6l-8 4z', 'M7 14l1 5h2.5l-1-4.5', 'M18 9.5a3 3 0 0 1 0 5'],
  sprout: ['M12 21v-9', 'M12 12c0-4-3-6.5-7.5-6.5 0 4 3 6.5 7.5 6.5z', 'M12 14.5c0-3 2.5-5.5 7-5.5 0 3-2.5 5.5-7 5.5z'],
  root: ['M12 3v9', 'M12 12l-5 5M12 12l5 5M12 12v8', dot(7, 18.5, 1.5), dot(17, 18.5, 1.5), dot(12, 20.5, .5)],
  hands: ['M11 20H8.5L5 16.5V9.5a1.3 1.3 0 0 1 2.6 0V14', 'M7.6 11.5V6a1.3 1.3 0 0 1 2.6 0v6', 'M13 20h2.5l3.5-3.5V9.5a1.3 1.3 0 0 0-2.6 0V14', 'M16.4 11.5V6a1.3 1.3 0 0 0-2.6 0v6'],
} satisfies Record<string, Part[]>

export type IconName = keyof typeof ICONS
export const isIcon = (s: string): s is IconName => s in ICONS

export function Icon({ name, size = '1em', className, label }: { name: IconName; size?: number | string; className?: string; label?: string }) {
  const parts: Part[] = ICONS[name]
  return (
    <svg className={'icon' + (className ? ' ' + className : '')} viewBox="0 0 24 24" width={size} height={size} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}
      fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      {parts.map((p, i) => typeof p === 'string' ? <path key={i} d={p} /> : <path key={i} d={p.d} fill="currentColor" stroke="none" />)}
    </svg>
  )
}

