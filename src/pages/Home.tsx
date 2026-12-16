import { Link, Navigate } from 'react-router-dom'
import { Ar } from '../components/bits'
import { GoalRing } from '../components/game/Widgets'
import { Icon } from '../components/Icon'
import { gloss } from '../lib/data'
import { useData } from '../lib/DataContext'
import { levelInfo, nextSteps } from '../lib/engine'
import { dueIds, liveStreak, todayXp } from '../lib/game'
import { useStore } from '../lib/store'

const pct = (x: number) => (x * 100).toFixed(x < 0.1 ? 1 : 0) + '%'

/** Progress ring for the level: teal arc on a beige track. */
function LevelRing({ p, children }: { p: number; children: React.ReactNode }) {
  const r = 45, c = 2 * Math.PI * r, q = Math.max(0.02, Math.min(1, p))
  const a = (q * 360 - 90) * Math.PI / 180 // where the arc ends: a small gold bead
  return (
    <div className="lv-ring">
      <svg viewBox="0 0 100 100" aria-hidden>
        <defs><linearGradient id="lvg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style={{ stopColor: 'var(--brand-light)' }} /><stop offset="1" style={{ stopColor: 'var(--brand)' }} /></linearGradient></defs>
        <circle cx="50" cy="50" r={r} className="lv-track" />
        <circle cx="50" cy="50" r={r} className="lv-arc" strokeDasharray={c} strokeDashoffset={c * (1 - q)} transform="rotate(-90 50 50)" />
        <circle cx={50 + r * Math.cos(a)} cy={50 + r * Math.sin(a)} r="4" className="lv-bead" />
      </svg>
      <div className="lv-in">{children}</div>
    </div>
  )
}

/** Home: where you stand, what's next, and one Play button in the thumb's reach. */
export default function Home() {
  const d = useData()
  const s = useStore()
  if (!s.onboarded) return <Navigate to="/welcome" replace />
  const lv = levelInfo(s)
  const due = dueIds(s).filter(id => d.byId.has(id)).length
  const up = nextSteps(d, s, 1)[0]
  const streak = liveStreak(s)
  const upWords = up?.kind === 'words' ? up.ids.flatMap(id => d.byId.get(id) ?? []) : []

  return (
    <div className="home">
      <div className="greet">
        <span className="muted">As-salamu alaykum</span>
        <span className={'streak-chip' + (streak ? '' : ' cold')} aria-label={`${streak}-day streak`}><Icon name="flame" className="i-flame" /> {streak}</span>
      </div>

      <section className="hero" aria-label={`Level ${lv.level}, ${lv.name}`}>
        <LevelRing p={lv.into / lv.need}>
          <span className="lv-small">Level</span>
          <b className="lv-num">{lv.level}</b>
          <span className="lv-name">{lv.name}</span>
        </LevelRing>
        <p className="small muted">{lv.words.toLocaleString()} word{lv.words === 1 ? '' : 's'} learned · {(lv.next - lv.words).toLocaleString()} to level {lv.level + 1}</p>
      </section>

      <div className="home-tiles">
        <div className="home-tile"><GoalRing s={s} size={40} /><div><b>{todayXp(s)}/{s.goal}</b><span>XP today</span></div></div>
        <div className="home-tile"><span className="tile-ico"><Icon name="book" /></span><div><b>{pct(d.cov(s))}</b><span>of the Quran</span></div></div>
      </div>

      {(up || due > 0) && <section className="next-card" aria-label="Up next">
        <div className="next-head"><span className="small muted">Up next</span>{due > 0 && <span className="next-due"><Icon name="refresh" /> {due} to review</span>}</div>
        {upWords.length ? <ul className="next-words">{upWords.map(w => <li key={w.id}><Ar>{w.form}</Ar><span className="muted">{gloss(w)}</span></li>)}</ul>
          : up && up.kind !== 'words' ? <div className="next-dua"><Icon name={up.kind === 'dua' ? 'hands' : 'pen'} /> <b>{up.lesson.title}</b></div>
          : <p className="small muted">Reviews only for now.</p>}
      </section>}

      <div className="play-dock">
        <Link to="/play" className="play-btn-big"><Icon name="play" /> {s.stats.sessions ? 'Keep going' : 'Start'}</Link>
      </div>
    </div>
  )
}
