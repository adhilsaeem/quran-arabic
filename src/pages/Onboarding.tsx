import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Ar } from '../components/bits'
import { commit } from '../lib/store'
import { Icon } from '../components/Icon'

const GOALS = [{ xp: 20, name: 'Casual', min: '3 min a day' }, { xp: 50, name: 'Regular', min: '7 min a day' }, { xp: 100, name: 'Serious', min: '15 min a day' }]

export default function Onboarding() {
  const nav = useNavigate()
  const [step, setStep] = useState(0)
  const [reads, setReads] = useState<boolean | null>(null)
  const finish = (goal: number) => {
    commit(s => { s.onboarded = true; s.goal = goal; s.settings.readsArabic = reads })
    nav(!reads ? '/lesson/a1' : '/lesson/c1l1', { replace: true })
  }
  return (
    <div className="onboard">
      {step === 0 && <>
        <Ar className="huge onboard-ar">قُرْآن</Ar>
        <h1>Understand what you recite</h1>
        <p className="muted">Learn Arabic through the words you say every day: your salah, dhikr and duas, and the words that make up most of the Quran. One course, a few minutes a day, with recitation and real verses.</p>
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
        <p className="muted">A small goal every day beats a big one once a week. You can change it later.</p>
        <div className="choice-cards">
          {GOALS.map(g => <button key={g.xp} className="choice-card row-card" onClick={() => finish(g.xp)}><b>{g.name}</b><span className="small muted">{g.min} · {g.xp} XP</span></button>)}
        </div>
      </>}
      <div className="dots" aria-hidden>{[0, 1, 2].map(i => <span key={i} className={i === step ? 'on' : ''} />)}</div>
    </div>
  )
}
