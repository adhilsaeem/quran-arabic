import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import DuaText, { useDuaPlayer } from '../components/DuaText'
import Confetti from '../components/game/Confetti'
import { toast } from '../components/game/Toast'
import type { Dua } from '../lib/data'
import { lessonsWithDua, useData } from '../lib/DataContext'
import { awardDhikr, dayKey } from '../lib/game'
import { feedback } from '../lib/sound'
import { commitWith, useStore } from '../lib/store'
import { Icon } from '../components/Icon'

export default function DuaPage() {
  const { id = '' } = useParams()
  const d = useData()
  const dua = d.duaById.get(id)
  if (!dua) return <div className="center-page"><h1>Dua not found</h1><Link className="btn primary" to="/duas">All duas</Link></div>
  return <DuaView key={dua.id} dua={dua} />
}

function DuaView({ dua }: { dua: Dua }) {
  const d = useData()
  const s = useStore()
  const all = dua.lines.map((_, i) => i)
  const p = useDuaPlayer(dua, all)
  const [showTr, setShowTr] = useState(true)
  const [party, setParty] = useState(0)
  const cat = d.cats.find(c => c.id === dua.cat)
  const doneToday = s.dhikr[dua.id] === dayKey(Date.now())
  const lesson = lessonsWithDua(d, dua.id)[0]

  const finish = () => {
    const xp = commitWith(st => awardDhikr(st, dua.id))
    feedback('done'); setParty(n => n + 1)
    toast(xp ? { icon: 'heart', title: `+${xp} XP`, body: 'May Allah accept it.' } : { icon: 'heart', title: 'Done', body: 'Already counted today. May Allah accept it.' })
  }
  // count stages: each counted line, or the whole dua repeated
  const stages = dua.cat === 'adhan' ? [] : dua.lines.map((l, i) => ({ line: i, n: l.count ?? 0 })).filter(x => x.n > 1)
  if (!stages.length && dua.count && dua.count > 1) stages.push({ line: -1, n: dua.count })

  return (
    <article className="dua-page">
      {party > 0 && <Confetti key={party} />}
      <Link to="/duas" className="back small"><Icon name="back" /> {cat ? cat.title : 'All duas'}</Link>
      <h1>{dua.title}</h1>
      <p className="muted">{dua.when}</p>
      <div className="dua-actions">
        {p.canPlay && <button className="btn primary" onClick={p.play}>{p.active ? '■ Stop' : p.byVerse ? '▶ Play recitation' : '▶ Play word by word'}</button>}
        <button className="btn" onClick={() => setShowTr(t => !t)} aria-pressed={showTr}>{showTr ? 'Hide' : 'Show'} transliteration</button>
        {lesson && <Link className="btn" to={`/lesson/${lesson.id}`}><Icon name="pen" /> Learn its words</Link>}
      </div>
      {p.missing > 0 && !p.byVerse && <p className="small muted">Some words have no recording yet and are skipped when playing.</p>}
      <div className="card"><DuaText dua={dua} lines={all} step={p.step} showTr={showTr} /></div>
      {stages.length ? <Counter key={dua.id} dua={dua} stages={stages} onDone={finish} />
        : <button className={'btn wide' + (doneToday ? '' : ' primary')} onClick={finish}>{doneToday ? <><Icon name="check" /> Recited today</> : 'I recited it'}</button>}
      {dua.src && <p className="small muted">Source: {dua.src}</p>}
    </article>
  )
}

/** Tasbih counter: tap the bead for each repetition; moves through each counted phrase in turn. */
function Counter({ dua, stages, onDone }: { dua: Dua; stages: { line: number; n: number }[]; onDone: () => void }) {
  const d = useData()
  const [k, setK] = useState(0)
  const [n, setN] = useState(0)
  const done = k >= stages.length
  const st = stages[Math.min(k, stages.length - 1)]
  const label = st.line < 0 ? dua.title : dua.lines[st.line].w.slice(0, 3).map(id => d.byId.get(id)?.form).join(' ')
  const tap = () => {
    if (done) return
    const m = n + 1
    if (m < st.n) { setN(m); feedback('tap'); return }
    if (k + 1 < stages.length) { setK(k + 1); setN(0); feedback('right'); return }
    setK(k + 1); setN(m); onDone()
  }
  return (
    <section className="counter card">
      <div className="counter-stage small muted">{done ? 'Complete' : stages.length > 1 ? `Phrase ${k + 1} of ${stages.length}` : 'Tap for each repetition'}</div>
      {!done && <div className="counter-label ar" lang="ar" dir="rtl">{label}</div>}
      <button className={'bead' + (done ? ' done' : '')} onClick={tap} aria-label={done ? 'Complete' : `Count: ${n} of ${st.n}`}>
        <span className="bead-n">{done ? <Icon name="check" /> : n}</span><span className="bead-of">{done ? '' : `of ${st.n}`}</span>
      </button>
      <div className="counter-dots" aria-hidden>{stages.map((_, i) => <i key={i} className={i < k ? 'on' : i === k ? 'cur' : ''} />)}</div>
      <button className="link small" onClick={() => { setK(0); setN(0) }}>Reset</button>
    </section>
  )
}
