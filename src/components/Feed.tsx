import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { prefetch, setLessonQuiet, useLessonQuiet } from '../lib/audio'
import type { Data } from '../lib/DataContext'
import { buildSet, levelInfo, type PlaySet } from '../lib/engine'
import { isGraded, itemWords, type Item } from '../lib/exercises'
import { ACHIEVEMENTS, applySession, liveStreak, type SessionReward } from '../lib/game'
import { feedback } from '../lib/sound'
import { commit, commitWith, getState, useStore } from '../lib/store'
import { enableReminders, pushStatus, reportGoalMet } from '../lib/push'
import { Ar, Meter, Trans } from './bits'
import { Girih, Khatam, Ornament } from './Ornament'
import { gloss, type Word } from '../lib/data'
import { useData } from '../lib/DataContext'
import Build from './ex/Build'
import Choice from './ex/Choice'
import Match from './ex/Match'
import Order from './ex/Order'
import Teach from './ex/Teach'
import TypeIt from './ex/TypeIt'
import Confetti from './game/Confetti'
import { toast } from './game/Toast'
import { Icon } from './Icon'
import { VerseText } from './WordSheet'
import { CorrectAnswer, isListening, PRAISE } from './Session'

/** One set of the feed, with what happened in it. */
interface FeedSet {
  n: number
  play: PlaySet
  retries: Item[]
  stats: { answered: number; correct: number; best: number; start: number; words: Record<number, boolean> }
  reward?: SessionReward
  level?: { before: number; after: number; name: string }
}
type Card = { key: string; set: number; kind: 'item'; item: Item; retry: boolean } | { key: string; set: number; kind: 'end' }

const XP_RIGHT = 10
const MAX_RETRIES = 4

/**
 * Play: an endless vertical feed of cards (swipe up for the next). The engine builds sets of ~14 cards; after each set a
 * summary card, then the next set follows. A question must be answered before the next card appears.
 */
