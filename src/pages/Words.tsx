import { useDeferredValue, useMemo, useState } from 'react'
import { Icon } from '../components/Icon'
import { openForms } from '../components/WordCard'
import type { Word } from '../lib/data'
import { Link } from 'react-router-dom'
import { Ar, Illustration, Speak, Strength } from '../components/bits'
import { bare, gloss, latin, posLabel, translit } from '../lib/data'
import { useData } from '../lib/DataContext'
import { useStore } from '../lib/store'

export default function Words() {
  const { words, roots, formsOf } = useData()
  const [open, setOpen] = useState<number | null>(null)
  const s = useStore()
  const [q, setQ] = useState('')
  const [pos, setPos] = useState('')
  const [learned, setLearned] = useState<'' | 'yes' | 'no'>('')
  const [limit, setLimit] = useState(60)
  const dq = useDeferredValue(q)
  const res = useMemo(() => {
    const t = dq.trim(), en = t.toLowerCase(), ar = bare(t), lt = latin(t)
    // feminine words that show as a form of their masculine word (مُؤْمِنَة under مُؤْمِن)
    const asForm = (w: Word) => !!w.femOf && !!formsOf.get(w.femOf)?.some(f => f.pos !== 'V' && f.cats!.includes('fem'))
    return words.filter(w => !asForm(w) && (!pos || w.pos === pos)
      && (!learned || (learned === 'yes') === (w.id in s.cards))
      && (!t || gloss(w).toLowerCase().includes(en) || (lt && latin(w.tr).includes(lt)) || (ar && (bare(w.form).includes(ar) || bare(w.lemma).includes(ar) || (w.root ?? '').includes(ar)))))
  }, [words, formsOf, dq, pos, learned, s.cards])
  const TYPES = [['', 'All'], ['N', 'Nouns'], ['V', 'Verbs'], ['P', 'Particles'], ['PN', 'Names']] as const
  return (
    <div className="list-page">
      <h1>Words</h1>
      <p className="caption-sm">{words.length.toLocaleString()} words · {roots.length.toLocaleString()} roots</p>
      <label className="search-field"><Icon name="search" /><input type="search" autoFocus placeholder="English, Arabic, transliteration or root" value={q} onChange={e => { setQ(e.target.value); setLimit(60) }} aria-label="Search words" /></label>
      <div className="segmented" role="radiogroup" aria-label="Word type">
        {TYPES.map(([v, l]) => <button key={v} role="radio" aria-checked={pos === v} className={pos === v ? 'on' : ''} onClick={() => setPos(v)}>{l}</button>)}
      </div>
      <div className="list-meta">
        <span className="small muted">{res.length.toLocaleString()} match{res.length === 1 ? '' : 'es'}</span>
        <select value={learned} onChange={e => setLearned(e.target.value as '' | 'yes' | 'no')} aria-label="Learned">
          <option value="">All words</option><option value="yes">Learned</option><option value="no">Not learned yet</option>
        </select>
      </div>
      <ul className="group word-list">
        {res.slice(0, limit).map(w => <WordRow key={w.id} w={w} box={s.cards[w.id]?.box} forms={openForms(formsOf.get(w.id) ?? [], s)} open={open === w.id} toggle={() => setOpen(open === w.id ? null : w.id)} />)}
      </ul>
      {limit < res.length && <button className="btn wide" onClick={() => setLimit(limit + 120)}>Show more ({(res.length - limit).toLocaleString()} left)</button>}
    </div>
  )
}

/** One word in a list; a word with forms the learner can read opens to show them. */
export function WordRow({ w, box, forms, open, toggle }: { w: Word; box?: number; forms: Word[]; open?: boolean; toggle?: () => void }) {
  return (
    <li className={'word-row' + (open ? ' open' : '')}>
      <div className="wr-main">
        <Illustration word={w} size={44} />
        <div className="wr-ar"><Ar className="med">{w.form}</Ar></div>
        <div className="wr-en"><b>{gloss(w)}</b><div className="muted small">{translit(w)} · {posLabel(w)} · {w.freq.toLocaleString()}×</div></div>
        <div className="wr-side">
          <Strength box={box} />
          {w.root && <Link className="tag root" to={`/root/${w.root}`} aria-label={`Root ${w.root}`}><Ar>{w.root}</Ar></Link>}
          <Speak word={w} />
          {forms.length > 0 && toggle && <button className="icon-btn more" onClick={toggle} aria-expanded={!!open} aria-label={`${forms.length} other forms`}><Icon name="chev" /></button>}
        </div>
      </div>
      {open && <ul className="wr-forms">{forms.map(f => <li key={f.id}><Ar className="med">{f.form}</Ar><span><b>{gloss(f)}</b><span className="muted small"> {translit(f)}</span></span><Speak word={f} /></li>)}</ul>}
    </li>
  )
}
