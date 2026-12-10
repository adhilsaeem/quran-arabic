import { Link, useParams } from 'react-router-dom'
import { useData } from '../App'
import { Ar, Illustration, Speak } from '../components/bits'
import { Example } from '../components/WordCard'
import { clean, posLabel } from '../lib/data'

export default function RootPage() {
  const { root } = useParams()
  const { roots, byId } = useData()
  const r = roots.find(x => x.root === root)
  if (!r) return <p>Root not found. <Link to="/words">Browse words</Link></p>
  const ws = r.words.map(id => byId.get(id)!)
  return (
    <>
      <p className="muted"><Link to="/words">← All words</Link></p>
      <h1>Root <Ar className="big">{r.root.split('').join(' ')}</Ar></h1>
      <p className="muted">Appears {r.freq}× in the Quran across {ws.length} word{ws.length > 1 ? 's' : ''}. Arabic words are built from 3-letter roots; words sharing a root share a core meaning.</p>
      {ws.map(w => (
        <div key={w.id} className="rootword">
          <Illustration word={w} size={56} />
          <div>
            <Ar className="med">{w.form}</Ar> <Speak word={w} /> <strong>{clean(w.en)}</strong>
            <div className="muted small">{w.tr} · {posLabel(w)} · {w.freq}×</div>
            {w.ex[0] && <Example word={w} refKey={w.ex[0]} />}
          </div>
        </div>))}
    </>
  )
}
