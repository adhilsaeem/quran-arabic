import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { gloss, loadVerse, posLabel, translit, type Verse, type Word } from '../lib/data'
import { Ar, Illustration, Speak } from './bits'

/** A real verse that uses the word, with the word highlighted. Loads when `load` is true (swiped to, or next to it). */
export function Example({ word, refKey, load = true }: { word: Word; refKey: string; load?: boolean }) {
  const [state, setState] = useState<{ ref: string; v: Verse | null; err?: boolean } | null>(null)
  useEffect(() => {
    if (!load) return
    let live = true
    loadVerse(refKey).then(v => live && setState({ ref: refKey, v }), () => live && setState({ ref: refKey, v: null, err: true }))
    return () => { live = false }
  }, [refKey, load])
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

/** The verses that use the word, side by side: swipe across the box (or tap a dot) to see the next one. */
export function Examples({ word }: { word: Word }) {
  const [i, setI] = useState(0)
  const track = useRef<HTMLDivElement>(null)
  const refs = word.ex
  const go = (k: number) => { const el = track.current; if (el) el.scrollTo({ left: k * el.clientWidth, behavior: 'smooth' }) }
  return (
    <div className="examples">
      <div className="ex-track" ref={track} onScroll={e => { const el = e.currentTarget; setI(Math.round(el.scrollLeft / Math.max(1, el.clientWidth))) }}
        role="region" aria-roledescription="carousel" aria-label={`Verses with this word: ${i + 1} of ${refs.length}. Swipe for more.`} tabIndex={0}
        onKeyDown={e => { if (e.key === 'ArrowRight') go(Math.min(refs.length - 1, i + 1)); if (e.key === 'ArrowLeft') go(Math.max(0, i - 1)) }}>
        {refs.map((r, k) => <div key={r} className="ex-slide" aria-hidden={k !== i}><Example word={word} refKey={r} load={Math.abs(k - i) <= 1} /></div>)}
      </div>
      {refs.length > 1 && <div className="ex-dots" role="group" aria-label="Choose a verse">
        {refs.map((r, k) => <button key={r} className={k === i ? 'on' : ''} onClick={() => go(k)} aria-label={`Verse ${k + 1}`} aria-current={k === i} />)}
        <span className="small muted">swipe ‹ ›</span>
      </div>}
    </div>
  )
}

export default function WordCard({ word, compact }: { word: Word; compact?: boolean }) {
  const showLemma = word.lemma && word.lemma !== word.form
  // A real picture sits beside the word; the calligraphy tile would only repeat the word, so it's left out here.
  const pic = !!word.img
  return (
    <article className={'card word-card' + (compact ? ' compact' : '')}>
      {!compact && <div className="new-badge">New word</div>}
      <div className="wc-top">
        {pic && <Illustration word={word} size={compact ? 64 : 76} />}
        <div className="wc-main">
          <div className="headword"><Ar className="big">{word.form}</Ar><Speak word={word} big /></div>
          <div className="translit">{translit(word)}</div>
        </div>
      </div>
      <div className="meaning">{gloss(word)}</div>
      <div className="tags">
        <span className="tag">{posLabel(word)} · {word.freq.toLocaleString()}× in the Quran</span>
        {showLemma && <span className="tag">dict. <Ar>{word.lemma}</Ar></span>}
        {word.root && <Link className="tag root" to={`/root/${word.root}`}>root <Ar>{word.root.split('').join(' ')}</Ar></Link>}
      </div>
      {word.ex.length > 0 && <Examples word={word} />}
    </article>
  )
}
