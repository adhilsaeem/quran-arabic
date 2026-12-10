import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { gloss, loadVerse, posLabel, translit, type Verse, type Word } from '../lib/data'
import { Ar, Illustration, Speak } from './bits'

/** A real verse that uses the word, with the word highlighted. */
export function Example({ word, refKey }: { word: Word; refKey: string }) {
  const [state, setState] = useState<{ ref: string; v: Verse | null; err?: boolean } | null>(null)
  useEffect(() => {
    let live = true
    loadVerse(refKey).then(v => live && setState({ ref: refKey, v }), () => live && setState({ ref: refKey, v: null, err: true }))
    return () => { live = false }
  }, [refKey])
  if (!state || state.ref !== refKey) return <div className="example skeleton" aria-busy="true"><div /><div /></div>
  if (!state.v) return state.err ? <div className="example muted small">Couldn't load the verse. Check your connection.</div> : null
  return (
    <figure className="example">
      <div className="ar verse" dir="rtl" lang="ar">{state.v.w.map((w, i) => <span key={i} className={w[1] === word.id ? 'hl' : ''}>{w[0]} </span>)}</div>
      <figcaption>
        <div className="verse-en">{state.v.t}</div>
        <div className="ref">Quran {refKey}</div>
      </figcaption>
    </figure>
  )
}

export default function WordCard({ word, compact }: { word: Word; compact?: boolean }) {
  const [i, setI] = useState(0)
  const showLemma = word.lemma && word.lemma !== word.form
  return (
    <article className="card word-card">
      {!compact && <div className="new-badge">New word</div>}
      <Illustration word={word} size={compact ? 72 : 96} />
      <div className="headword"><Ar className="big">{word.form}</Ar><Speak word={word} big /></div>
      <div className="translit">{translit(word)}</div>
      <div className="meaning">{gloss(word)}</div>
      <div className="tags">
        <span className="tag">{posLabel(word)}</span>
        <span className="tag">{word.freq.toLocaleString()}× in the Quran</span>
        {showLemma && <span className="tag">dictionary form <Ar>{word.lemma}</Ar></span>}
        {word.root && <Link className="tag root" to={`/root/${word.root}`}>root <Ar>{word.root.split('').join(' ')}</Ar></Link>}
      </div>
      {word.ex.length > 0 && <>
        <Example word={word} refKey={word.ex[i]} />
        {word.ex.length > 1 && <button className="link" onClick={() => setI((i + 1) % word.ex.length)}>Show another verse</button>}
      </>}
    </article>
  )
}
