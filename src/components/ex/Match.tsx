import { useMemo, useState } from 'react'
import { playWord } from '../../lib/audio'
import { shuffle, type Item, type Opt } from '../../lib/exercises'
import { feedback } from '../../lib/sound'
import { Ar } from '../bits'

type MatchItem = Extract<Item, { t: 'match' }>

export default function Match({ item, onAnswer }: { item: MatchItem; onAnswer: (ok: boolean) => void }) {
  const left = useMemo(() => shuffle(item.pairs.map(p => p.left)), [item])
  const right = useMemo(() => shuffle(item.pairs.map(p => p.right)), [item])
  const [sel, setSel] = useState<{ side: 'l' | 'r'; id: string } | null>(null)
  const [done, setDone] = useState<Set<string>>(new Set())
  const [bad, setBad] = useState<string | null>(null)
  const [mistakes, setMistakes] = useState(0)

  const tap = (side: 'l' | 'r', o: Opt) => {
    if (done.has(o.id) || done.size === item.pairs.length) return
    if (side === 'l' && item.wids.length) playWord(Number(o.id))
    if (!sel || sel.side === side) { setSel({ side, id: o.id }); feedback('tap'); return }
    if (sel.id === o.id) {
      const next = new Set(done).add(o.id)
      setDone(next); setSel(null)
      if (next.size === item.pairs.length) onAnswer(mistakes <= 1)
      else feedback('tap')
    } else {
      setMistakes(m => m + 1); setBad(sel.side + sel.id + '|' + side + o.id); setSel(null); feedback('wrong')
      setTimeout(() => setBad(null), 450)
    }
  }
  const cls = (side: 'l' | 'r', o: Opt) => 'opt match-opt'
    + (done.has(o.id) ? ' matched' : '')
    + (sel?.side === side && sel.id === o.id ? ' selected' : '')
    + (bad?.split('|').includes(side + o.id) ? ' shake wrong' : '')
  const cell = (o: Opt) => o.ar ? <Ar className="optar">{o.ar}</Ar> : <span>{o.text}</span>

  return (
    <div className="ex">
      <h2 className="prompt">{item.prompt}</h2>
      <div className="match">
        <div className="col">{left.map(o => <button key={o.id} className={cls('l', o)} onClick={() => tap('l', o)} disabled={done.has(o.id)}>{cell(o)}</button>)}</div>
        <div className="col">{right.map(o => <button key={o.id} className={cls('r', o)} onClick={() => tap('r', o)} disabled={done.has(o.id)}>{cell(o)}</button>)}</div>
      </div>
    </div>
  )
}
