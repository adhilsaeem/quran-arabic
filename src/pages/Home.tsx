import { Link, Navigate } from 'react-router-dom'
import { Ar, Meter } from '../components/bits'
import { GoalRing } from '../components/game/Widgets'
import { Icon } from '../components/Icon'
import { useData } from '../lib/DataContext'
import { levelInfo, nextSteps } from '../lib/engine'
import { dueIds, liveStreak, todayXp } from '../lib/game'
import { useStore } from '../lib/store'

const pct = (x: number) => (x * 100).toFixed(x < 0.1 ? 1 : 0) + '%'

/** Learn: one Play button. The engine decides what comes next; here is only where you stand. */
export default function Home() {
  const d = useData()
  const s = useStore()
  if (!s.onboarded) return <Navigate to="/welcome" replace />
  const lv = levelInfo(s)
  const due = dueIds(s).filter(id => d.byId.has(id)).length
  const up = nextSteps(d, s, 1)[0]
  const upNext = !up ? null : up.kind === 'words' ? <Ar>{up.ids.map(id => d.byId.get(id)?.form).join(' · ')}</Ar> : up.lesson.title

  return (
    <div className="home">
      <section className="level-card" aria-label={`Level ${lv.level}, ${lv.name}`}>
        <div className="lv-row"><b>Level {lv.level}</b><span className="muted">{lv.name}</span></div>
        <Meter value={lv.into / lv.need} label="Progress to the next level" />
        <div className="lv-row small muted"><span>{lv.words.toLocaleString()} word{lv.words === 1 ? '' : 's'}</span><span>{(lv.next - lv.words).toLocaleString()} to level {lv.level + 1}</span></div>
      </section>

      <div className="home-stats">
        <span className="hs"><Icon name="flame" className="i-flame" /> <b>{liveStreak(s)}</b> day{liveStreak(s) === 1 ? '' : 's'}</span>
        <span className="hs"><GoalRing s={s} size={28} /> <b>{todayXp(s)}/{s.goal}</b> XP</span>
        <span className="hs"><Icon name="book" /> <b>{pct(d.cov(s))}</b> Quran</span>
      </div>
      {due > 0 && <p className="small muted center"><Icon name="refresh" /> {due} word{due > 1 ? 's' : ''} to review, mixed into your next sets</p>}

      {/* bottom of the screen, in the thumb's easy reach */}
      <div className="play-dock">
        {upNext && <div className="up-next small muted">Next: {upNext}</div>}
        <Link to="/play" className="play-btn-big">
          <Icon name="play" /> {s.stats.sessions ? 'Keep going' : 'Start'}
        </Link>
      </div>
    </div>
  )
}
