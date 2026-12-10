import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useData } from '../App'
import Quiz from '../components/Quiz'
import { dueWords, useProgress } from '../lib/progress'

export default function Review() {
  const { byId, words } = useData()
  const p = useProgress()
  const [started, setStarted] = useState<number[] | null>(null)
  const [done, setDone] = useState(false)
  const due = useMemo(() => dueWords(p).slice(0, 15), [p])
  const targets = useMemo(() => (started ?? []).map(id => byId.get(id)!), [started, byId])
  const pool = useMemo(() => words.slice(0, 1500), [words])
  if (done) return <div className="result"><h2>Review complete ✅</h2><Link className="btn primary" to="/">Back to lessons</Link></div>
  if (started) return <Quiz targets={targets} pool={pool} onDone={() => setDone(true)} />
  return (
    <div className="result">
      <h2>Review</h2>
      {due.length === 0 ? <p>Nothing due right now. Finish a lesson to add words to your review.</p>
        : <><p>{due.length} word{due.length > 1 ? 's' : ''} ready to review.</p><button className="btn primary" onClick={() => setStarted(due)}>Start review</button></>}
    </div>
  )
}
