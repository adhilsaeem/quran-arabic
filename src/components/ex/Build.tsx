import { useState } from 'react'
import { playWord } from '../../lib/audio'
import { gloss } from '../../lib/data'
import type { Item } from '../../lib/exercises'
import { feedback } from '../../lib/sound'
import { Ar, Speak } from '../bits'
import { Icon } from '../Icon'

type BuildItem = Extract<Item, { t: 'build' }>

/** Spell the word by tapping its letters in order (right to left). */
export default function Build({ item, onAnswer }: { item: BuildItem; onAnswer: (ok: boolean) => void }) {
  const [used, setUsed] = useState<number[]>([]) // indexes into tiles
  const [checked, setChecked] = useState(false)
  const built = used.map(i => item.tiles[i]).join('')
  const check = () => {
    if (checked || !used.length) return
    setChecked(true); onAnswer(built === item.answer); setTimeout(() => playWord(item.wid), 450)
  }
  return (
    <div className="ex">
      <h2 className="prompt">Spell the word for “{gloss(item.word)}”</h2>
      <div className="stimulus"><Speak word={item.word} big label="Hear the word" /></div>
      <div className={'build-slot' + (checked ? (built === item.answer ? ' right' : ' wrong') : '')} aria-live="polite">
        <Ar className="big">{built || ' '}</Ar>
        {checked && built !== item.answer && <div className="small">Correct: <Ar className="med">{item.word.form}</Ar></div>}
        {checked && built === item.answer && <div className="small"><Ar className="med">{item.word.form}</Ar></div>}
      </div>
      <div className="tiles" dir="rtl">
        {item.tiles.map((c, i) => (
          <button key={i} className="tile-btn" disabled={checked || used.includes(i)} onClick={() => { feedback('tap'); setUsed(u => u.includes(i) ? u : [...u, i]) }}><Ar>{c}</Ar></button>
        ))}
      </div>
      {!checked && <div className="row center nomargin">
        <button className="btn" disabled={!used.length} onClick={() => setUsed(u => u.slice(0, -1))} aria-label="Undo"><Icon name="undo" size={22} /></button>
        <button className="btn primary" disabled={!used.length} onClick={check}>Check</button>
      </div>}
    </div>
  )
}
