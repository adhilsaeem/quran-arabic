import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useData } from '../App'
import { Ar, Speak } from '../components/bits'
import { clean, posLabel } from '../lib/data'

export default function Words() {
  const { words, roots } = useData()
  const [q, setQ] = useState('')
  const [pos, setPos] = useState('')
  const [limit, setLimit] = useState(100)
  const res = useMemo(() => {
    const s = q.trim().toLowerCase()
    return words.filter(w => (!pos || w.pos === pos) && (!s || clean(w.en).toLowerCase().includes(s) || w.tr.toLowerCase().includes(s) || w.lemma.includes(s) || (w.root ?? '').includes(s)))
  }, [words, q, pos])
  return (
    <>
      <h1>All words <span className="muted small">({words.length} lemmas · {roots.length} roots)</span></h1>
      <div className="row">
        <input className="search" placeholder="Search English, transliteration, Arabic or root…" value={q} onChange={e => { setQ(e.target.value); setLimit(100) }} />
        <select value={pos} onChange={e => setPos(e.target.value)}>
          <option value="">All types</option><option value="N">Nouns</option><option value="V">Verbs</option><option value="P">Particles</option><option value="PN">Names</option>
        </select>
      </div>
      <table className="words"><tbody>
        {res.slice(0, limit).map(w => (
          <tr key={w.id}>
            <td>{w.img ?? ''}</td>
            <td><Ar className="med">{w.form}</Ar> <Speak word={w} /></td>
            <td>{clean(w.en)}<div className="muted small">{w.tr} · {posLabel(w)}</div></td>
            <td>{w.root && <Link to={`/root/${w.root}`}><Ar>{w.root}</Ar></Link>}</td>
            <td className="muted">{w.freq}×</td>
          </tr>))}
      </tbody></table>
      {limit < res.length && <button className="btn" onClick={() => setLimit(limit + 200)}>Show more ({res.length - limit} left)</button>}
    </>
  )
}
