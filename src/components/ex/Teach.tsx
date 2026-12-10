import { useEffect } from 'react'
import type { Item } from '../../lib/exercises'
import { forms } from '../../lib/letters'
import { speak } from '../../lib/sound'
import { Ar, SayIt } from '../bits'
import WordCard from '../WordCard'
import { playWord } from '../../lib/audio'

type TeachItem = Extract<Item, { t: 'word' | 'letter' | 'note' }>

export default function Teach({ item }: { item: TeachItem }) {
  useEffect(() => {
    if (item.t === 'word' && item.word.hasAudio) playWord(item.word.id)
    if (item.t === 'letter') speak(item.letter.ch)
  }, [item])

  if (item.t === 'word') return <WordCard word={item.word} />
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
