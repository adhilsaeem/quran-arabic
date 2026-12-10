import { Link } from 'react-router-dom'
import { Ar, Strength } from '../components/bits'
import { gloss } from '../lib/data'
import { useData } from '../lib/DataContext'
import { dueIds, MAX_BOX, weakIds } from '../lib/game'
import { useStore } from '../lib/store'

export default function Review() {
  const d = useData()
  const s = useStore()
  const due = dueIds(s)
  const all = Object.keys(s.cards).length
  const weak = weakIds(s).slice(0, 8).map(id => d.byId.get(id)!).filter(Boolean)
  const boxes = Array.from({ length: MAX_BOX + 1 }, (_, b) => Object.values(s.cards).filter(c => c.box === b).length)
  return (
    <>
      <h1>Review</h1>
      <div className="review-hero card">
        {due.length ? <>
          <div className="end-emoji" aria-hidden>🍂</div>
          <h2>{due.length} word{due.length > 1 ? 's' : ''} to review</h2>
          <p className="muted">Words come back just before you'd forget them. A quick review keeps them strong.</p>
          <Link className="btn primary wide" to="/practice/due">Review {Math.min(15, due.length)} words</Link>
        </> : <>
          <div className="end-emoji" aria-hidden>🌳</div>
          <h2>All caught up</h2>
          <p className="muted">{all ? 'Nothing is due right now. Practise your weakest words for extra XP.' : 'Finish a lesson to start building your review deck.'}</p>
          {all > 0 && <Link className="btn primary wide" to="/practice/weak">Practise weak words</Link>}
        </>}
      </div>
      {all > 0 && <>
        <h2>Your word strength</h2>
        <div className="boxes">{boxes.map((n, b) => <div key={b} className="box-col"><div className="box-bar" style={{ height: `${Math.max(4, (n / all) * 120)}px` }} /><b>{n}</b><span className="small muted">{['new', 'weak', 'okay', 'good', 'strong', 'mastered'][b]}</span></div>)}</div>
        <h2>Needs practice</h2>
        <ul className="weak-list">{weak.map(w => <li key={w.id}><Ar className="med">{w.form}</Ar><span>{gloss(w)}</span><Strength box={s.cards[w.id]?.box} /></li>)}</ul>
      </>}
    </>
  )
}
