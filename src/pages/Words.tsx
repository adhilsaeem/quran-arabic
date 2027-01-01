import { useDeferredValue, useMemo, useState } from 'react'
import { Icon } from '../components/Icon'
import { openForms } from '../components/WordCard'
import type { Word } from '../lib/data'
import { Link } from 'react-router-dom'
import { Ar, Illustration, Speak, Strength } from '../components/bits'
import { bare, gloss, latin, posLabel, translit } from '../lib/data'
import { useData } from '../lib/DataContext'
import { useStore } from '../lib/store'
import { t } from '../lib/i18n'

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
    const q1 = dq.trim(), en = q1.toLowerCase(), ar = bare(q1), lt = latin(q1)
    // feminine words that show as a form of their masculine word (مُؤْمِنَة under مُؤْمِن)
    const asForm = (w: Word) => !!w.femOf && !!formsOf.get(w.femOf)?.some(f => f.pos !== 'V' && f.cats!.includes('fem'))
    return words.filter(w => !asForm(w) && (!pos || w.pos === pos)
      && (!learned || (learned === 'yes') === (w.id in s.cards))
      && (!q1 || gloss(w).toLowerCase().includes(en) || (lt && latin(w.tr).includes(lt)) || (ar && (bare(w.form).includes(ar) || bare(w.lemma).includes(ar) || (w.root ?? '').includes(ar)))))
  }, [words, formsOf, dq, pos, learned, s.cards])
  const TYPES = [['', t('All')], ['N', t('Nouns')], ['V', t('Verbs')], ['P', t('Particles')], ['PN', t('Names')]] as const
  return (
    <div className="list-page">
      <h1>{t('Words')}</h1>
      <p className="caption-sm">{t('{w} words · {r} roots', { w: words.length.toLocaleString(), r: roots.length.toLocaleString() })}</p>
      <label className="search-field"><Icon name="search" /><input type="search" autoFocus placeholder={t('English, Arabic, transliteration or root')} value={q} onChange={e => { setQ(e.target.value); setLimit(60) }} aria-label={t('Search words')} /></label>
      <div className="segmented" role="radiogroup" aria-label={t('Word type')}>
        {TYPES.map(([v, l]) => <button key={v} role="radio" aria-checked={pos === v} className={pos === v ? 'on' : ''} onClick={() => setPos(v)}>{l}</button>)}
      </div>
      <div className="list-meta">
        <span className="small muted">{res.length === 1 ? t('1 match') : t('{n} matches', { n: res.length.toLocaleString() })}</span>
        <select value={learned} onChange={e => setLearned(e.target.value as '' | 'yes' | 'no')} aria-label={t('Learned')}>
          <option value="">{t('All words')}</option><option value="yes">{t('Learned')}</option><option value="no">{t('Not learned yet')}</option>
        </select>
      </div>
      <ul className="group word-list">
        {res.slice(0, limit).map(w => <WordRow key={w.id} w={w} box={s.cards[w.id]?.box} forms={openForms(formsOf.get(w.id) ?? [], s)} open={open === w.id} toggle={() => setOpen(open === w.id ? null : w.id)} />)}
      </ul>
      {limit < res.length && <button className="btn wide" onClick={() => setLimit(limit + 120)}>{t('Show more ({n} left)', { n: (res.length - limit).toLocaleString() })}</button>}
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
        <div className="wr-en"><b>{gloss(w)}</b><div className="muted small">{translit(w)} · {posLabel(w)} · {(w.own ?? w.freq).toLocaleString()}×</div></div>
        <div className="wr-side">
          <Strength box={box} />
          {w.root && <Link className="tag root" to={`/root/${w.root}`} aria-label={t('Root {root}', { root: w.root })}><Ar>{w.root}</Ar></Link>}
          <Speak word={w} />
          {forms.length > 0 && toggle && <button className="icon-btn more" onClick={toggle} aria-expanded={!!open} aria-label={forms.length === 1 ? t('1 other form') : t('{n} other forms', { n: forms.length })}><Icon name="chev" /></button>}
        </div>
      </div>
      {open && <ul className="wr-forms">{forms.map(f => <li key={f.id}><Ar className="med">{f.form}</Ar><span><b>{gloss(f)}</b><span className="muted small">{translit(f)}</span></span><Speak word={f} /></li>)}</ul>}
    </li>
  )
}
