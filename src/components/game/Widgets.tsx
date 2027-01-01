import { liveStreak, todayXp, type State } from '../../lib/game'
import { Icon } from '../Icon'
import { t } from '../../lib/i18n'

export function GoalRing({ s, size = 34 }: { s: State; size?: number }) {
  const xp = todayXp(s), p = Math.min(1, xp / s.goal), r = size / 2 - 3, c = 2 * Math.PI * r
  return (
    <span className={'goal-ring' + (p >= 1 ? ' met' : '')} title={t('Daily goal: {xp}/{goal} XP', { xp, goal: s.goal })} aria-label={t('Daily goal {xp} of {goal} XP', { xp, goal: s.goal })}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} className="ring-bg" />
        <circle cx={size / 2} cy={size / 2} r={r} className="ring-fg" strokeDasharray={c} strokeDashoffset={c * (1 - p)} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
      </svg>
      <span className="goal-text">{p >= 1 ? <Icon name="check" /> : xp}</span>
    </span>
  )
}

export function StreakFlame({ s }: { s: State }) {
  const n = liveStreak(s), today = todayXp(s) >= s.goal
  return <span className={'flame' + (n && today ? ' lit' : n ? ' pending' : '')} title={today ? t('{n}-day streak', { n }) : n ? t('Reach your daily goal to keep your streak') : t('Start a streak today')} aria-label={t('{n} day streak', { n })}><Icon name="flame" /><b>{n}</b></span>
}

/** Concentric activity rings (Home only): each [fraction, colour var, soft track var], outermost first. */
export function Rings({ size, width, gap = 2, rings }: { size: number; width: number; gap?: number; rings: [number, string, string][] }) {
  let r = size / 2 - width / 2
  return (
    <svg className="rings" width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden>
      {rings.map(([f, col, soft], i) => {
        const rr = r, c = 2 * Math.PI * rr
        r -= width + gap
        return <g key={i}>
          <circle cx={size / 2} cy={size / 2} r={rr} fill="none" stroke={`var(${soft})`} strokeWidth={width} />
          {f > 0 && <circle cx={size / 2} cy={size / 2} r={rr} fill="none" stroke={`var(${col})`} strokeWidth={width} strokeLinecap="round" strokeDasharray={`${c * Math.min(1, Math.max(0.01, f))} ${c}`} />}
        </g>
      })}
    </svg>
  )
}
