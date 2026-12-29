import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Ar } from '../components/bits'
import { commit, useStore } from '../lib/store'
import { Icon } from '../components/Icon'

const GOALS = [{ xp: 20, name: 'Casual', min: '3 min a day' }, { xp: 50, name: 'Regular', min: '7 min a day' }, { xp: 100, name: 'Serious', min: '15 min a day' }]

export default function Onboarding() {
  const nav = useNavigate()
  const s = useStore()
  const [step, setStep] = useState(0)
  const [reads, setReads] = useState<boolean | null>(null)
  const finish = (goal: number) => {
    commit(x => { x.onboarded = true; x.goal = goal; x.settings.readsArabic = reads })
    nav('/play', { replace: true })
  }
  return (
    <div className="onboard">
      {step === 0 && <>
        <Ar className="huge onboard-ar">قُرْآن</Ar>
        <h1>Understand what you recite</h1>
        <p className="muted">The words of your salah, duas and the Quran, a few minutes a day.</p>
        <div className="lang-pick" role="group" aria-label="Meanings in">
          <span className="small muted">Meanings in</span>
          {([['en', 'English'], ['ml', 'മലയാളം']] as const).map(([k, l]) => <button key={k} type="button" className={'chip' + ((s.settings.lang ?? 'en') === k ? ' on' : '')} aria-pressed={(s.settings.lang ?? 'en') === k} onClick={() => commit(x => { x.settings.lang = k })}>{l}</button>)}
        </div>
        <button className="btn primary wide big-btn" onClick={() => setStep(1)}>Get started</button>
      </>}
      {step === 1 && <>
        <h1>Can you read Arabic letters?</h1>
        <div className="choice-cards">
          <button className="choice-card" onClick={() => { setReads(true); setStep(2) }}><span className="cc-icon"><Icon name="book" /></span><b>Yes, I can read</b><span className="small muted">Start with vocabulary</span></button>
          <button className="choice-card" onClick={() => { setReads(false); setStep(2) }}><span className="cc-icon"><Icon name="pen" /></span><b>Not yet</b><span className="small muted">Start with a short letters course</span></button>
        </div>
      </>}
      {step === 2 && <>
        <h1>Pick a daily goal</h1>
        <p className="muted">You can change it later.</p>
        <div className="choice-cards">
          {GOALS.map(g => <button key={g.xp} className="choice-card row-card" onClick={() => finish(g.xp)}><b>{g.name}</b><span className="small muted">{g.min} · {g.xp} XP</span></button>)}
        </div>
      </>}
      <div className="dots" aria-hidden>{[0, 1, 2].map(i => <span key={i} className={i === step ? 'on' : ''} />)}</div>
    </div>
  )
}
