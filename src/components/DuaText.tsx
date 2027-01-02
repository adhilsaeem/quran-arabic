import { useEffect, useState } from 'react'
import { duaUrl, isMuted, playSequence, playWord, stopAudio, useLessonQuiet, usePlaying, verseUrl, warm, type SeqItem } from '../lib/audio'
import { gloss, lineNote, lineText, recitation, translit, type Dua } from '../lib/data'
import { useData } from '../lib/DataContext'
import { useStore } from '../lib/store'
import { toast } from './game/Toast'
import { Ar } from './bits'
import { t } from '../lib/i18n'

/** Recitation for a prayer: only where all of it is read whole by one reciter (complete Quran verses, or a recording of
 *  every line; lines that follow each other in it are played in one go). Otherwise there is no Play button. */
export function useDuaPlayer(dua: Dua, lines: number[]) {
  const playing = usePlaying()
  const quiet = useLessonQuiet()
  const [step, setStep] = useState<{ line: number; word: number } | null>(null)
  const sel = lines.map(i => dua.lines[i])
  const how = recitation(dua, lines), byVerse = how === 'verse'
  const items: (SeqItem & { line: number })[] = byVerse
    ? sel.map((l, k) => ({ key: `v:${l.verse}`, url: verseUrl(l.verse!), line: lines[k] }))
    : how === 'rec' ? sel.map((l, k) => {
      const r = l.rec!, before = sel[k - 1]?.rec
      return { key: `r:${dua.id}:${lines[k]}`, url: duaUrl(r[0]), from: r[1], to: r[2], join: before?.[0] === r[0] && r[1] - before[2] < 1.5, line: lines[k] }
    }) : []
  const recs = how === 'rec' ? [...new Set(items.map(x => x.url))].join(' ') : ''
  const active = items.some(it => it.key === playing) || step !== null
  const play = () => {
    if (active) { stopAudio(); setStep(null); return }
    if (isMuted()) { toast({ icon: 'soundOff', title: t('Sound is off'), body: t('Turn sound on in Profile → Settings.') }); return }
    playSequence(items, i => setStep(i < 0 ? null : { line: items[i].line, word: -1 }), byVerse ? 200 : 60,
      () => toast({ icon: 'alert', title: t("Couldn't load the recitation"), body: t('Check your connection and try again.') }))
  }
  useEffect(() => () => stopAudio(), [])
  useEffect(() => { if (recs && !quiet && !isMuted()) warm(recs.split(' ')) }, [recs, quiet])
  return { play, active, step, canPlay: items.length > 0 && !quiet }
}

export default function DuaText({ dua, lines, step }: { dua: Dua; lines: number[]; step?: { line: number; word: number } | null }) {
  const d = useData()
  const s = useStore()
  const [sel, setSel] = useState<{ line: number; id: number } | null>(null)
  return (
    <div className="dua-text">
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
                  onClick={() => { setSel(sel?.line === i && sel.id === w.id ? null : { line: i, id: w.id }); stopAudio(); playWord(w.id) }}>
                  <Ar>{w.form}</Ar>
                </button>
              ))}
              {l.count && <span className="count-badge" aria-label={t('{n} times', { n: l.count })}>×{l.count}</span>}
            </div>
            {pick && <div className="word-pop" role="status"><b>{translit(pick)}</b> · {gloss(pick)}{d.linkOf.has(pick.id) && <span className="muted small"> · {t('also in the Quran')}</span>}</div>}
            <div className="dua-tr">{ws.map(w => translit(w)).join(' ')}</div>
            <div className="dua-en">{lineText(dua, i)}</div>
          </div>
        )
      })}
    </div>
  )
}
