import { useEffect, useState } from 'react'
import { ACHIEVEMENTS, liveStreak, type SessionReward } from '../../lib/game'
import { getState } from '../../lib/store'
import { Icon } from '../Icon'
import Confetti from './Confetti'

function useCountUp(to: number, ms = 900) {
  const [v, setV] = useState(0)
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { setV(to); return }
    const t0 = performance.now(); let raf = 0
    const tick = (t: number) => { const p = Math.min(1, (t - t0) / ms); setV(Math.round(to * (1 - (1 - p) ** 3))); if (p < 1) raf = requestAnimationFrame(tick) }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [to, ms])
  return v
}
const pct = (x: number) => (x * 100).toFixed(x < 0.1 ? 2 : 1) + '%'
const time = (ms: number) => { const s = Math.round(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` }

export default function SessionEnd({ reward, refreshed = 0, ms, bestCombo, onNext, nextLabel, onRetry, practice }: {
  reward: SessionReward; refreshed?: number; ms: number; bestCombo: number; onNext: () => void; nextLabel: string; onRetry?: () => void; practice?: boolean
}) {
  const xp = useCountUp(reward.xp)
  const s = getState()
  const perfect = reward.perfectBonus > 0
  const gain = reward.coverageAfter - reward.coverageBefore
  const ok = reward.passed || practice
  return (
    <div className="session-end">
      {ok && <Confetti />}
      <div className={'end-badge' + (perfect ? ' perfect' : ok ? '' : ' retry')} aria-hidden><Icon name={perfect ? 'gem' : ok ? 'starFill' : 'sprout'} /></div>
      <h1>{perfect ? 'Perfect!' : practice ? 'Practice complete!' : reward.passed ? 'Lesson complete!' : 'Almost there'}</h1>
      {!ok && <p className="muted">Score 60% or more to unlock the next lesson. Your mistakes are saved for review.</p>}
      <div className="end-stats">
        <div className="stat xp"><b>+{xp}</b><span>XP</span></div>
        <div className="stat"><b>{Math.round(reward.accuracy * 100)}%</b><span>accuracy</span></div>
        <div className="stat"><b>{time(ms)}</b><span>time</span></div>
        <div className="stat"><b>{bestCombo}</b><span>best combo</span></div>
      </div>
      {(reward.comboBonus > 0 || perfect) && <p className="small muted">Includes {[reward.comboBonus && `+${reward.comboBonus} combo bonus`, perfect && '+20 perfect bonus'].filter(Boolean).join(' and ')}</p>}
      {gain > 0 && <div className="coverage-gain">
        <Icon name="book" /> Words you've learned now make up <b>{pct(reward.coverageAfter)}</b> of the Quran <span className="up">+{pct(gain)}</span>
      </div>}
      {refreshed > 0 && <div className="coverage-gain"><Icon name="refresh" /> {refreshed} word{refreshed > 1 ? 's' : ''} you were starting to forget, refreshed</div>}
      {reward.streakUp && <div className="streak-up"><span className="big-flame" aria-hidden><Icon name="flame" /></span><div><b>{liveStreak(s)}-day streak!</b><div className="small">Daily goal reached. See you tomorrow.</div></div></div>}
      {reward.newAchievements.length > 0 && <div className="new-ach">
        {reward.newAchievements.map(id => { const a = ACHIEVEMENTS.find(x => x.id === id)!; return <div key={id} className="ach got"><span className="ach-icon"><Icon name={a.icon} /></span><b>{a.name}</b><span className="small">{a.desc}</span></div> })}
      </div>}
      <div className="row center end-actions">
        {onRetry && <button className="btn" onClick={onRetry}>{ok ? 'Practise again' : 'Try again'}</button>}
        <button className="btn primary" onClick={onNext} autoFocus>{nextLabel}</button>
      </div>
    </div>
  )
}
