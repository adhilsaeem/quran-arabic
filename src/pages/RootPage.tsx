import { Link, useParams } from 'react-router-dom'
import { Ar, Illustration, Speak, Strength } from '../components/bits'
import { Example } from '../components/WordCard'
import { gloss, posLabel, translit } from '../lib/data'
import { useData } from '../lib/DataContext'
import { useStore } from '../lib/store'

export default function RootPage() {
  const { root = '' } = useParams()
  const { rootOf, byId } = useData()
  const s = useStore()
  const r = rootOf.get(root)
  if (!r) return <p>Root not found. <Link to="/words">Browse words</Link></p>
  const ws = r.words.map(id => byId.get(id)!).filter(Boolean)
  const known = ws.filter(w => w.id in s.cards).length
  return (
    <>
      <p className="muted"><Link to="/words">← All words</Link></p>
      <h1 className="root-title">Root <Ar className="big">{r.root.split('').join(' ')}</Ar></h1>
      <p className="muted">Appears {r.freq.toLocaleString()}× in the Quran across {ws.length} word{ws.length > 1 ? 's' : ''}. You've learned {known} of them. Arabic words grow from roots of usually three letters; words sharing a root share a core meaning.</p>
      {ws.map(w => (
        <div key={w.id} className="rootword card">
          <div className="rw-head">
            <Illustration word={w} size={56} />
            <div><Ar className="med">{w.form}</Ar> <Speak word={w} /> <strong>{gloss(w)}</strong>
              <div className="muted small">{translit(w)} · {posLabel(w)} · {w.freq.toLocaleString()}× <Strength box={s.cards[w.id]?.box} /></div></div>
          </div>
          {w.ex[0] && <Example word={w} refKey={w.ex[0]} />}
        </div>))}
    </>
  )
}
