import { Link } from 'react-router-dom'
import { levelProgress, liveStreak, todayXp, type State } from '../../lib/game'
import { Icon } from '../Icon'

export function GoalRing({ s, size = 34 }: { s: State; size?: number }) {
  const xp = todayXp(s), p = Math.min(1, xp / s.goal), r = size / 2 - 3, c = 2 * Math.PI * r
  return (
    <span className={'goal-ring' + (p >= 1 ? ' met' : '')} title={`Daily goal: ${xp}/${s.goal} XP`} aria-label={`Daily goal ${xp} of ${s.goal} XP`}>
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
  return <span className={'flame' + (n && today ? ' lit' : n ? ' pending' : '')} title={today ? `${n}-day streak` : n ? 'Reach your daily goal to keep your streak' : 'Start a streak today'} aria-label={`${n} day streak`}><Icon name="flame" /><b>{n}</b></span>
}

export function LevelBadge({ s }: { s: State }) {
  const lp = levelProgress(s.xp)
  return (
    <Link to="/me" className="level" aria-label={`Level ${lp.level}, ${lp.into} of ${lp.need} XP to next level`}>
      <span className="lv">Lv {lp.level}</span>
      <span className="lv-bar"><span style={{ width: `${(lp.into / lp.need) * 100}%` }} /></span>
    </Link>
  )
}
