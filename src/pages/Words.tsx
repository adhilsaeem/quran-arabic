import { useDeferredValue, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Ar, Illustration, Speak, Strength } from '../components/bits'
import { bare, gloss, latin, posLabel, translit } from '../lib/data'
import { useData } from '../lib/DataContext'
import { useStore } from '../lib/store'

export default function Words() {
  const { words, roots } = useData()
  const s = useStore()
  const [q, setQ] = useState('')
  const [pos, setPos] = useState('')
  const [learned, setLearned] = useState<'' | 'yes' | 'no'>('')
  const [limit, setLimit] = useState(60)
  const dq = useDeferredValue(q)
  const res = useMemo(() => {
    const t = dq.trim(), en = t.toLowerCase(), ar = bare(t), lt = latin(t)
    return words.filter(w => (!pos || w.pos === pos)
      && (!learned || (learned === 'yes') === (w.id in s.cards))
      && (!t || gloss(w).toLowerCase().includes(en) || (lt && latin(w.tr).includes(lt)) || (ar && (bare(w.form).includes(ar) || bare(w.lemma).includes(ar) || (w.root ?? '').includes(ar)))))
  }, [words, dq, pos, learned, s.cards])
  return (
    <>
      <h1>All words <span className="muted small">{words.length.toLocaleString()} words · {roots.length.toLocaleString()} roots</span></h1>
      <div className="filters">
        <input className="search" type="search" autoFocus placeholder="Search English, transliteration, Arabic or root…" value={q} onChange={e => { setQ(e.target.value); setLimit(60) }} aria-label="Search words" />
        <select value={pos} onChange={e => setPos(e.target.value)} aria-label="Word type">
          <option value="">All types</option><option value="N">Nouns</option><option value="V">Verbs</option><option value="P">Particles</option><option value="PN">Names</option>
        </select>
        <select value={learned} onChange={e => setLearned(e.target.value as '' | 'yes' | 'no')} aria-label="Learned">
          <option value="">All words</option><option value="yes">Learned</option><option value="no">Not learned yet</option>
        </select>
      </div>
      <p className="small muted">{res.length.toLocaleString()} match{res.length === 1 ? '' : 'es'}</p>
      <ul className="word-list">
        {res.slice(0, limit).map(w => (
          <li key={w.id} className="word-row">
            <Illustration word={w} size={44} />
            <div className="wr-ar"><Ar className="med">{w.form}</Ar></div>
            <div className="wr-en"><b>{gloss(w)}</b><div className="muted small">{translit(w)} · {posLabel(w)} · {w.freq.toLocaleString()}×</div></div>
            <div className="wr-side">
              <Strength box={s.cards[w.id]?.box} />
              {w.root && <Link className="tag root" to={`/root/${w.root}`} aria-label={`Root ${w.root}`}><Ar>{w.root}</Ar></Link>}
              <Speak word={w} />
            </div>
          </li>))}
      </ul>
      {limit < res.length && <button className="btn wide" onClick={() => setLimit(limit + 120)}>Show more ({(res.length - limit).toLocaleString()} left)</button>}
    </>
  )
}
