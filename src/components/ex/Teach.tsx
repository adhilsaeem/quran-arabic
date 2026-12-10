import { useEffect } from 'react'
import type { Item } from '../../lib/exercises'
import { forms } from '../../lib/letters'
import { speak } from '../../lib/sound'
import { Ar, SayIt } from '../bits'
import WordCard from '../WordCard'
import { playWord } from '../../lib/audio'
import DuaText, { useDuaPlayer } from '../DuaText'
import type { Dua } from '../../lib/data'
import { Icon } from '../Icon'

type TeachItem = Extract<Item, { t: 'word' | 'letter' | 'note' | 'dua' }>

/** `active`: the card is on screen (in the feed, neighbours are mounted too, and only the visible one may play). */
export default function Teach({ item, active = true }: { item: TeachItem; active?: boolean }) {
  useEffect(() => {
    if (!active) return
    if (item.t === 'word' && item.word.hasAudio) playWord(item.word.id)
    if (item.t === 'letter') speak(item.letter.ch)
  }, [item, active])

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
  return (
    <article className="card dua-card">
      <div className="dua-head">
        <div><h2>{dua.title}</h2><p className="muted small">{dua.when}</p></div>
        {p.canPlay && <button className="speak big" onClick={p.play} aria-label={p.active ? 'Stop' : 'Play'}><Icon name={p.active ? 'stop' : 'play'} /></button>}
      </div>
      <DuaText dua={dua} lines={lines} step={p.step} />
      {dua.src && <p className="muted small">{dua.src}</p>}
    </article>
  )
}
