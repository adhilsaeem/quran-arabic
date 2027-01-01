import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Choice from '../components/ex/Choice'
import { Icon } from '../components/Icon'
import { Khatam } from '../components/Ornament'
import { LessonLangToggle, Spinner } from '../components/bits'
import { useData } from '../lib/DataContext'
import type { Item } from '../lib/exercises'
import { applyPlacement, buildRound, newlyKnown, ROUND, ROUND_PASS, RUNGS, startAfter } from '../lib/placement'
import { feedback } from '../lib/sound'
import { commit, getState } from '../lib/store'
import { t } from '../lib/i18n'

/** /placement: rounds of five words from further and further into the course; the first one not passed ends it. */
export default function Placement() {
  const d = useData()
  const nav = useNavigate()
  const [rung, setRung] = useState(0)
  const [items, setItems] = useState<Item[] | null>(null)
  const [i, setI] = useState(0)
  const [right, setRight] = useState(0)
  const [answered, setAnswered] = useState(false)
  /** rounds passed, once the check is over */
  const [passed, setPassed] = useState<number | null>(null)

  useEffect(() => {
    let on = true
    setItems(null)
    buildRound(d, getState(), rung).then(x => { if (on) { setItems(x); setI(0); setRight(0) } }, () => {})
    return () => { on = false }
  }, [d, rung])

  const leave = () => nav(getState().stats.sessions ? '/me' : '/play', { replace: true })
  const next = (score: number) => {
    setAnswered(false)
    const left = ROUND - i - 1
    if (score + left < ROUND_PASS) { setPassed(rung); feedback('done') } // can't pass this round any more
    else if (left) setI(i + 1)
    else if (rung + 1 < RUNGS.length) setRung(rung + 1)
    else { setPassed(rung + 1); feedback('done') }
  }
  const answer = (ok: boolean) => {
    if (answered) return
    const score = right + +ok
    setRight(score); setAnswered(true); feedback(ok ? 'right' : 'wrong')
    setTimeout(() => next(score), ok ? 700 : 1400)
  }

  if (passed !== null) {
    const unit = Math.max(startAfter(passed), getState().startUnit ?? 0), n = newlyKnown(d, getState(), unit).length
    return (
      <div className="onboard">
        <Khatam size={88} className="medal"><Icon name={n ? 'check' : 'sprout'} size={38} /></Khatam>
        {n ? <>
          <h1>{t('You know about {n} words already', { n })}</h1>
          <p className="muted">{t('We start after them. They come back now and then over the next 3 weeks, to make sure. Prayers and grammar you missed are mixed in.')}</p>
          <button className="btn primary wide big-btn" onClick={() => { commit(s => { applyPlacement(d, s, unit) }); nav('/play', { replace: true }) }}>{t('Start from here')}</button>
          <button className="btn plain wide" onClick={leave}>{getState().stats.sessions ? t('Keep my place') : t('Start from the beginning')}</button>
        </> : <>
          <h1>{t('You are in the right place')}</h1>
          <p className="muted">{t('New words come faster when you remember them well.')}</p>
          <button className="btn primary wide big-btn" onClick={() => nav('/play', { replace: true })}>{t('Start learning')}</button>
        </>}
      </div>
    )
  }
  const item = items?.[i]
  return (
    <div className="placement">
      <div className="feed-top">
        <button className="close-btn" aria-label={t('Close')} onClick={leave}><span><Icon name="close" size={16} /></span></button>
        <div className="feed-progress" role="progressbar" aria-label={t('Round {n}', { n: rung + 1 })} aria-valuemin={0} aria-valuemax={ROUND} aria-valuenow={i}><div style={{ width: `${(i / ROUND) * 100}%` }} /></div>
        <span className="small muted">{t('Round {n}', { n: rung + 1 })}</span>
        <LessonLangToggle />
      </div>
      {item?.t === 'choice' ? <>
        <Choice key={`${rung}:${i}`} item={item} onAnswer={answer} />
        <button className="btn plain wide" disabled={answered} onClick={() => answer(false)}>{t("I don't know")}</button>
      </> : <Spinner label={t('Preparing…')} />}
    </div>
  )
}
