import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useData } from '../App'
import Quiz from '../components/Quiz'
import WordCard from '../components/WordCard'
import { completeLesson } from '../lib/progress'

export default function LessonPage() {
  const { id } = useParams()
  const { units, byId, words } = useData()
  const lesson = units.flatMap(u => u.lessons).find(l => l.id === id)
  const [step, setStep] = useState(0) // 0..n-1 cards, n = quiz, n+1 = result
  const [score, setScore] = useState(0)
  if (!lesson) return <p>Lesson not found. <Link to="/">Back</Link></p>
  const ws = lesson.words.map(w => byId.get(w)!)
  const n = ws.length
  const pool = words.slice(0, 1500)
  return (
    <div className="lesson-page">
      <p className="muted"><Link to="/">← All lessons</Link> · {lesson.title}</p>
      {step < n && <>
        <div className="progressbar"><div style={{ width: `${(step / n) * 100}%` }} /></div>
        <WordCard key={ws[step].id} word={ws[step]} />
        <div className="row center">
          <button className="btn" disabled={!step} onClick={() => setStep(step - 1)}>Back</button>
          <button className="btn primary" onClick={() => setStep(step + 1)}>{step + 1 < n ? 'Next word' : 'Start quiz'}</button>
        </div>
      </>}
      {step === n && <Quiz targets={ws} pool={pool} onDone={s => { setScore(s); completeLesson(lesson.id, s); setStep(n + 1) }} />}
      {step > n && <div className="result">
        <h2>{score >= 80 ? 'Excellent! 🎉' : 'Good effort! 💪'}</h2>
        <p>You scored {score}%. Words you missed will come back in Review.</p>
        <div className="row center"><button className="btn" onClick={() => setStep(0)}>Study again</button><Link className="btn primary" to="/">Next lesson</Link></div>
      </div>}
    </div>
  )
}
