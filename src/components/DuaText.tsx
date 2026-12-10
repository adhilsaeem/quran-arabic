import { useEffect, useState } from 'react'
import { clipUrl, isMuted, playSequence, playWord, stopAudio, useLessonQuiet, usePlaying, verseUrl } from '../lib/audio'
import { gloss, translit, type Dua } from '../lib/data'
import { useData } from '../lib/DataContext'
import { useStore } from '../lib/store'
import { toast } from './game/Toast'
import { Ar } from './bits'

/** Recitation for a dua: whole verses when it is made of complete Quran verses, otherwise word by word. */
export function useDuaPlayer(dua: Dua, lines: number[]) {
  const d = useData()
  const playing = usePlaying()
  const quiet = useLessonQuiet()
  const [step, setStep] = useState<{ line: number; word: number } | null>(null)
  const sel = lines.map(i => dua.lines[i])
  const byVerse = sel.every(l => l.verse)
  const items = byVerse
    ? sel.map((l, k) => ({ key: `v:${l.verse}`, url: verseUrl(l.verse!), line: lines[k], word: -1 }))
    : lines.flatMap(i => dua.lines[i].w.map((id, j) => ({ id, line: i, word: j }))).filter(x => d.byId.get(x.id)?.au)
      .map(x => ({ key: `d:${x.line}:${x.word}`, url: clipUrl(d.byId.get(x.id)!.au!), line: x.line, word: x.word }))
  const words = lines.reduce((n, i) => n + dua.lines[i].w.length, 0)
  const missing = byVerse ? 0 : words - items.length
  const active = items.some(it => it.key === playing) || step !== null
  const play = () => {
    if (active) { stopAudio(); setStep(null); return }
    if (isMuted()) { toast({ icon: 'soundOff', title: 'Sound is off', body: 'Turn sound on with the speaker button at the top.' }); return }
    playSequence(items, i => setStep(i < 0 ? null : { line: items[i].line, word: items[i].word }), byVerse ? 200 : 60)
  }
  useEffect(() => () => stopAudio(), [])
  return { play, active, step, byVerse, canPlay: items.length > 0 && !quiet, missing }
}

export default function DuaText({ dua, lines, step, showTr = true, compact }: { dua: Dua; lines: number[]; step?: { line: number; word: number } | null; showTr?: boolean; compact?: boolean }) {
  const d = useData()
  const s = useStore()
  const [sel, setSel] = useState<{ line: number; id: number } | null>(null)
  return (
    <div className={'dua-text' + (compact ? ' compact' : '')}>
      {lines.map(i => {
        const l = dua.lines[i]
        const ws = l.w.map(id => d.byId.get(id)!).filter(Boolean)
        const lineOn = step?.line === i
        const pick = sel?.line === i ? d.byId.get(sel.id) : undefined
        return (
          <div key={i} className={'dua-line' + (lineOn ? ' on' : '')}>
            {l.note && <div className="dua-note">{l.note}</div>}
            <div className="dua-ar" dir="rtl" lang="ar">
              {ws.map((w, j) => (
                <button key={j} type="button" className={'dua-w' + (lineOn && (step!.word === j || step!.word < 0) ? ' on' : '') + (pick?.id === w.id && sel?.line === i ? ' sel' : '') + (w.id in s.cards ? ' known' : '')}
                  onClick={() => { setSel(sel?.line === i && sel.id === w.id ? null : { line: i, id: w.id }); if (w.au) playWord(w.id) }}>
                  <Ar>{w.form}</Ar>
                </button>
              ))}
              {l.count && <span className="count-badge" aria-label={`${l.count} times`}>×{l.count}</span>}
            </div>
            {pick && <div className="word-pop" role="status"><b>{translit(pick)}</b> · {gloss(pick)}{d.linkOf.has(pick.id) && <span className="muted small"> · also in the Quran</span>}</div>}
            {showTr && <div className="dua-tr">{ws.map(w => translit(w)).join(' ')}</div>}
            <div className="dua-en">{l.en}</div>
          </div>
        )
      })}
    </div>
  )
}
