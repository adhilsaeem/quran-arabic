import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Ar } from '../components/bits'
import { commit } from '../lib/store'

const GOALS = [{ xp: 20, name: 'Casual', min: '3 min a day' }, { xp: 50, name: 'Regular', min: '7 min a day' }, { xp: 100, name: 'Serious', min: '15 min a day' }]

export default function Onboarding() {
  const nav = useNavigate()
  const [step, setStep] = useState(0)
  const [reads, setReads] = useState<boolean | null>(null)
  const [focus, setFocus] = useState<'dua' | 'quran'>('dua')
  const finish = (goal: number) => {
    commit(s => { s.onboarded = true; s.goal = goal; s.settings.readsArabic = reads; s.settings.focus = focus })
    nav(!reads ? '/lesson/a1' : focus === 'dua' ? '/lesson/d1' : '/lesson/u1l1', { replace: true })
  }
  return (
    <div className="onboard">
      {step === 0 && <>
        <Ar className="huge onboard-ar">قُرْآن</Ar>
        <h1>Understand what you recite</h1>
        <p className="muted">Learn the meaning of your salah, daily duas and dhikr, and the words that make up most of the Quran. A few minutes a day, with recitation and real verses.</p>
        <button className="btn primary wide big-btn" onClick={() => setStep(1)}>Get started</button>
      </>}
      {step === 1 && <>
        <h1>What would you like to start with?</h1>
        <div className="choice-cards">
          <button className="choice-card" onClick={() => { setFocus('dua'); setStep(2) }}><span className="cc-icon">🤲</span><b>Salah &amp; daily duas</b><span className="small muted">Al-Fātiḥa, the prayer, dhikr and everyday duas</span></button>
          <button className="choice-card" onClick={() => { setFocus('quran'); setStep(2) }}><span className="cc-icon">📖</span><b>Quran words</b><span className="small muted">The most frequent words, from the top</span></button>
        </div>
        <p className="small muted">You can do both; this only picks where Continue takes you.</p>
      </>}
      {step === 2 && <>
        <h1>Can you read Arabic letters?</h1>
        <div className="choice-cards">
          <button className="choice-card" onClick={() => { setReads(true); setStep(3) }}><span className="cc-icon">📖</span><b>Yes, I can read</b><span className="small muted">Start with vocabulary</span></button>
          <button className="choice-card" onClick={() => { setReads(false); setStep(3) }}><span className="cc-icon">✍️</span><b>Not yet</b><span className="small muted">Start with a short letters course</span></button>
        </div>
      </>}
      {step === 3 && <>
        <h1>Pick a daily goal</h1>
        <p className="muted">A small goal every day beats a big one once a week. You can change it later.</p>
        <div className="choice-cards">
          {GOALS.map(g => <button key={g.xp} className="choice-card row-card" onClick={() => finish(g.xp)}><b>{g.name}</b><span className="small muted">{g.min} · {g.xp} XP</span></button>)}
        </div>
      </>}
      <div className="dots" aria-hidden>{[0, 1, 2, 3].map(i => <span key={i} className={i === step ? 'on' : ''} />)}</div>
    </div>
  )
}
