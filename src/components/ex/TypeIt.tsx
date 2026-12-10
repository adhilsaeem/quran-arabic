import { useState } from 'react'
import { playWord } from '../../lib/audio'
import { latin, translit } from '../../lib/data'
import type { Item } from '../../lib/exercises'
import { Ar, Speak } from '../bits'

type TypeItem = Extract<Item, { t: 'type' }>

/** Accepts the transliteration without accents, apostrophes or hyphens, and with or without "al-". */
export const typedOk = (input: string, tr: string) => {
  const a = latin(input), b = latin(tr)
  return !!a && (a === b || a === b.replace(/^a?l/, '') || 'a' + a === b)
}

export default function TypeIt({ item, onAnswer }: { item: TypeItem; onAnswer: (ok: boolean) => void }) {
  const [v, setV] = useState('')
  const [checked, setChecked] = useState<boolean | null>(null)
  const check = () => {
    if (checked !== null || !v.trim()) return
    const ok = typedOk(v, translit(item.word))
    setChecked(ok); onAnswer(ok); setTimeout(() => playWord(item.wid), 450)
  }
  return (
    <div className="ex">
      <h2 className="prompt">Type how this word is read</h2>
      <div className="stimulus"><div className="headword"><Ar className="big">{item.word.form}</Ar><Speak word={item.word} big /></div></div>
      <form className="type-form" onSubmit={e => { e.preventDefault(); check() }}>
        <input className={'search type-input' + (checked === null ? '' : checked ? ' right' : ' wrong')} value={v} onChange={e => setV(e.target.value)}
          placeholder="e.g. kitāb or kitab" autoFocus autoComplete="off" autoCapitalize="off" spellCheck={false} disabled={checked !== null} aria-label="Transliteration" />
        {checked === null && <button className="btn primary" disabled={!v.trim()}>Check</button>}
      </form>
      <p className="muted small">Accents are optional: “qala” counts for “qāla”.</p>
    </div>
  )
}
