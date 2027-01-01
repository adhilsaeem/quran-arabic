import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { gloss, isBaseToken, isMl, isToken, partGloss, posLabel, translit, type VerseWord } from '../lib/data'
import { canSpeak, clipUrl, playClip, speak } from '../lib/audio'
import { useData } from '../lib/DataContext'
import { KNOWN_BOX } from '../lib/game'
import { useStore } from '../lib/store'
import { Ar, Speak } from './bits'
import { Icon } from './Icon'
import { t } from '../lib/i18n'

const pad = (n: number) => String(n).padStart(3, '0')

/**
 * A verse whose words can be tapped (when `tap`): each opens the word sheet. `cls` gives a word its class (highlight,
 * known…). Words with no entry (id ≤ 0) are plain text.
 */
export function VerseText({ words, refKey, tap = true, cls, render }: {
  words: VerseWord[]; refKey: string; tap?: boolean; cls?: (w: VerseWord, i: number) => string
  /** custom content for a word (a blank in a check) */
  render?: (w: VerseWord, i: number) => React.ReactNode | undefined
}) {
  const [open, setOpen] = useState<number | null>(null)
  return (
    <>
      <div className="ar verse" dir="rtl" lang="ar">{words.map((w, i) => {
        const custom = render?.(w, i)
        if (custom !== undefined) return custom
        const c = cls?.(w, i) ?? ''
        return tap && w[1] > 0
          ? <span key={i}><button type="button" className={'vw ' + c} onClick={e => { e.stopPropagation(); setOpen(i) }} aria-label={t('{w}: details', { w: w[2] || t('word') })}>{w[0]}</button> </span>
          : <span key={i} className={c}>{w[0]} </span>
      })}</div>
      {open !== null && <WordSheet w={words[open]} refKey={refKey} pos={open + 1} onClose={() => setOpen(null)} />}
    </>
  )
}

/** One word of a verse: what it means here, its pieces (and + the + word + his) and the word it comes from. */
export function WordSheet({ w, refKey, pos, onClose }: { w: VerseWord; refKey: string; pos: number; onClose: () => void }) {
  const d = useData()
  const s = useStore()
  useEffect(() => { const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose(); addEventListener('keydown', k); return () => removeEventListener('keydown', k) }, [onClose])
  const word = d.byId.get(w[1])
  // where the lemma groups separate words (ذا: هَٰذَا, ذَٰلِكَ, أُولَٰئِكَ …) the word tapped is the form with its spelling
  const base = (word?.own != null ? d.formsOf.get(word.id)?.find(f => isToken(f, w)) ?? (isBaseToken(word, w) ? word : undefined) : undefined) ?? word
  const [c, v] = refKey.split(':').map(Number)
  const known = (s.cards[base?.id ?? w[1]]?.box ?? 0) >= KNOWN_BOX
  const parts = w[4]
  const here = w[2]?.replace(/\s+/g, ' ').trim()
  // in Malayalam: the word's meaning, with the English meaning in this verse underneath (only English has it per verse)
  const mlMain = isMl() && base ? gloss(base) : null
  return createPortal(
    <div className="sheet-back" onClick={onClose}>
      <div className="sheet word-sheet" role="dialog" aria-modal="true" aria-label={t('Word in this verse')} onClick={e => e.stopPropagation()}>
        <div className="sheet-head">
          <Ar className="med">{w[0]}</Ar>
          <span className="ws-head">{w[3] && <i>{translit({ tr: w[3] })}</i>}{mlMain ? <><b className="ml" lang="ml">{mlMain}</b>{here && <small className="ws-here">{t('here: {w}', { w: here })}</small>}</> : <b>{here}</b>}</span>
          {c > 0 && v > 0
            ? <button type="button" className="speak" aria-label={t('Listen to this word')} onClick={() => playClip(clipUrl(`wbw/${pad(c)}_${pad(v)}_${pad(pos)}.mp3`))}><Icon name="soundOn" /></button>
            : canSpeak() && <button type="button" className="speak tts" aria-label={t('Listen to this word')} title={t("Your phone's voice (no recording)")} onClick={() => speak(w[0])}><Icon name="soundOn" /></button>}
          <button className="icon-btn" onClick={onClose} aria-label={t('Close')} autoFocus><Icon name="close" /></button>
        </div>
        {parts && parts.length > 1 && <div className="parts ws-parts">
          <span className="caption-sm">{t("How it's built")}</span>
          <div className="parts-row" dir="rtl">
            {parts.map(([ar, k, en], i) => <span key={i} className={'part k-' + k} dir="ltr">
              <Ar>{ar}</Ar><small>{k === 'the' ? partGloss('the') : k === 'word' ? (base ? gloss(base) : '') : partGloss(en ?? '')}</small>
            </span>)}
          </div>
        </div>}
        {base && <div className="ws-base">
          <span className="caption-sm">{t('From the word')}</span>
          <div className="ws-row">
            <Ar className="med">{base.form}</Ar>
            <span className="sl-en"><b>{gloss(base)}</b><span className="small muted">{translit(base)} · {posLabel(base)}{base.root ? ` · ${t('root {r}', { r: base.root.split('').join(' ') })}` : ''} · {t('{n}× in the Quran', { n: (base.own ?? base.freq).toLocaleString() })}</span></span>
            <span className={'ws-badge' + (known ? ' on' : '')}>{known ? t('Learned') : t('New')}</span>
            <Speak word={base} />
          </div>
        </div>}
      </div>
    </div>,
    document.body,
  )
}
