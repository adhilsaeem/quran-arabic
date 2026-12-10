import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { gloss, loadVerse, posLabel, translit, type Verse, type Word } from '../lib/data'
import { Ar, Illustration, Speak } from './bits'
import { Icon } from './Icon'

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

/** The verses that use the word, side by side: swipe across the box (or use the arrow keys) for the next one.
 *  The dots show where you are; they appear while swiping (and briefly at first, as a hint), then fade away. */
export function Examples({ word }: { word: Word }) {
  const [i, setI] = useState(0)
  const [awake, setAwake] = useState(word.ex.length > 1)
  const track = useRef<HTMLDivElement>(null)
  const timer = useRef(0)
  const refs = word.ex
  const wake = (ms = 1200) => { setAwake(true); clearTimeout(timer.current); timer.current = window.setTimeout(() => setAwake(false), ms) }
  useEffect(() => { if (refs.length > 1) wake(1800); return () => clearTimeout(timer.current) }, [refs.length])
  const go = (k: number) => { const el = track.current; if (el) el.scrollTo({ left: k * el.clientWidth, behavior: 'smooth' }) }
  return (
    <div className="examples">
      <div className="ex-track" ref={track} onScroll={e => { const el = e.currentTarget; setI(Math.round(el.scrollLeft / Math.max(1, el.clientWidth))); if (refs.length > 1) wake() }}
        role="region" aria-roledescription="carousel" aria-label={`Verses with this word: ${i + 1} of ${refs.length}`} tabIndex={0}
        onKeyDown={e => { if (e.key === 'ArrowRight') go(Math.min(refs.length - 1, i + 1)); if (e.key === 'ArrowLeft') go(Math.max(0, i - 1)) }}>
        {refs.map((r, k) => <div key={r} className="ex-slide" aria-hidden={k !== i}><Example word={word} refKey={r} load={Math.abs(k - i) <= 1} /></div>)}
      </div>
      {refs.length > 1 && <div className={'ex-dots' + (awake ? ' awake' : '')} aria-hidden>
        {refs.map((r, k) => <i key={r} className={k === i ? 'on' : ''} />)}
      </div>}
    </div>
  )
}

export default function WordCard({ word, compact }: { word: Word; compact?: boolean }) {
  return (
    <article className={'card word-card' + (compact ? ' compact' : '')}>
      {!compact && <div className="new-badge"><Icon name="sparkle" /> New</div>}
      {word.img && <Illustration word={word} size={compact ? 64 : 88} />}
      <div className="headword"><Ar className="big">{word.form}</Ar><Speak word={word} big /></div>
      <div className="translit">{translit(word)}</div>
      <div className="meaning">{gloss(word)}</div>
      <div className="tags">
        <span className="tag">{posLabel(word)}</span>
        <span className="tag" title={`${word.freq.toLocaleString()} times in the Quran`}><Icon name="book" /> {word.freq.toLocaleString()}×</span>
        {word.root && <Link className="tag root" to={`/root/${word.root}`} title="Word root: see its family"><Icon name="root" /> <Ar>{word.root.split('').join(' ')}</Ar></Link>}
      </div>
      {word.ex.length > 0 && <Examples word={word} />}
    </article>
  )
}
