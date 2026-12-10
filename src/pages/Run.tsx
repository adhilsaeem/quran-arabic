import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Spinner } from '../components/bits'
import { toast } from '../components/game/Toast'
import SessionEnd from '../components/game/SessionEnd'
import Session, { type Outcome } from '../components/Session'
import { prefetch } from '../lib/audio'
import { isUnlocked, nextLesson, trackOf, useData } from '../lib/DataContext'
import { buildLesson, buildReview, buildTest, itemWords, type Item } from '../lib/exercises'
import { ACHIEVEMENTS, applySession, dueIds, weakIds, type SessionReward } from '../lib/game'
import { feedback } from '../lib/sound'
import { commitWith, getState } from '../lib/store'
import { Icon } from '../components/Icon'

type Mode = 'lesson' | 'practice' | 'test'

/** Runs a lesson (/lesson/:id), a practice session (/practice/:kind) or a unit test-out (/test/:unit). */
export default function Run({ mode }: { mode: Mode }) {
  const { id = '' } = useParams()
  const d = useData()
  const nav = useNavigate()
  const [items, setItems] = useState<Item[] | null>(null)
  const [err, setErr] = useState(false)
  const [end, setEnd] = useState<{ reward: SessionReward; out: Outcome; refreshed: number } | null>(null)
  const [round, setRound] = useState(0)

  const entry = mode === 'lesson' ? d.lessonById.get(id) : undefined
  const unit = mode === 'test' ? d.units.find(u => u.id === Number(id)) : undefined
  // a prayer/dua lesson can also be opened from the duas library, before the path reaches it
  const locked = mode === 'lesson' && entry && entry.lesson.kind !== 'dua' && !isUnlocked(d, getState(), id)
  const [dueAtStart, setDueAtStart] = useState<Set<number>>(new Set())

  useEffect(() => {
    let live = true
    setItems(null); setEnd(null); setErr(false)
    const s = getState()
    setDueAtStart(new Set(dueIds(s)))
    let p: Promise<Item[]>
    if (mode === 'lesson') p = entry ? buildLesson(d, s, entry.lesson) : Promise.resolve([])
    else if (mode === 'test') p = unit ? buildTest(d, unit.lessons.filter(l => l.kind === 'lesson').flatMap(l => l.words)) : Promise.resolve([])
    else {
      const due = dueIds(s).slice(0, 15)
      p = buildReview(d, s, id === 'due' && due.length ? due : weakIds(s).slice(0, 12))
    }
    p.then(its => { if (!live) return; setItems(its); prefetch(its.flatMap(itemWords).concat(its.flatMap(i => i.t === 'word' ? [i.word.id] : []))) }, () => live && setErr(true))
    return () => { live = false }
  }, [mode, id, round])

  if (mode === 'lesson' && !entry) return <Missing what="Lesson" />
  if (mode === 'test' && !unit) return <Missing what="Unit" />
  if (locked) return <div className="center-page"><div className="end-badge locked" aria-hidden><Icon name="lock" /></div><h1>This lesson is locked</h1><p className="muted">Finish the lessons before it first, or take the unit's test-out from the Learn page.</p><Link className="btn primary" to="/">Back to Learn</Link></div>
  if (err) return <div className="center-page"><h1>Couldn't load this session</h1><p className="muted">Check your connection and try again.</p><button className="btn primary" onClick={() => setRound(r => r + 1)}>Retry</button></div>
  if (!items) return <div className="center-page"><Spinner label="Preparing your session…" /></div>
  if (!items.length) return <div className="center-page"><div className="end-badge" aria-hidden><Icon name="sprout" /></div><h1>Nothing to practise yet</h1><p className="muted">Finish a lesson first, then come back to review its words.</p><Link className="btn primary" to="/">Start learning</Link></div>

  const finish = (out: Outcome) => {
    const passLessons = mode === 'test' && unit ? d.units.filter(u => u.id <= unit.id).flatMap(u => u.lessons.map(l => l.id)) : undefined
    // progress is kept once per word: a dua word that is also a Quran word counts for the Quran word
    const words: Record<number, boolean> = {}
    for (const [id, ok] of Object.entries(out.words)) { const c = d.canon(+id); words[c] = (words[c] ?? true) && ok }
    const reward = commitWith(s => applySession(s, { ...out, words, lessonId: entry?.lesson.id, passLessons }, d.cov))
    feedback('done')
    for (const a of reward.newAchievements) { const x = ACHIEVEMENTS.find(y => y.id === a)!; toast({ icon: x.icon, title: `Achievement: ${x.name}`, body: x.desc }) }
    setEnd({ reward, out, refreshed: Object.keys(words).filter(id => dueAtStart.has(+id)).length })
  }

  if (end) {
    const s = getState()
    const next = end.reward.passed && mode !== 'practice' ? nextLesson(d, s, entry ? trackOf(entry.lesson) : 'course') : undefined
    return <SessionEnd reward={end.reward} refreshed={end.refreshed} ms={end.out.ms} bestCombo={end.out.bestCombo} practice={mode === 'practice'}
      onRetry={() => setRound(r => r + 1)}
      nextLabel={next ? 'Next lesson →' : 'Continue'}
      onNext={() => nav(next ? `/lesson/${next.id}` : '/', { replace: true })} />
  }
  return <Session key={round} items={items} onFinish={finish} onQuit={() => nav('/')} />
}

const Missing = ({ what }: { what: string }) => <div className="center-page"><h1>{what} not found</h1><Link className="btn primary" to="/">Back to Learn</Link></div>
