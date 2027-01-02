import { useEffect, useState } from 'react'
import type { Item } from '../../lib/exercises'
import { isMl } from '../../lib/data'
import { hasClip } from '../../lib/audio'
import { Ar, Illustration, SayIt, Speak, Trans } from '../bits'
import { Icon } from '../Icon'
import { VerseText } from '../WordSheet'
import { t } from '../../lib/i18n'

type ChoiceItem = Extract<Item, { t: 'choice' }>

/** `onSkip`: on a listening question, "Can't listen now?" leaves it out (and the set's other listening questions) */
export default function Choice({ item, onAnswer, active = true, onSkip }: { item: ChoiceItem; onAnswer: (ok: boolean) => void; active?: boolean; onSkip?: () => void }) {
  const [picked, setPicked] = useState<string | null>(null)
  const w = item.word

  const answer = (id: string) => {
    if (picked !== null) return
    setPicked(id)
    onAnswer(id === item.answer)
  }

  // keys 1-4 pick an option
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || !active) return
      const n = Number(e.key)
      if (n >= 1 && n <= item.options.length) answer(item.options[n - 1].id)
    }
    addEventListener('keydown', on)
    return () => removeEventListener('keydown', on)
  })

  return (
    <div className="ex">
      <h2 className="prompt">{item.prompt()}</h2>
      <div className="stimulus">
        {item.img && <Illustration word={item.img} size={120} />}
        {item.kind === 'listen' && w && <Speak word={w} big label={t('Play the word')} />}
        {item.kind === 'hear-letter' && item.tts && <SayIt text={item.tts} big />}
        {onSkip && picked === null && (item.kind === 'listen' || item.kind === 'hear-letter') && <button type="button" className="skip-listen" onClick={onSkip}>
          <Icon name="headphones" size={16} />{t("Can't listen now?")} <b>{t('Skip')}</b></button>}
        {item.ar && <div className="headword"><Ar className="big">{item.ar}</Ar>
          {item.audio && item.kind !== 'listen' && <Speak word={{ id: item.audio, en: item.ar ?? '', hasAudio: hasClip(item.audio), form: item.ar }} big />}
          {!item.audio && item.tts && item.kind !== 'hear-letter' && <SayIt text={item.tts} big />}
        </div>}
        {item.text && <div className={item.kind === 'reverse' || item.kind === 'grammar' ? 'meaning big-meaning' : 'hint'}>{item.kind === 'reverse' || item.kind === 'grammar' ? `“${item.text()}”` : item.text()}</div>}
        {item.verse && <figure className="example gap">
          {picked !== null && item.verse.toks
            // answered: every word can be tapped for its meaning and pieces
            ? <VerseText words={item.verse.toks} refKey={item.verse.ref.replace(/^Quran /, '')} cls={(_, i) => i === item.verse!.blank ? (item.kind === 'sense' ? 'hl' : 'blank filled') : ''} />
            : <div className="ar verse" dir="rtl" lang="ar">{item.verse.words.map((x, i) => i === item.verse!.blank && item.kind === 'sense'
            ? <span key={i} className="hl">{x} </span>
            : i === item.verse!.blank
            ? <span key={i} className={'blank' + (picked !== null ? ' filled' : '')}>{picked !== null ? x : ' '.repeat(6)} </span>
            : <span key={i}>{x} </span>)}</div>}
          <figcaption><Trans en={item.verse.dua?.t() ?? item.verse.t} vref={/^Quran /.test(item.verse.ref) ? item.verse.ref.slice(6) : undefined} hl={item.verse.hl} />{isMl() && item.verse.mlHint && picked === null && <div className="ml-hint" lang="ml">ഈ വാക്ക്: <b>{item.verse.mlHint()}</b></div>}<div className="ref">{item.verse.dua?.ref() ?? item.verse.ref}</div></figcaption>
        </figure>}
      </div>
      <div className={'options' + (item.options.some(o => o.ar) ? ' ar-options' : '')} role="group" aria-label={t('Answers')}>
        {item.options.map((o, i) => {
          const cls = picked === null ? '' : o.id === item.answer ? ' right' : o.id === picked ? ' wrong' : ' dim'
          return <button key={o.id} className={'opt' + cls + (o.text && /\S{16}/.test(o.text()) ? ' long' : '')} onClick={() => answer(o.id)} disabled={picked !== null && cls === ' dim'}>
            <kbd className="key" aria-hidden>{i + 1}</kbd>
            {o.ar ? <Ar className="optar">{o.ar}</Ar> : <span>{o.text?.()}</span>}
          </button>
        })}
      </div>
    </div>
  )
}
