import { useEffect, useState } from 'react'
import { ACHIEVEMENTS, liveStreak, type SessionReward } from '../../lib/game'
import { getState } from '../../lib/store'
import { Icon } from '../Icon'
import Confetti from './Confetti'
import { t } from '../../lib/i18n'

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

export default function SessionEnd({ reward, refreshed = 0, ms, onNext, nextLabel, onRetry, practice }: {
  reward: SessionReward; refreshed?: number; ms: number; onNext: () => void; nextLabel: string; onRetry?: () => void; practice?: boolean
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
      <h1>{perfect ? t('Perfect!') : practice ? t('Practice complete!') : reward.passed ? t('Lesson complete!') : t('Almost there')}</h1>
      {!ok && <p className="muted">{t('Score 60% or more to unlock the next lesson. Your mistakes are saved for review.')}</p>}
      <div className="end-stats">
        <div className="stat xp"><b>+{xp}</b><span>{t('XP')}</span></div>
        <div className="stat"><b>{Math.round(reward.accuracy * 100)}%</b><span>{t('accuracy')}</span></div>
        <div className="stat"><b>{time(ms)}</b><span>{t('time')}</span></div>
      </div>
      {gain > 0 && <div className="coverage-gain">
        <Icon name="book" /> {t('{p} of the Quran', { p: pct(reward.coverageAfter) })} <span className="up">+{pct(gain)}</span>
      </div>}
      {refreshed > 0 && <div className="coverage-gain"><Icon name="refresh" /> {refreshed === 1 ? t('1 word refreshed') : t('{n} words refreshed', { n: refreshed })}</div>}
      {reward.streakUp && <div className="streak-up"><span className="big-flame" aria-hidden><Icon name="flame" /></span><div><b>{t('{n}-day streak!', { n: liveStreak(s) })}</b></div></div>}
      {reward.newAchievements.length > 0 && <div className="new-ach">
        {reward.newAchievements.map(id => { const a = ACHIEVEMENTS.find(x => x.id === id)!; return <div key={id} className="ach got"><span className="ach-icon"><Icon name={a.icon} /></span><b>{t(a.name)}</b><span className="small">{t(a.desc)}</span></div> })}
      </div>}
      <div className="row center end-actions">
        {onRetry && <button className="btn" onClick={onRetry}>{ok ? t('Practise again') : t('Try again')}</button>}
        <button className="btn primary" onClick={onNext} autoFocus>{nextLabel}</button>
      </div>
    </div>
  )
}
