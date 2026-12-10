import { useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { Ar, Meter } from '../components/bits'
import { GoalRing } from '../components/game/Widgets'
import type { Lesson, Unit } from '../lib/data'
import { isUnlocked, nextLesson, useData, type Data } from '../lib/DataContext'
import { dueIds, knownIds, liveStreak, todayXp, type State } from '../lib/game'
import { LETTERS_UNIT } from '../lib/letters'
import { useStore } from '../lib/store'

const pct = (x: number) => (x * 100).toFixed(x < 0.1 ? 1 : 0) + '%'
/** Lessons per row of the unit map. Rows wind back and forth so a whole unit fits on one screen. */
const PER_ROW = 4
const cell = (i: number) => { const row = Math.floor(i / PER_ROW), k = i % PER_ROW; return { gridRow: row + 1, gridColumn: (row % 2 ? PER_ROW - 1 - k : k) + 1 } }

/** Learn tab: the next lesson, today's goal, and the current unit only (browse other units with the arrows). */
export default function Home() {
  const d = useData()
  const s = useStore()
  const newReader = s.settings.readsArabic === false
  const units: Unit[] = newReader ? [LETTERS_UNIT, ...d.units] : d.units
  const nextL = nextLesson(d, s, 'letters')
  const nextC = nextLesson(d, s, 'course')
  const next = newReader && nextL ? nextL : nextC
  const unitIndex = (l?: Lesson) => Math.max(0, l ? units.findIndex(u => u.lessons.some(x => x.id === l.id)) : 0)
  const [at, setAt] = useState(() => unitIndex(next))
  if (!s.onboarded) return <Navigate to="/welcome" replace />

  const unit = units[Math.min(at, units.length - 1)]
  const due = dueIds(s).length
  const known = knownIds(s).length
  const label = (l: Lesson) => {
    if (l.kind === 'letters') return l.title
    if (l.kind === 'dua') return `🤲 ${l.title}`
    const u = units[unitIndex(l)]
    return `Unit ${u.id} · ${l.kind === 'checkpoint' ? 'Checkpoint' : l.title}`
  }

  return (
    <>
      <section className="hero">
        {next ? <Link className="btn primary wide big-btn continue-btn" to={`/lesson/${next.id}`}>
          <span className="cb-verb">{s.stats.sessions ? 'Continue' : 'Start'}</span><span className="cb-what">{label(next)}</span>
        </Link> : <div className="center"><b>You've finished the course. Ma shā’ Allāh!</b></div>}
        <div className="today small">
          <GoalRing s={s} size={34} />
          <span><b>{todayXp(s)}/{s.goal} XP</b> <span className="muted">{todayXp(s) >= s.goal ? `🔥 ${liveStreak(s)}` : 'today'}</span></span>
          <span className="muted" title={`${known} words learned; they make up ${pct(d.cov(s))} of the Quran's text`}>📖 <b>{known.toLocaleString()}</b> · <b>{pct(d.cov(s))}</b> Quran</span>
          {due > 0 && <span className="muted" title="Words due for review come back inside your lessons">🍂 <b>{due}</b> review</span>}
        </div>
      </section>

      <UnitView d={d} s={s} unit={unit} next={next}
        prev={at > 0 ? () => setAt(at - 1) : undefined} nextUnit={at < units.length - 1 ? () => setAt(at + 1) : undefined}
        current={at === unitIndex(next) ? undefined : () => setAt(unitIndex(next))} position={`${newReader ? at : at + 1} of ${d.units.length}`} />
    </>
  )
}

function UnitView({ d, s, unit, next, prev, nextUnit, current, position }: {
  d: Data; s: State; unit: Unit; next?: Lesson; prev?: () => void; nextUnit?: () => void; current?: () => void; position: string
}) {
  const done = unit.lessons.filter(l => s.lessons[l.id]?.crowns).length
  const letters = unit.id === 0
  const locked = !isUnlocked(d, s, unit.lessons[0].id)
  const complete = done === unit.lessons.length
  return (
    <section className={'unit-view' + (locked ? ' locked' : '') + (complete ? ' complete' : '')} aria-label={`Unit ${unit.id}`}>
      <div className="unit-banner">
        <button className="unit-arrow" onClick={prev} disabled={!prev} aria-label="Previous unit">‹</button>
        <div className="unit-banner-text">
          <span className="small">{letters ? 'Optional · letters' : `Unit ${position}`} · {complete ? '✓ done' : `${done}/${unit.lessons.length}`}</span>
          <b>{letters ? 'Read Arabic letters' : unit.title}</b>
          <Meter value={done / unit.lessons.length} label={`${done} of ${unit.lessons.length} lessons done`} />
        </div>
        <button className="unit-arrow" onClick={nextUnit} disabled={!nextUnit} aria-label="Next unit">›</button>
      </div>
      {current && <div className="unit-sub small"><button className="link small" onClick={current}>↩ Back to my lesson</button></div>}
      {locked && !letters && <div className="testout"><span className="small">Already know these words?</span><Link className="btn small-btn" to={`/test/${unit.id}`}>Jump here ⏭</Link></div>}
      <ol className="path" style={{ gridTemplateRows: `repeat(${Math.ceil(unit.lessons.length / PER_ROW)}, auto)` }}>
        {unit.lessons.map((l, i) => {
          const rec = s.lessons[l.id], open = isUnlocked(d, s, l.id), isNext = next?.id === l.id
          const icon = l.kind === 'checkpoint' ? '🏆' : l.kind === 'letters' ? 'ا' : l.kind === 'dua' ? '🤲' : rec?.crowns ? '★' : '☆'
          const name = l.kind === 'lesson' ? l.words.slice(0, 2).map(id => d.byId.get(id)?.form).join(' · ') : l.title
          const node = <>
            <span className="node-circle" aria-hidden>{open ? icon : '🔒'}</span>
            {isNext && <span className="node-bubble">{rec ? 'NEXT' : 'START'}</span>}
            {!!rec?.crowns && <span className="crowns" aria-label={`${rec.crowns} crowns`}>{'👑'.repeat(rec.crowns)}</span>}
            <span className="node-label">{l.kind === 'lesson' ? <Ar>{name}</Ar> : name}</span>
          </>
          const cls = 'node ' + l.kind + (rec?.crowns ? ' done' : '') + (isNext ? ' current' : '') + (open ? '' : ' locked')
          const aria = `${l.kind === 'dua' ? 'Prayer and dua lesson: ' : ''}${l.title}${rec?.crowns ? `, ${rec.crowns} crowns` : ''}${open ? '' : ', locked'}`
          return <li key={l.id} style={cell(i)}>
            {open ? <Link className={cls} to={`/lesson/${l.id}`} aria-label={aria}>{node}</Link> : <span className={cls} aria-label={aria}>{node}</span>}
          </li>
        })}
      </ol>
    </section>
  )
}
