import { useMemo, useState } from 'react'
import { clean, type Word } from '../lib/data'
import { grade } from '../lib/progress'
import { makeQuiz } from '../lib/quiz'
import { Ar, Illustration, Speak } from './bits'

export default function Quiz({ targets, pool, onDone }: { targets: Word[]; pool: Word[]; onDone: (score: number) => void }) {
  const qs = useMemo(() => makeQuiz(targets, pool), [targets, pool])
  const [i, setI] = useState(0)
  const [picked, setPicked] = useState<number | null>(null)
  const [score, setScore] = useState(0)
  const q = qs[i]
  const answer = (w: Word) => {
    if (picked !== null) return
    const ok = w.id === q.word.id
    setPicked(w.id); if (ok) setScore(s => s + 1)
    grade(q.word.id, ok)
  }
  const next = () => { picked !== null && (i + 1 < qs.length ? (setI(i + 1), setPicked(null)) : onDone(Math.round(100 * (score) / qs.length))) }
  return (
    <div className="quiz">
      <div className="progressbar"><div style={{ width: `${(i / qs.length) * 100}%` }} /></div>
      {q.kind === 'meaning' && <><p className="muted">What does this mean?</p><div className="row center nomargin"><Ar className="big">{q.word.form}</Ar><Speak word={q.word} big /></div></>}
      {q.kind === 'reverse' && <><p className="muted">Which Arabic word means…</p><div className="meaning">{clean(q.word.en)}</div></>}
      {q.kind === 'picture' && <><p className="muted">Which word matches the picture?</p><Illustration word={q.word} /></>}
      <div className="options">
        {q.options.map(o => {
          const cls = picked === null ? '' : o.id === q.word.id ? 'right' : o.id === picked ? 'wrong' : 'dim'
          return <button key={o.id} className={'opt ' + cls} onClick={() => answer(o)}>
            {q.kind === 'meaning' ? clean(o.en) : <Ar className="optar">{o.form}</Ar>}
          </button>
        })}
      </div>
      {picked !== null && <Speak word={q.word} />}
      {picked !== null && <button className="btn primary" onClick={next}>{i + 1 < qs.length ? 'Next' : 'Finish'}</button>}
    </div>
  )
}