export default function Feed({ d, onClose }: { d: Data; onClose: () => void }) {
  const [sets, setSets] = useState<FeedSet[]>([])
  const [answers, setAnswers] = useState<Record<string, boolean>>({})
  const [active, setActive] = useState(0)
  const [combo, setCombo] = useState(0)
  const [flash, setFlash] = useState<string | null>(null)
  const [err, setErr] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  const building = useRef(false)
  const muted = useStore().settings.muted
  const quiet = useLessonQuiet()
  // sets where a listening question was skipped ("Can't listen now?"): their other listening questions drop out
  const [noListen, setNoListen] = useState<Set<number>>(new Set())

  const addSet = useCallback(() => {
    if (building.current) return
    building.current = true
    buildSet(d, getState()).then(play => {
      prefetch(play.items.flatMap(itemWords).concat(play.items.flatMap(i => i.t === 'word' ? [i.word.id] : [])))
      setSets(ss => [...ss, { n: ss.length, play, retries: [], stats: { answered: 0, correct: 0, best: 0, start: Date.now(), words: {} } }])
    }, () => setErr(true)).finally(() => { building.current = false })
  }, [d])
  useEffect(() => { addSet() }, [addSet])
  // audio switched off for one session comes back on next time
  useEffect(() => () => setLessonQuiet(false), [])

  // the cards so far: each set's items, its retries, then its summary. With audio off, listening cards drop out.
  const cards = useMemo(() => {
    const out: Card[] = []
    for (const st of sets) {
      st.play.items.forEach((item, k) => out.push({ key: `${st.n}:${k}`, set: st.n, kind: 'item', item, retry: false }))
      st.retries.forEach((item, k) => out.push({ key: `${st.n}:r${k}`, set: st.n, kind: 'item', item, retry: true }))
      out.push({ key: `${st.n}:end`, set: st.n, kind: 'end' })
    }
    return out.filter(c => !(c.kind === 'item' && (quiet || muted || noListen.has(c.set)) && isListening(c.item) && !(c.key in answers)))
  }, [sets, quiet, muted, answers, noListen])

  // cards are shown up to the first unanswered question (inclusive)
  const shown = useMemo(() => {
    const k = cards.findIndex(c => c.kind === 'item' && isGraded(c.item) && !(c.key in answers))
    return k < 0 ? cards.length : k + 1
  }, [cards, answers])

  const go = useCallback((i: number) => { const el = box.current; if (el) el.scrollTo({ top: i * el.clientHeight, behavior: 'smooth' }) }, [])

  // a set is scored as soon as its last question is answered; then the next set is built
  useEffect(() => {
    for (const st of sets) {
      if (st.reward) continue
      const endIdx = cards.findIndex(c => c.key === `${st.n}:end`)
      if (endIdx < 0 || endIdx >= shown) continue
      score(st)
      addSet()
    }
  })
  const score = (st: FeedSet) => {
    const before = levelInfo(getState()).level
    const reward = commitWith(s => applySession(s, { ...st.stats, ms: Date.now() - st.stats.start, bestCombo: st.stats.best, passLessons: st.play.lessons }, d.cov))
    const after = levelInfo(getState())
    reportGoalMet()
    feedback('done')
    for (const a of reward.newAchievements) { const x = ACHIEVEMENTS.find(y => y.id === a)!; toast({ icon: x.icon, title: `Achievement: ${x.name}`, body: x.desc }) }
    setSets(ss => ss.map(x => x.n === st.n ? { ...x, reward, level: { before, after: after.level, name: after.name } } : x))
  }
  // leaving halfway still keeps what was answered
  const setsRef = useRef(sets); setsRef.current = sets
  useEffect(() => () => {
    const st = setsRef.current.find(x => !x.reward && x.stats.answered > 0)
    if (st) commitWith(s => { applySession(s, { ...st.stats, ms: Date.now() - st.stats.start, bestCombo: st.stats.best }, d.cov) })
  }, [d])

  const answer = (c: Extract<Card, { kind: 'item' }>, i: number) => (ok: boolean) => {
    const st = sets[c.set]
    st.stats.answered++
    if (ok) st.stats.correct++
    for (const id of itemWords(c.item)) { const k = d.canon(id); st.stats.words[k] = (st.stats.words[k] ?? true) && ok }
    const n = ok ? combo + 1 : 0
    setCombo(n); st.stats.best = Math.max(st.stats.best, n)
    if (ok && n > 0 && n % 5 === 0) { feedback('combo'); setFlash(`${n} in a row!`); setTimeout(() => setFlash(null), 1300) }
    else feedback(ok ? 'right' : 'wrong')
    // a miss comes back once at the end of the set (at most a few, so a hard set doesn't drag on)
    if (!ok && !c.retry && st.retries.length < MAX_RETRIES) setSets(ss => ss.map(x => x.n === c.set && x.retries.length < MAX_RETRIES ? { ...x, retries: [...x.retries, c.item] } : x))
    setAnswers(a => ({ ...a, [c.key]: ok }))
    if (ok) setTimeout(() => { if (box.current && Math.round(box.current.scrollTop / box.current.clientHeight) === i) go(i + 1) }, 900)
  }

  // keyboard: down / space / enter for the next card
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLButtonElement) return
      if (e.key === 'ArrowDown' || e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (active + 1 < shown) go(active + 1) }
      if (e.key === 'ArrowUp') { e.preventDefault(); go(Math.max(0, active - 1)) }
    }
    addEventListener('keydown', on)
    return () => removeEventListener('keydown', on)
  }, [active, shown, go])

  const cur = cards[active]
  const curSet = cur ? sets[cur.set] : undefined
  const ticks = curSet ? cards.filter(c => c.set === curSet.n && c.kind === 'item' && isGraded(c.item)) : []

  return (
    <div className="feed-wrap">
      <div className="feed-top">
        <button className="close-btn" aria-label="Close" onClick={onClose}><span><Icon name="close" size={16} /></span></button>
        <div className="feed-progress" role="progressbar" aria-label="Set progress" aria-valuemin={0} aria-valuemax={ticks.length} aria-valuenow={ticks.filter(t => t.key in answers).length}>
          <div style={{ width: `${ticks.length ? (ticks.filter(t => t.key in answers).length / ticks.length) * 100 : 0}%` }} />
        </div>
        {combo >= 3 && <span className="combo hot" aria-label={`${combo} correct in a row`}><Icon name="flame" /> {combo}</span>}
        {!muted && <button className={'icon-btn tint audio-toggle' + (quiet ? ' off' : '')} onClick={() => setLessonQuiet(!quiet)} aria-pressed={quiet}
          aria-label={quiet ? 'Turn audio back on' : 'Turn audio off for now'} title={quiet ? 'Audio off' : 'Audio on'}>
          <Icon name="headphones" size={22} />{quiet && <i className="slash" aria-hidden />}
        </button>}
      </div>
      {flash && <div className="combo-flash" role="status">{flash}</div>}
      <div className="feed" ref={box} onScroll={e => { const el = e.currentTarget; setActive(Math.round(el.scrollTop / Math.max(1, el.clientHeight))) }}>
        {!cards.length && <section className="feed-card center">{err ? <><h2>Couldn't load</h2><button className="btn primary" onClick={() => { setErr(false); addSet() }}>Retry</button></> : <span className="spinner" aria-label="Loading" />}</section>}
        {cards.slice(0, shown).map((c, i) => {
          const near = Math.abs(i - active) <= 1
          return (
            <section key={c.key} className={'feed-card' + (c.kind === 'end' ? ' end' : '')} aria-hidden={i !== active}>
              {!near ? null : c.kind === 'end'
                ? <SetEnd st={sets[c.set]} next={i + 1 < shown ? () => go(i + 1) : undefined} onClose={onClose} />
                : <ItemCard item={c.item} active={i === active} result={c.key in answers ? answers[c.key] : null} retry={c.retry} onAnswer={answer(c, i)} next={() => go(i + 1)} canNext={i + 1 < shown}
                    onSkip={isListening(c.item) ? () => setNoListen(n => new Set(n).add(c.set)) : undefined} />}
            </section>
          )
        })}
      </div>
    </div>
  )
}

function ItemCard({ item, active, result, retry, onAnswer, next, canNext, onSkip }: {
  item: Item; active: boolean; result: boolean | null; retry: boolean; onAnswer: (ok: boolean) => void; next: () => void; canNext: boolean; onSkip?: () => void
}) {
  const graded = isGraded(item)
  return (
    <>
      {retry && result === null && <div className="retry-badge"><Icon name="refresh" /> Once more</div>}
      <div className="feed-body">
        {(item.t === 'word' || item.t === 'letter' || item.t === 'note' || item.t === 'dua' || item.t === 'rule' || item.t === 'compare') && <Teach item={item} active={active} />}
        {item.t === 'ayah' && <Ayah item={item} />}
        {item.t === 'choice' && <Choice item={item} onAnswer={onAnswer} active={active} onSkip={onSkip} />}
        {item.t === 'match' && <Match item={item} onAnswer={onAnswer} />}
        {item.t === 'build' && <Build item={item} onAnswer={onAnswer} />}
        {item.t === 'type' && <TypeIt item={item} onAnswer={onAnswer} />}
        {item.t === 'order' && <Order item={item} onAnswer={onAnswer} />}
      </div>
      {graded && result !== null && <div className={'feed-verdict ' + (result ? 'right' : 'wrong')} role="status">
        <div className="verdict">
          <span className="v-ico" aria-hidden><Icon name={result ? 'check' : 'close'} /></span>
          <div className="v-text"><strong>{result ? PRAISE[Math.floor(Math.random() * PRAISE.length)] : 'Not quite'}</strong><CorrectAnswer item={item} /></div>
          {result && <div className="v-xp"><b>+{XP_RIGHT}</b><span>XP</span></div>}
        </div>
        {canNext && <button className={'btn wide ' + (result ? 'ok-btn' : 'bad-btn')} onClick={next}>{result ? 'Continue' : 'Got it'}</button>}
      </div>}
      {!graded && canNext && <button className="swipe-hint" onClick={next} aria-label="Next card"><Icon name="up" /></button>}
    </>
  )
}

function Ayah({ item }: { item: Extract<Item, { t: 'ayah' }> }) {
  const all = item.words.length
  return (
    <article className="card ayah-card">
      <div className="ayah-score"><b>{item.known}</b>/{all}</div>
      <p className="muted small">words of this {item.hadith ? 'hadith' : 'ayah'} you know</p>
      {item.toks ? <VerseText words={item.toks} refKey={item.ref} cls={(_, k) => item.words[k]?.known ? 'known' : ''} />
        : <div className="ar verse" dir="rtl" lang="ar">{item.words.map((w, k) => <span key={k} className={w.known ? 'known' : ''}>{w.ar} </span>)}</div>}
      <Trans en={item.en} ml={item.ml} />
      <p className="ref">{item.hadith ? <>Hadith · an-Nawawī {item.hadith.n} · {item.hadith.src}</> : <>Quran {item.ref}</>}</p>
    </article>
  )
}

function SetEnd({ st, next, onClose }: { st: FeedSet; next?: () => void; onClose: () => void }) {
  const s = getState()
  const d = useData()
  if (!st.reward) return <span className="spinner" aria-label="Saving" />
  const r = st.reward, lv = levelInfo(s), up = st.level && st.level.after > st.level.before
  const fresh = st.play.fresh.map(id => d.byId.get(id)).filter((w): w is Word => !!w)
  const words = fresh.filter(w => !w.of).length
  return (
    <div className="set-end">
      <Girih height={330} />
      <Confetti />
      <Khatam size={88} className="medal"><Icon name={up ? "crown" : r.perfectBonus ? "gem" : "check"} size={38} /></Khatam>
      <Ar className="mashaallah">مَا شَاءَ ٱللَّٰه</Ar>
      <h1>{up ? `Level ${lv.level}!` : r.perfectBonus ? 'Perfect set!' : 'Set complete'}</h1>
      <div className="end-stats">
        <div className="stat"><span>XP earned</span><b className="tint">+{r.xp}</b></div>
        <div className="stat"><span>Accuracy</span><b>{Math.round(r.accuracy * 100)}%</b></div>
        <div className="stat"><span>{words || !fresh.length ? 'New words' : 'New forms'}</span><b>{words || fresh.length}</b></div>
        <div className="stat"><span>Streak</span><b className="flame-text">{liveStreak(s)} {liveStreak(s) === 1 ? 'day' : 'days'}</b></div>
      </div>
      {fresh.length > 0 && <><Ornament /><div className="new-chips">{fresh.slice(0, 4).map(w => <span key={w.id} className="form-chip"><Ar>{w.form}</Ar><span>{gloss(w)}</span></span>)}</div></>}
      <div className="card lv-card">
        <div className="lv-line"><b>Level {lv.level} · {lv.name}</b><span className="muted">{lv.words} / {lv.next} words</span></div>
        <Meter value={lv.into / lv.need} label="Progress to the next level" />
      </div>
      <RemindOffer />
      <div className="end-actions">
        <button className="btn primary wide" onClick={next} disabled={!next}>{next ? 'Keep going' : 'Getting the next set…'}</button>
        <button className="btn plain wide" onClick={onClose}>Done</button>
      </div>
    </div>
  )
}

/** One-time offer after a finished set: turn on the daily practice reminder. */
function RemindOffer() {
  const s = useStore()
  const [state, setState] = useState<'ask' | 'busy' | 'on' | 'hidden'>('ask')
  const r = s.settings.reminders
  if (state === 'on') return <p className="remind-offer small"><Icon name="check" /> We'll remind you at {r.practice}. Change it in Profile.</p>
  if (state === 'hidden' || r.asked || r.on || pushStatus() !== 'ok') return null
  const close = () => { commit(x => { x.settings.reminders.asked = true }); setState('hidden') }
  return (
    <div className="remind-offer">
      <span><Icon name="bell" /> Get a daily reminder?</span>
      <button className="btn small-btn primary" disabled={state === 'busy'} onClick={async () => {
        setState('busy')
        const st = await enableReminders(r).catch(() => 'unsupported' as const)
        if (st === 'ok') setState('on'); else close()
      }}>Remind me</button>
      <button className="icon-btn" onClick={close} aria-label="No thanks"><Icon name="close" /></button>
    </div>
  )
}
