import { useEffect } from 'react'
import type { Item } from '../../lib/exercises'
import { forms } from '../../lib/letters'
import { speak } from '../../lib/sound'
import { Ar, SayIt } from '../bits'
import WordCard from '../WordCard'
import { playWord } from '../../lib/audio'
import DuaText, { useDuaPlayer } from '../DuaText'
import type { Dua } from '../../lib/data'

type TeachItem = Extract<Item, { t: 'word' | 'letter' | 'note' | 'dua' }>

export default function Teach({ item }: { item: TeachItem }) {
  useEffect(() => {
    if (item.t === 'word' && item.word.hasAudio) playWord(item.word.id)
    if (item.t === 'letter') speak(item.letter.ch)
  }, [item])

  if (item.t === 'word') return <WordCard word={item.word} />
  if (item.t === 'dua') return <DuaCard dua={item.dua} lines={item.lines} />
  if (item.t === 'letter') {
    const l = item.letter, f = forms(l)
    return (
      <article className="card letter-card">
        <div className="new-badge">New letter</div>
        <div className="headword"><Ar className="huge">{l.ch}</Ar><SayIt text={l.ch} big /></div>
        <div className="meaning">{l.name}</div>
        <div className="translit">sounds like: {l.hint}</div>
        <div className="forms-row" aria-label="Its shapes in a word">
          {(['final', 'medial', 'initial', 'isolated'] as const).map(k => <div key={k} className="form-cell"><Ar className="med">{f[k]}</Ar><span className="muted small">{k === 'initial' ? 'start' : k === 'medial' ? 'middle' : k === 'final' ? 'end' : 'alone'}</span></div>)}
        </div>
        {!l.joins && <p className="muted small">This letter never joins to the letter after it.</p>}
      </article>
    )
  }
  return (
    <article className="card note-card">
      <div className="new-badge">Tip</div>
      <h2>{item.title}</h2>
      <p>{item.body}</p>
      {item.ar && <div className="note-ar">{item.ar.map(a => <Ar key={a} className="med">{a}</Ar>)}</div>}
    </article>
  )
}

function DuaCard({ dua, lines }: { dua: Dua; lines: number[] }) {
  const p = useDuaPlayer(dua, lines)
  const part = lines.length < dua.lines.length
  return (
    <article className="card dua-card">
      <div className="new-badge">{part ? 'Part of a dua' : 'Learn this'}</div>
      <h2>{dua.title}</h2>
      <p className="muted small">{dua.when}</p>
      {p.canPlay && <button className="btn small-btn play-btn" onClick={p.play}>{p.active ? '■ Stop' : p.byVerse ? '▶ Play recitation' : '▶ Play word by word'}</button>}
      <DuaText dua={dua} lines={lines} step={p.step} />
      <p className="muted small">Tap any word to hear it and see its meaning.{dua.src ? ` Source: ${dua.src}.` : ''}</p>
    </article>
  )
}
