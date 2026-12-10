import { useEffect, useRef, useState } from 'react'
import { gloss, loadVerse, posLabel, translit, type Verse, type Word } from '../lib/data'
import { Ar, Illustration, Speak } from './bits'
import { Icon } from './Icon'
import { useData } from '../lib/DataContext'
import { useStore } from '../lib/store'
import { Strength } from './bits'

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
  // slides are one track-width apart plus the gap between them
  const step = (el: HTMLElement) => el.clientWidth + (parseFloat(getComputedStyle(el).columnGap) || 0)
  const go = (k: number) => { const el = track.current; if (el) el.scrollTo({ left: k * step(el), behavior: 'smooth' }) }
  return (
    <div className="examples">
      <div className="ex-track" ref={track} onScroll={e => { const el = e.currentTarget; setI(Math.round(el.scrollLeft / Math.max(1, step(el)))); if (refs.length > 1) wake() }}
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
  const [root, setRoot] = useState(false)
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
        {word.root && <button type="button" className="tag root" onClick={() => setRoot(true)} aria-label="Word family (root)"><Icon name="root" /> <Ar>{word.root.split('').join(' ')}</Ar></button>}
      </div>
      {word.ex.length > 0 && <Examples word={word} />}
      {root && word.root && <RootSheet root={word.root} current={word.id} onClose={() => setRoot(false)} />}
    </article>
  )
}

/** The word's family (its root) in a sheet over the lesson, so looking it up never leaves the lesson. */
function RootSheet({ root, current, onClose }: { root: string; current: number; onClose: () => void }) {
  const { rootOf, byId } = useData()
  const s = useStore()
  useEffect(() => { const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose(); addEventListener('keydown', k); return () => removeEventListener('keydown', k) }, [onClose])
  const r = rootOf.get(root)
  if (!r) return null
  const ws = r.words.map(id => byId.get(id)!).filter(Boolean)
  return (
    <div className="sheet-back" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label="Word family" onClick={e => e.stopPropagation()}>
        <div className="sheet-head">
          <Ar className="med">{root.split('').join(' ')}</Ar>
          <span className="muted small">{ws.length} word{ws.length > 1 ? 's' : ''} · {r.freq.toLocaleString()}×</span>
          <button className="icon-btn" onClick={onClose} aria-label="Close" autoFocus><Icon name="close" /></button>
        </div>
        <ul className="sheet-list">
          {ws.map(w => <li key={w.id} className={w.id === current ? 'cur' : ''}>
            <Ar className="med">{w.form}</Ar>
            <span className="sl-en"><b>{gloss(w)}</b><span className="small muted">{translit(w)}</span></span>
            <Strength box={s.cards[w.id]?.box} />
            <Speak word={w} />
          </li>)}
        </ul>
      </div>
    </div>
  )
}
