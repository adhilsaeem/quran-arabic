import { useEffect, useState } from 'react'
import { canSpeak, clipUrl, duaUrl, isMuted, playSequence, sayWord, stopAudio, useLessonQuiet, usePlaying, verseUrl, wakeSpeech, warm, type SeqItem } from '../lib/audio'
import { gloss, lineNote, lineText, translit, type Dua } from '../lib/data'
import { useData } from '../lib/DataContext'
import { useStore } from '../lib/store'
import { toast } from './game/Toast'
import { Ar } from './bits'
import { t } from '../lib/i18n'

/** Recitation for a dua: whole verses when it is made of complete Quran verses, otherwise whole lines where there is
 *  a recording (lines that follow each other in it are played in one go), otherwise word by word. */
export function useDuaPlayer(dua: Dua, lines: number[]) {
  const d = useData()
  const playing = usePlaying()
  const quiet = useLessonQuiet()
  const [step, setStep] = useState<{ line: number; word: number } | null>(null)
  const sel = lines.map(i => dua.lines[i])
  const byVerse = sel.every(l => l.verse)
  // word by word: the recitation clip, or the device's Arabic voice for words with no recording
  const speech = canSpeak()
  type Step = SeqItem & { line: number; word: number }
  const wordItems = (i: number): Step[] => dua.lines[i].w.map((id, j) => ({ w: d.byId.get(id), line: i, word: j })).filter(x => x.w && (x.w.au || speech))
    .map(x => x.w!.au
      ? { key: `d:${x.line}:${x.word}`, url: clipUrl(x.w!.au), line: x.line, word: x.word }
      : { key: `d:${x.line}:${x.word}`, text: x.w!.form, line: x.line, word: x.word })
  const items: Step[] = byVerse
    ? sel.map((l, k) => ({ key: `v:${l.verse}`, url: verseUrl(l.verse!), line: lines[k], word: -1 }))
    : lines.flatMap((i, k): Step[] => {
      const r = dua.lines[i].rec, before = k ? dua.lines[lines[k - 1]].rec : undefined
      if (!r) return wordItems(i)
      return [{ key: `r:${dua.id}:${i}`, url: duaUrl(r[0]), from: r[1], to: r[2], join: before?.[0] === r[0] && r[1] - before[2] < 1.5, line: i, word: -1 }]
    })
  const recs = byVerse ? '' : [...new Set(sel.flatMap(l => l.rec ? [duaUrl(l.rec[0])] : []))].join(' ')
  const missing = byVerse ? 0 : lines.reduce((n, i) => n + (dua.lines[i].rec ? 0 : dua.lines[i].w.length - wordItems(i).length), 0)
  const active = items.some(it => it.key === playing) || step !== null
  const play = () => {
    if (active) { stopAudio(); setStep(null); return }
    if (isMuted()) { toast({ icon: 'soundOff', title: t('Sound is off'), body: t('Turn sound on in Profile → Settings.') }); return }
    const words = lines.flatMap(wordItems)
    if (!byVerse && words.some(x => x.text)) wakeSpeech()
    const run = (list: Step[], fallback?: () => void) => playSequence(list, i => setStep(i < 0 ? null : { line: list[i].line, word: list[i].word }), byVerse ? 200 : 60, fallback)
    run(items, recs ? () => run(words) : undefined)
  }
  useEffect(() => () => stopAudio(), [])
  useEffect(() => { if (recs && !quiet && !isMuted()) warm(recs.split(' ')) }, [recs, quiet])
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
            {l.note && <div className="dua-note">{lineNote(dua, i)}</div>}
            <div className="dua-ar" dir="rtl" lang="ar">
              {ws.map((w, j) => (
                <button key={j} type="button" className={'dua-w' + (lineOn && (step!.word === j || step!.word < 0) ? ' on' : '') + (pick?.id === w.id && sel?.line === i ? ' sel' : '') + (w.id in s.cards ? ' known' : '')}
                  onClick={() => { setSel(sel?.line === i && sel.id === w.id ? null : { line: i, id: w.id }); sayWord(w.id, w.form) }}>
                  <Ar>{w.form}</Ar>
                </button>
              ))}
              {l.count && <span className="count-badge" aria-label={t('{n} times', { n: l.count })}>×{l.count}</span>}
            </div>
            {pick && <div className="word-pop" role="status"><b>{translit(pick)}</b> · {gloss(pick)}{d.linkOf.has(pick.id) && <span className="muted small"> · {t('also in the Quran')}</span>}</div>}
            {showTr && <div className="dua-tr">{ws.map(w => translit(w)).join(' ')}</div>}
            <div className="dua-en">{lineText(dua, i)}</div>
          </div>
        )
      })}
    </div>
  )
}
