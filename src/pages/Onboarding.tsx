import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Ar } from '../components/bits'
import { commit, useStore } from '../lib/store'
import { Icon } from '../components/Icon'
import { t, tk } from '../lib/i18n'

const GOALS = [{ xp: 20, name: tk('Casual'), min: tk('3 min a day') }, { xp: 50, name: tk('Regular'), min: tk('7 min a day') }, { xp: 100, name: tk('Serious'), min: tk('15 min a day') }]

export default function Onboarding() {
  const nav = useNavigate()
  const s = useStore()
  const [step, setStep] = useState(0)
  const [reads, setReads] = useState<boolean | null>(null)
  const [knows, setKnows] = useState(false)
  const finish = (goal: number) => {
    commit(x => { x.onboarded = true; x.goal = goal; x.settings.readsArabic = reads })
    nav(knows ? '/placement' : '/play', { replace: true })
  }
  return (
    <div className="onboard">
      {step === 0 && <>
        <Ar className="huge onboard-ar">قُرْآن</Ar>
        <h1>{t('Understand what you recite')}</h1>
        <p className="muted">{t('The words of your salah, duas and the Quran, a few minutes a day.')}</p>
        <div className="lang-pick" role="group" aria-label={t('Meanings in')}>
          <span className="small muted">{t('Meanings in')}</span>
          {([['en', 'English'], ['ml', 'മലയാളം']] as const).map(([k, l]) => <button key={k} type="button" className={'chip' + ((s.settings.lang ?? 'en') === k ? ' on' : '')} aria-pressed={(s.settings.lang ?? 'en') === k} onClick={() => commit(x => { x.settings.lang = k })}>{l}</button>)}
        </div>
        <button className="btn primary wide big-btn" onClick={() => setStep(1)}>{t('Get started')}</button>
      </>}
      {step === 1 && <>
        <h1>{t('Can you read Arabic letters?')}</h1>
        <div className="choice-cards">
          <button className="choice-card" onClick={() => { setReads(true); setStep(3) }}><span className="cc-icon"><Icon name="book" /></span><b>{t('Yes, I can read')}</b><span className="small muted">{t('Start with vocabulary')}</span></button>
          <button className="choice-card" onClick={() => { setReads(false); setKnows(false); setStep(2) }}><span className="cc-icon"><Icon name="pen" /></span><b>{t('Not yet')}</b><span className="small muted">{t('Start with a short letters course')}</span></button>
        </div>
      </>}
      {step === 3 && <>
        <h1>{t('Do you know some Quran words already?')}</h1>
        <div className="choice-cards">
          <button className="choice-card" onClick={() => { setKnows(false); setStep(2) }}><span className="cc-icon"><Icon name="sprout" /></span><b>{t("I'm new to this")}</b><span className="small muted">{t('Start with the first words')}</span></button>
          <button className="choice-card" onClick={() => { setKnows(true); setStep(2) }}><span className="cc-icon"><Icon name="books" /></span><b>{t('I know some words')}</b><span className="small muted">{t('A 2-minute check finds where to start')}</span></button>
        </div>
      </>}
      {step === 2 && <>
        <h1>{t('Pick a daily goal')}</h1>
        <p className="muted">{t('You can change it later.')}</p>
        <div className="choice-cards">
          {GOALS.map(g => <button key={g.xp} className="choice-card row-card" onClick={() => finish(g.xp)}><b>{t(g.name)}</b><span className="small muted">{t(g.min)} · {t('{n} XP', { n: g.xp })}</span></button>)}
        </div>
      </>}
      <div className="dots" aria-hidden>{(reads === false ? [0, 1, 2] : [0, 1, 3, 2]).map(i => <span key={i} className={i === step ? 'on' : ''} />)}</div>
    </div>
  )
}
