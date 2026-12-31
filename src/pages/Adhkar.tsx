import { useState } from 'react'
import { Navigate, useParams } from 'react-router-dom'
import DuaText, { useDuaPlayer } from '../components/DuaText'
import { Icon } from '../components/Icon'
import type { Dua } from '../lib/data'
import { useData } from '../lib/DataContext'
import { feedback } from '../lib/sound'

/** Morning/evening adhkar the app already has (texts in duas.json), with how many times each is said (Ḥiṣn al-Muslim). */
const LIST: { id: string; times: number }[] = [
  { id: 'kursi', times: 1 },
  { id: 'ikhlas', times: 3 },
  { id: 'falaq', times: 3 },
  { id: 'nas', times: 3 },
  { id: 'sayyid', times: 1 },
  { id: 'subhanallahwabihamdihi', times: 100 },
]

function Dhikr({ dua, times }: { dua: Dua; times: number }) {
  const lines = dua.lines.map((_, i) => i)
  const p = useDuaPlayer(dua, lines)
  const [n, setN] = useState(0)
  const done = n >= times
  return (
    <article className={'card dua-card adhkar-item' + (done ? ' done' : '')}>
      <div className="dua-head">
        <div><h2>{dua.title}</h2><p className="muted small">{times > 1 ? `${times} times` : 'Once'}{dua.src ? ` · ${dua.src}` : ''}</p></div>
        {p.canPlay && <button className="speak big" onClick={p.play} aria-label={p.active ? 'Stop' : 'Play'}><Icon name={p.active ? 'stop' : 'play'} /></button>}
      </div>
      <DuaText dua={dua} lines={lines} step={p.step} />
      {p.missing > 0 && <p className="muted small">{p.missing === 1 ? '1 word has' : `${p.missing} words have`} no recording, and this device has no Arabic voice to read {p.missing === 1 ? 'it' : 'them'}.</p>}
      <button className={'btn wide count-btn' + (done ? ' done' : '')} onClick={() => { if (!done) { setN(n + 1); feedback(n + 1 >= times ? 'right' : 'tap') } }} aria-label={`Count, ${n} of ${times}`}>
        {done ? <><Icon name="check" /> Done</> : times > 1 ? <>Tap to count · {n}/{times}</> : 'Mark as read'}
      </button>
    </article>
  )
}

/** Opened from the morning/evening reminder notifications. */
export default function Adhkar() {
  const { time } = useParams()
  const d = useData()
  if (time !== 'morning' && time !== 'evening') return <Navigate to="/" replace />
  const items = LIST.flatMap(x => { const dua = d.duaById.get(x.id); return dua ? [{ dua, times: x.times }] : [] })
  return (
    <div className="adhkar">
      <h1><Icon name={time === 'morning' ? 'sparkle' : 'moon'} /> {time === 'morning' ? 'Morning' : 'Evening'} adhkar</h1>
      <p className="muted small">{time === 'morning' ? 'Between Fajr and sunrise.' : 'Between ʿAṣr and Maghrib.'}</p>
      {items.map(x => <Dhikr key={x.dua.id} dua={x.dua} times={x.times} />)}
      <p className="muted small center">From Ḥiṣn al-Muslim. More of the morning and evening adhkar will be added.</p>
    </div>
  )
}
