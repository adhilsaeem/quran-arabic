import { Link, Navigate } from 'react-router-dom'
import { Ar } from '../components/bits'
import { Rings } from '../components/game/Widgets'
import { Icon } from '../components/Icon'
import { Girih, StarIcon } from '../components/Ornament'
import { gloss } from '../lib/data'
import { useData } from '../lib/DataContext'
import { levelInfo, nextSteps } from '../lib/engine'
import { grammarById } from '../lib/grammar'
import { dayKey, DAY, dueIds, liveStreak, todayXp } from '../lib/game'
import { useStore } from '../lib/store'

const pct = (x: number) => (x * 100).toFixed(x < 0.1 ? 1 : 0)
const DAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S']

/** Home ("Summary"): today's three rings, the streak, what's next, this week, and one Continue button. */
export default function Home() {
  const d = useData()
  const s = useStore()
  if (!s.onboarded) return <Navigate to="/welcome" replace />
  const lv = levelInfo(s)
  const due = dueIds(s).filter(id => d.byId.has(id)).length
  const up = nextSteps(d, s, 1)[0]
  const streak = liveStreak(s)
  const xp = todayXp(s), cov = d.cov(s)
  const upWord = up?.kind === 'words' ? d.byId.get(up.ids[0]) : undefined
  const upBase = upWord?.of ? d.byId.get(upWord.of) : undefined
  // this week, Monday first
  const now = new Date(), monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7), 12)
  const week = DAYS.map((_, i) => { const t = monday.getTime() + i * DAY; return { xp: s.days[dayKey(t)] ?? 0, future: t > Date.now() } })
  const weekXp = week.reduce((a, x) => a + x.xp, 0), top = Math.max(s.goal, ...week.map(x => x.xp))
  const lit = Math.min(7, streak)

  return (
    <div className="home">
      <Girih height={240} />
      <div className="home-title">
        <div>
          <div className="caption">{now.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}</div>
          <h1>Summary</h1>
        </div>
        <Ar className="today-ar">اليوم</Ar>
      </div>

      <section className="card today" aria-label="Today">
        <div className="card-head"><StarIcon /> Today</div>
        <div className="today-body">
          <Rings size={150} width={18} rings={[[xp / s.goal, '--r1', '--r1-soft'], [lv.into / lv.need, '--r2', '--r2-soft'], [cov, '--r3', '--r3-soft']]} />
          <div className="legend">
            <div><span>XP</span><b className="r1">{xp}<small>/{s.goal}</small></b></div>
            <div><span>Level {lv.level}</span><b className="r2">{lv.words}<small>/{lv.next} words</small></b></div>
            <div><span>Quran</span><b className="r3">{pct(cov)}<small>%</small></b></div>
          </div>
        </div>
      </section>

      <div className="home-pair">
        <section className="card mini" aria-label={`${streak}-day streak`}>
          <div className="mini-head">Streak</div>
          <div className="streak-num"><Icon name="flame" />{streak}<small>{streak === 1 ? 'day' : 'days'}</small></div>
          <div className="streak-bar" aria-hidden>{DAYS.map((_, i) => <i key={i} className={i < lit ? 'on' : ''} />)}</div>
        </section>
        <section className="card mini" aria-label="Up next">
          <div className="mini-head">Up next</div>
          {upWord ? <div className="up-word"><Ar>{upWord.form}</Ar><span>{gloss(upWord)}</span></div>
            : up && up.kind !== 'words' ? <div className="up-step">{up.kind === 'grammar' ? <StarIcon size={16} /> : <Icon name={up.kind === 'dua' ? 'hands' : 'pen'} />}<b>{up.kind === 'grammar' ? grammarById.get(up.lesson.id)?.title ?? up.lesson.title : up.lesson.title}</b></div>
            : <div className="up-step"><b>Reviews</b></div>}
          <div className="caption-sm">{upBase ? <>form of <Ar>{upBase.form}</Ar></> : up?.kind === 'grammar' ? 'Grammar' : up?.kind === 'words' ? `+${up.ids.length} new` : ''}{due > 0 && ` · ${due} to review`}</div>
        </section>
      </div>

      <section className="card week" aria-label={`This week: ${weekXp} XP`}>
        <div className="week-head"><b>This week</b><span>{weekXp} XP</span></div>
        <div className="week-bars" aria-hidden>{week.map((x, i) => <div key={i}><i style={{ height: Math.max(4, (x.xp / top) * 52) }} className={x.xp ? 'on' : ''} /><span>{DAYS[i]}</span></div>)}</div>
      </section>

      <div className="play-dock">
        <Link to="/play" className="play-btn-big"><Icon name="play" /> {s.stats.sessions ? 'Continue' : 'Start'}</Link>
      </div>
    </div>
  )
}
