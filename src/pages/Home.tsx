import { Link } from 'react-router-dom'
import { useData } from '../App'
import { dueWords, useProgress } from '../lib/progress'

export default function Home() {
  const { units, byId } = useData()
  const p = useProgress()
  const due = dueWords(p).length
  const flat = units.flatMap(u => u.lessons)
  const next = flat.find(l => !(l.id in p.lessons))
  return (
    <>
      <section className="hero">
        <h1>Learn Arabic through the Quran</h1>
        <p>Start with the words you meet most often. Each lesson teaches a handful of words, with a picture, the root, and a real verse.</p>
        <div className="row">
          {next && <Link className="btn primary" to={`/lesson/${next.id}`}>{Object.keys(p.lessons).length ? 'Continue' : 'Start'}: {next.title}</Link>}
          <Link className="btn" to="/alphabet">New to Arabic letters?</Link>
          {due > 0 && <Link className="btn" to="/review">Review {due} word{due > 1 ? 's' : ''}</Link>}
        </div>
      </section>
      {units.map(u => (
        <section key={u.id} className="unit">
          <h2>Unit {u.id} · {u.title}</h2>
          <div className="lessons">
            {u.lessons.map(l => {
              const done = l.id in p.lessons
              return (
                <Link key={l.id} to={`/lesson/${l.id}`} className={'lesson' + (done ? ' done' : '')}>
                  <strong>{done && '✓ '}{l.title}</strong>
                  <span className="ar small">{l.words.slice(0, 3).map(id => byId.get(id)!.lemma).join(' · ')}</span>
                </Link>
              )
            })}
          </div>
        </section>
      ))}
    </>
  )
}
