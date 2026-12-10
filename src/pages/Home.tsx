import { useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { Ar, Meter } from '../components/bits'
import { GoalRing } from '../components/game/Widgets'
import type { Unit } from '../lib/data'
import { isUnlocked, nextLesson, trackOf, useData, type Data } from '../lib/DataContext'
import { dueIds, liveStreak, todayXp, type State } from '../lib/game'
import { LETTERS_UNIT } from '../lib/letters'
import { useStore } from '../lib/store'

const pct = (x: number) => (x * 100).toFixed(x < 0.1 ? 1 : 0) + '%'
const OFFSETS = [0, 44, 66, 44, 0, -44, -66, -44]

export default function Home() {
  const d = useData()
  const s = useStore()
  const nextV = nextLesson(d, s, 'quran')
  const nextD = nextLesson(d, s, 'dua')
  const nextL = nextLesson(d, s, 'letters')
  const unitOf = (id?: string) => id ? d.lessonById.get(id)!.unit.id : -1
  const lettersDone = !nextL
  const duaFirst = s.settings.focus !== 'quran'
  const [open, setOpen] = useState<Set<number>>(() => new Set([unitOf(duaFirst ? nextD?.id : nextV?.id), ...(s.settings.readsArabic === false && !lettersDone ? [0] : [])]))
  if (!s.onboarded) return <Navigate to="/welcome" replace />

  const cov = d.cov(s)
  const due = dueIds(s).length
  const mainNext = duaFirst ? nextD ?? nextV : nextV ?? nextD
  const otherNext = mainNext === nextD ? nextV : nextD
  const startHere = s.settings.readsArabic === false && nextL ? nextL : mainNext
  const title = (l: NonNullable<typeof startHere>) => l.kind === 'letters' ? l.title : l.kind === 'dua' ? `${d.lessonById.get(l.id)!.unit.title} · ${l.title}` : `Unit ${unitOf(l.id)} · ${l.title}`
  const duaDone = d.duaUnits.flatMap(u => u.lessons).filter(l => s.lessons[l.id]?.crowns).length
  const duaTotal = d.duaUnits.reduce((n, u) => n + u.lessons.length, 0)
  const duaSection = <section className="track" key="dua">
    <div className="track-head"><h2>🤲 Salah &amp; daily duas</h2><span className="small muted">{duaDone}/{duaTotal} lessons · <Link to="/duas">open the library</Link></span></div>
    {d.duaUnits.map(u => <UnitBlock key={u.id} d={d} s={s} unit={u} open={open.has(u.id)} onToggle={() => toggle(u.id)} />)}
  </section>
  const quranSection = <section className="track" key="quran">
    <div className="track-head"><h2>📖 Quran vocabulary</h2><span className="small muted">the 1,200 most frequent words</span></div>
    {d.units.map(u => <UnitBlock key={u.id} d={d} s={s} unit={u} open={open.has(u.id)} onToggle={() => toggle(u.id)} />)}
  </section>
  const toggle = (id: number) => setOpen(o => { const n = new Set(o); if (n.has(id)) n.delete(id); else n.add(id); return n })

  return (
    <>
      <section className="hero">
        <div className="hero-cov">
          <div className="hero-cov-top"><span className="small muted">Words you've learned make up</span><b className="cov-num">{pct(cov)}</b><span className="small muted">of the Quran's text</span></div>
          <Meter value={cov / 0.912} label="Progress through the course's Quran coverage" />
          <div className="small muted">This course's 1,200 words make up 91% of it.</div>
        </div>
        {startHere && <Link className="btn primary wide big-btn" to={`/lesson/${startHere.id}`}>
          {s.stats.sessions ? 'Continue' : 'Start'}: {title(startHere)}
        </Link>}
        {otherNext && startHere !== otherNext && <Link className="btn wide" to={`/lesson/${otherNext.id}`}>{otherNext.kind === 'dua' ? '🤲 Duas' : '📖 Quran words'}: {title(otherNext)}</Link>}
        <div className="today">
          <GoalRing s={s} size={40} />
          <div className="small"><b>{todayXp(s)} / {s.goal} XP today</b><br /><span className="muted">{todayXp(s) >= s.goal ? `Goal reached · 🔥 ${liveStreak(s)}-day streak` : liveStreak(s) ? `Reach your goal to keep your ${liveStreak(s)}-day streak` : 'Reach your goal to start a streak'}</span></div>
        </div>
      </section>

      {due > 0 && <Link to="/practice/due" className="fading-card">
        <span className="fade-icon" aria-hidden>🍂</span>
        <div><b>{due} word{due > 1 ? 's are' : ' is'} fading</b><div className="small">Review now to keep {due > 1 ? 'them' : 'it'} in memory. Earns XP.</div></div>
        <span className="chev" aria-hidden>›</span>
      </Link>}

      <UnitBlock d={d} s={s} unit={LETTERS_UNIT} open={open.has(0)} onToggle={() => toggle(0)} optional={s.settings.readsArabic !== false} />
      {duaFirst ? [duaSection, quranSection] : [quranSection, duaSection]}
    </>
  )
}

function UnitBlock({ d, s, unit, open, onToggle, optional }: { d: Data; s: State; unit: Unit; open: boolean; onToggle: () => void; optional?: boolean }) {
  const done = unit.lessons.filter(l => s.lessons[l.id]?.crowns).length
  const locked = !isUnlocked(d, s, unit.lessons[0].id)
  const complete = done === unit.lessons.length
  const next = nextLesson(d, s, trackOf(unit.lessons[0]))
  const dua = unit.lessons[0].kind === 'dua'
  return (
    <section className={'unit' + (locked ? ' locked' : '') + (complete ? ' complete' : '')}>
      <button className="unit-head" onClick={onToggle} aria-expanded={open}>
        <span className={'unit-no' + (dua ? ' dua' : '')}>{unit.id === 0 ? '✍️' : complete ? '✓' : dua ? '🤲' : unit.id}</span>
        <span className="unit-title"><b>{unit.id === 0 || dua ? unit.title : `Unit ${unit.id}`}</b>{unit.id > 0 && !dua && <span className="small muted">{unit.title}</span>}{dua && <span className="small muted">{unit.lessons.length} lessons</span>}{optional && <span className="small muted">Optional · for new readers</span>}</span>
        <span className="unit-prog small">{done}/{unit.lessons.length}</span>
        <span className={'chev' + (open ? ' open' : '')} aria-hidden>›</span>
      </button>
      {open && <>
        {locked && unit.id > 1 && !dua && <div className="testout"><span className="small">Already know these words?</span><Link className="btn small-btn" to={`/test/${unit.id}`}>Test out ⏭</Link></div>}
        <ol className="path">
          {unit.lessons.map((l, i) => {
            const rec = s.lessons[l.id], open = isUnlocked(d, s, l.id), current = next?.id === l.id
            const icon = l.kind === 'checkpoint' ? '🏆' : l.kind === 'letters' ? 'ا' : l.kind === 'dua' && !rec?.crowns ? '🤲' : rec?.crowns ? '★' : '☆'
            const label = l.kind === 'lesson' ? l.words.slice(0, 2).map(id => d.byId.get(id)?.form).join(' · ') : l.title
            const node = <>
              <span className="node-circle" aria-hidden>{open ? icon : '🔒'}</span>
              {current && <span className="node-bubble">{rec ? 'NEXT' : 'START'}</span>}
              {!!rec?.crowns && <span className="crowns" aria-label={`${rec.crowns} crowns`}>{'👑'.repeat(rec.crowns)}</span>}
              <span className="node-label">{l.kind === 'lesson' ? <Ar>{label}</Ar> : label}</span>
            </>
            const cls = 'node ' + l.kind + (rec?.crowns ? ' done' : '') + (current ? ' current' : '') + (open ? '' : ' locked')
            const name = `${l.title}${rec?.crowns ? `, ${rec.crowns} crowns` : ''}${open ? '' : ', locked'}`
            return <li key={l.id} style={{ transform: `translateX(${OFFSETS[i % OFFSETS.length]}px)` }}>
              {open ? <Link className={cls} to={`/lesson/${l.id}`} aria-label={name}>{node}</Link> : <span className={cls} aria-label={name}>{node}</span>}
            </li>
          })}
        </ol>
      </>}
    </section>
  )
}
