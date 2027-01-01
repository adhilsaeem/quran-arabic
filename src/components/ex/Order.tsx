import { useState } from 'react'
import type { Item } from '../../lib/exercises'
import { feedback } from '../../lib/sound'
import { Ar } from '../bits'
import { Icon } from '../Icon'
import { lt, t } from '../../lib/i18n'

type OrderItem = Extract<Item, { t: 'order' }>

/** Rebuild a phrase of a prayer by tapping its words in order (right to left). */
export default function Order({ item, onAnswer }: { item: OrderItem; onAnswer: (ok: boolean) => void }) {
  const [used, setUsed] = useState<number[]>([]) // positions in tiles
  const [checked, setChecked] = useState<boolean | null>(null)
  const built = used.map(i => item.tiles[i])
  // the same word may appear twice in a phrase: compare spellings, not positions
  const ok = () => built.length === item.words.length && built.every((t, k) => item.words[t].form === item.words[k].form)
  const check = () => { if (checked !== null || used.length !== item.words.length) return; const r = ok(); setChecked(r); onAnswer(r) }
  return (
    <div className="ex">
      <h2 className="prompt">{item.prompt()}</h2>
      <p className="hint">“{item.en()}”</p>
      <div className={'order-slot' + (checked === null ? '' : checked ? ' right' : ' wrong')} dir="rtl" aria-live="polite">
        {built.length ? built.map((t, k) => <button key={k} className="order-w" disabled={checked !== null} onClick={() => setUsed(u => u.filter((_, j) => j !== k))}><Ar>{item.words[t].form}</Ar></button>)
          : <span className="muted small" dir="ltr">{lt('Tap the words below, starting from the right')()}</span>}
      </div>
      {checked === false && <div className="small">{t('Correct order:')} <Ar className="med">{item.words.map(w => w.form).join(' ')}</Ar></div>}
      <div className="tiles order-tiles" dir="rtl">
        {item.tiles.map((t, i) => <button key={i} className="order-w" disabled={checked !== null || used.includes(i)} onClick={() => { feedback('tap'); setUsed(u => u.includes(i) ? u : [...u, i]) }}><Ar>{item.words[t].form}</Ar></button>)}
      </div>
      {checked === null && <div className="row center nomargin">
        <button className="btn" disabled={!used.length} onClick={() => setUsed(u => u.slice(0, -1))} aria-label={t('Undo')}><Icon name="undo" size={22} /></button>
        <button className="btn primary" disabled={used.length !== item.words.length} onClick={check}>{t('Check')}</button>
      </div>}
    </div>
  )
}
