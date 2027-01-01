import { useEffect, useRef, useState } from 'react'
import { dictMeanings, gloss, isMl, partGloss, isToken, loadVerse, ofWord, posLabel, translit, vfName, type Verse, type Word } from '../lib/data'
import { Ar, Illustration, Speak, Trans } from './bits'
import { VerseText } from './WordSheet'
import { Icon } from './Icon'
import { useData, type Data } from '../lib/DataContext'
import { useStore } from '../lib/store'
import { Strength } from './bits'
import { Arch, Ornament, StarIcon } from './Ornament'
import { grammarOfCat } from '../lib/grammar'
import { mainCat } from '../lib/DataContext'
import type { State } from '../lib/game'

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
      <VerseText words={state.v.w} refKey={refKey} cls={w => (word.of ? isToken(word, w) : ofWord(word, w)) ? 'hl' : ''} />
      <figcaption>
        <Trans en={state.v.t} ml={state.v.ml} />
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

/** what a form shows, in a few words: "Plural", "Present tense" */
export const CAT_LABEL: Record<string, string> = { def: '“the”', and: '“and”', prep: 'bi-, li-, ka-', pl: 'plural', pron: 'an ending', past: 'past', fem: 'feminine', du: 'two', pres: 'present', cmd: 'command', pass: 'passive' }
export const formLabel = (w: Word) => CAT_LABEL[mainCat(w.cats ?? [])] ?? 'Form'
/** forms of a word the learner can read: their grammar steps are done */
export const openForms = (forms: Word[], s: State) => forms.filter(f => f.cats!.every(c => (s.lessons[grammarOfCat.get(c)?.id ?? '']?.crowns ?? 0) > 0))

/** What a card says about a word's place in the Quran. A dua word borrows it from its Quran word: the same word
 *  (ٱلرَّحْمَٰنِ in al-Fātiḥa → رَحْمٰن, 57×; `same`), or the word it is a form of (اسْمُكَ → اسْم). null: not in the Quran. */
export function quranInfo(d: Pick<Data, 'byId' | 'linkOf' | 'quranOf'>, word: Word): { q: Word; same: boolean } | null {
  if (word.pos !== 'D') return { q: word, same: true }
  const same = d.byId.get(d.linkOf.get(word.id) ?? -1)
  if (same) return { q: same, same: true }
  const other = d.byId.get(d.quranOf.get(word.id) ?? -1)
  return other ? { q: other, same: false } : null
}

export default function WordCard({ word, compact }: { word: Word; compact?: boolean }) {
  const [root, setRoot] = useState(false)
  const d = useData()
  const s = useStore()
  const qi = quranInfo(d, word), info = qi?.q
  const rootOf = info?.root ?? word.root
  const base = word.of ? d.byId.get(word.of) : undefined
  const forms = base ? [] : openForms(d.formsOf.get(word.id) ?? [], s)
  return (
    <article className={'word-card' + (compact ? ' compact' : '')}>
      <div className="word-hero">
        <Arch />
        <div className="hero-in">
          {!compact && <span className="kicker"><StarIcon size={13} />{base ? 'NEW FORM' : 'NEW WORD'}<StarIcon size={13} /></span>}
          {word.img && !base && <Illustration word={word} size={compact ? 56 : 72} />}
          <Ar className="big hero-ar">{word.form}</Ar>
          <div className="translit">{translit(word)}</div>
          <h2 className="meaning">{gloss(word)}</h2>
          {word.note && !compact && <p className="word-note">{word.note}</p>}
          <Speak word={word} big label={`Listen: ${gloss(word)}`} />
        </div>
      </div>
      {base && word.parts && word.parts.length > 1 ? <Parts word={word} base={base} /> : <div className="info-tiles">
        {base ? <>
          <div className="info-tile"><span>Form of</span><b><Ar>{base.form}</Ar></b></div>
          <div className="info-tile"><span>Shows</span><b>{formLabel(word)}</b></div>
        </> : qi && !qi.same ? <>
          <div className="info-tile"><span>Quran word</span><b><Ar>{qi.q.form}</Ar></b></div>
          <div className="info-tile" title={`${qi.q.freq.toLocaleString()} times in the Quran`}><span>In Quran</span><b>{qi.q.freq.toLocaleString()}×</b></div>
        </> : info ? <>
          {vfName(info) ? <div className="info-tile"><span>Verb form</span><b>{vfName(info)}</b></div> : <div className="info-tile"><span>Type</span><b>{posLabel(info)}</b></div>}
          <div className="info-tile" title={`${info.freq.toLocaleString()} times in the Quran`}><span>In Quran</span><b>{info.freq.toLocaleString()}×</b></div>
        </> : <>
          <div className="info-tile"><span>From</span><b>the duas</b></div>
          <div className="info-tile"><span>In Quran</span><b>Not as a word</b></div>
        </>}
        {rootOf ? <button type="button" className="info-tile root" onClick={() => setRoot(true)} aria-label="Word family (root)"><span>Root</span><Ar>{rootOf.split('').join(' ')}</Ar></button>
          : <div className="info-tile" title="Little words like this have no three-letter root"><span>Root</span><b>none</b></div>}
      </div>}
      {!base && info && !isMl() && dictMeanings(info).length > 0 && <p className="dict-line"><span className="caption-sm">Dictionary</span>{dictMeanings(info).join(' · ')}</p>}
      {forms.length > 0 && <div className="forms-line" aria-label="Other forms">
        <span className="caption-sm">Forms</span>
        {forms.map(f => <span key={f.id} className="form-chip"><Ar>{f.form}</Ar><span>{gloss(f)}</span></span>)}
      </div>}
      {info && info.ex.length > 0 && <div className="verse-box"><Ornament /><Examples word={info} /></div>}
      {root && rootOf && <RootSheet root={rootOf} current={info?.id ?? word.id} onClose={() => setRoot(false)} />}
    </article>
  )
}

/** labels for a form's pieces; the word piece also says what changed in it (plural, she did…) */
const STEM_TAG: Record<string, string> = { pl: 'plural', du: 'two', fem: 'feminine', past: 'past', pres: 'present', cmd: 'command', pass: 'passive' }
/** How a form is built, right to left as it is written: وَ "and" + ٱلْ "the" + يَوْم "day" + ـهُ "his". */
export function Parts({ word, base }: { word: Word; base: Word }) {
  const tag = (word.cats ?? []).map(c => STEM_TAG[c]).filter(Boolean).join(', ')
  return (
    <div className="parts" aria-label="How this form is built">
      <span className="caption-sm">How it's built · from <Ar>{base.form}</Ar> {gloss(base)}</span>
      <div className="parts-row" dir="rtl">
        {word.parts!.map(([ar, k, en], i) => <span key={i} className={'part k-' + k} dir="ltr">
          <Ar>{ar}</Ar>
          <small>{k === 'word' ? `${en ? partGloss(en) : gloss(base)}${tag ? ` · ${tag}` : ''}` : partGloss(en)}</small>
        </span>)}
      </div>
    </div>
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
