import { useCallback, useEffect, useRef, useState } from 'react'
import { gloss, translit } from '../lib/data'
import { isGraded, isReview, itemWords, type Item } from '../lib/exercises'
import type { SessionResult } from '../lib/game'
import { feedback } from '../lib/sound'
import { Ar, LessonLangToggle } from './bits'
import { Icon } from './Icon'
import Build from './ex/Build'
import Choice from './ex/Choice'
import Match from './ex/Match'
import Order from './ex/Order'
import { setLessonQuiet, useLessonQuiet } from '../lib/audio'
import { useStore } from '../lib/store'
import Teach from './ex/Teach'
import TypeIt from './ex/TypeIt'
import { t, tk } from '../lib/i18n'
import ReportButton from './ReportButton'

export const PRAISE = [tk('Nice!'), tk('Correct!'), tk('Great job!'), tk('Excellent!'), tk('Well done!'), tk('Spot on!'), tk('Ma shā’ Allāh!')]
type Entry = { item: Item; key: number; retry: boolean }
export const isListening = (i: Item) => i.t === 'choice' && (i.kind === 'listen' || i.kind === 'hear-letter')
export type Outcome = Omit<SessionResult, 'lessonId' | 'passLessons'>

/** Plays a list of items: teaching cards and exercises, with feedback, combos and a retry of every miss at the end. */
export default function Session({ items, onFinish, onQuit }: { items: Item[]; onFinish: (r: Outcome) => void; onQuit: () => void }) {
  const [queue, setQueue] = useState<Entry[]>(() => items.map((item, key) => ({ item, key, retry: false })))
  const [i, setI] = useState(0)
  const [result, setResult] = useState<null | boolean>(null)
  const [combo, setCombo] = useState(0)
  const [flash, setFlash] = useState<string | null>(null)
  const stats = useRef({ answered: 0, correct: 0, best: 0, start: Date.now(), words: {} as Record<number, boolean> })
  const e = queue[i]
  const muted = useStore().settings.muted
  const quiet = useLessonQuiet()
  const graded = e && isGraded(e.item)
  const total = queue.filter(q => isGraded(q.item)).length

  const onAnswer = useCallback((ok: boolean) => {
    const st = stats.current
    st.answered++
    if (ok) st.correct++
    // a word counts as right only if every attempt at it this session was right
    for (const id of itemWords(e.item)) st.words[id] = (st.words[id] ?? true) && ok
    if (!ok && !e.retry) setQueue(q => [...q, { ...e, key: q.length + 1000, retry: true }])
    const c = ok ? combo + 1 : 0
    setCombo(c); st.best = Math.max(st.best, c)
    if (ok && (c === 5 || c === 10 || c === 15 || c === 20)) { feedback('combo'); setFlash(t('{n} in a row!', { n: c })); setTimeout(() => setFlash(null), 1400) }
    else feedback(ok ? 'right' : 'wrong')
    setResult(ok)
  }, [e, combo])

  const finish = useCallback(() => {
    const st = stats.current
    onFinish({ words: st.words, answered: st.answered, correct: st.correct, bestCombo: st.best, ms: Date.now() - st.start })
  }, [onFinish])
  const next = useCallback(() => {
    if (graded && result === null) return
    if (i + 1 >= queue.length) return finish()
    setI(i + 1); setResult(null)
  }, [graded, result, i, queue.length, finish])

  // Enter continues
  useEffect(() => {
    const on = (ev: KeyboardEvent) => { if (ev.key === 'Enter' && !(ev.target instanceof HTMLInputElement) && !(ev.target instanceof HTMLButtonElement)) next() }
    addEventListener('keydown', on)
    return () => removeEventListener('keydown', on)
  }, [next])

  /** Drop listening exercises from here on; skip the current one if it is one. */
  const dropListening = () => {
    const skipCur = isListening(e.item) && result === null
    const nq = queue.filter((x, k) => k < i || !isListening(x.item) || (k === i && !skipCur))
    setQueue(nq)
    if (skipCur && nq.length <= i) finish()
  }
  /** Audio off for this lesson only: no recitation and no listening exercises; right/wrong sounds stay on. */
  const audioOff = () => { setLessonQuiet(true); dropListening() }
  const toggleAudio = () => { if (quiet) setLessonQuiet(false); else audioOff() }

  if (!e) return null
  const doneGraded = queue.slice(0, i).filter(q => isGraded(q.item)).length + (result !== null ? 1 : 0)
  const progress = Math.min(1, doneGraded / Math.max(1, total))
  const it = e.item

  return (
    <div className="session">
      <div className="session-top">
        <button className="icon-btn" aria-label={t('Quit lesson')} onClick={() => (i < 3 || confirm(t('Quit this lesson? Your progress in it will be lost.'))) && onQuit()}><Icon name="close" /></button>
        <div className="meter session-meter" role="progressbar" aria-valuenow={Math.round(progress * 100)} aria-valuemin={0} aria-valuemax={100}><div style={{ width: `${progress * 100}%` }} /></div>
        <div className={'combo' + (combo >= 3 ? ' hot' : '')} aria-label={t('{n} correct in a row', { n: combo })}>{combo >= 3 && <><Icon name="flame" /> {combo}</>}</div>
        <ReportButton item={it} place="practice" />
        <LessonLangToggle />
        {!muted && <button className={'icon-btn audio-toggle' + (quiet ? ' off' : '')} onClick={toggleAudio} aria-pressed={quiet}
          aria-label={quiet ? t('Turn audio back on for this lesson') : t('Turn audio off for this lesson')} title={quiet ? t('Audio is off for this lesson') : t('Audio on')}>
          <Icon name="headphones" size={24} />{quiet && <i className="slash" aria-hidden />}
        </button>}
      </div>
      {i === 0 && !quiet && !muted && <div className="listen-offer">
        <Icon name="headphones" /><span>{t("Can't listen now?")}</span>
        <button className="link" onClick={audioOff}>{t('Audio off for this lesson')}</button>
      </div>}
      {flash && <div className="combo-flash" role="status">{flash}</div>}
      {e.retry && result === null && <div className="retry-badge"><Icon name="refresh" /> {t('Once more')}</div>}
      {!e.retry && isReview(e.item) && result === null && <div className="retry-badge review-badge" title={t('A word you learned before')}><Icon name="refresh" /> {t('Review')}</div>}

      <div className="session-body" key={e.key}>
        {(it.t === 'word' || it.t === 'letter' || it.t === 'note' || it.t === 'dua' || it.t === 'rule' || it.t === 'compare') && <Teach item={it} />}
        {it.t === 'choice' && <Choice item={it} onAnswer={onAnswer} onSkip={isListening(it) ? dropListening : undefined} />}
        {it.t === 'match' && <Match item={it} onAnswer={onAnswer} />}
        {it.t === 'build' && <Build item={it} onAnswer={onAnswer} />}
        {it.t === 'type' && <TypeIt item={it} onAnswer={onAnswer} />}
        {it.t === 'order' && <Order item={it} onAnswer={onAnswer} />}
      </div>

      <div className={'session-foot' + (result === true ? ' right' : result === false ? ' wrong' : '')} aria-live="polite">
        {result !== null && <div className="verdict">
          <strong>{result ? t(PRAISE[stats.current.answered % PRAISE.length]) : t('Not quite')}</strong>
          {!result && <CorrectAnswer item={it} />}
          {result && 'word' in it && it.word && <div className="small">{translit(it.word)} · {gloss(it.word)}</div>}
        </div>}
        {(!graded || result !== null) && <button className={'btn primary wide' + (result === false ? ' danger' : '')} onClick={() => next()} autoFocus>
          {graded ? t('Continue') : t('Got it')}
        </button>}
      </div>
    </div>
  )
}


export function CorrectAnswer({ item }: { item: Item }) {
  if (item.t === 'choice') {
    const o = item.options.find(x => x.id === item.answer)
    // the word itself, how it's read and what it means (once), else just the right option
    if (item.word && item.kind !== 'grammar') return <div className="small"><Ar className="med">{item.word.form}</Ar> · {translit(item.word)} · <b>{gloss(item.word)}</b></div>
    return <div className="small">{t('Answer:')} {o?.ar ? <Ar className="med">{o.ar}</Ar> : <b>{o?.text?.()}</b>}</div>
  }
  if (item.t === 'order') return <div className="small">{t('Answer:')} <Ar className="med">{item.words.map(w => w.form).join(' ')}</Ar></div>
  if (item.t === 'build' || item.t === 'type') return <div className="small">{t('Answer:')} <Ar className="med">{item.word.form}</Ar> · {translit(item.word)} · {gloss(item.word)}</div>
  if (item.t === 'match') return <div className="small">{t("Watch out for the pairs you mixed up. They'll come back.")}</div>
  return null
}
