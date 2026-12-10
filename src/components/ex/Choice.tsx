import { useEffect, useState } from 'react'
import { playWord } from '../../lib/audio'
import type { Item } from '../../lib/exercises'
import { speak } from '../../lib/sound'
import { Ar, Illustration, SayIt, Speak } from '../bits'

type ChoiceItem = Extract<Item, { t: 'choice' }>

export default function Choice({ item, onAnswer, active = true }: { item: ChoiceItem; onAnswer: (ok: boolean) => void; active?: boolean }) {
  const [picked, setPicked] = useState<string | null>(null)
  const w = item.word

  // listening exercises play straight away
  useEffect(() => {
    if (!active) return
    if (item.kind === 'listen' && item.audio) playWord(item.audio)
    if (item.kind === 'hear-letter' && item.tts) speak(item.tts)
  }, [item, active])

  const answer = (id: string) => {
    if (picked !== null) return
    setPicked(id)
    onAnswer(id === item.answer)
    // after the right/wrong chime, so they don't overlap
    if (w?.hasAudio && item.kind !== 'listen') setTimeout(() => playWord(w.id), 450)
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
      <h2 className="prompt">{item.prompt}</h2>
      <div className="stimulus">
        {item.img && <Illustration word={item.img} size={120} />}
        {item.kind === 'listen' && w && <Speak word={w} big label="Play the word again" />}
        {item.kind === 'hear-letter' && item.tts && <SayIt text={item.tts} big />}
        {item.ar && <div className="headword"><Ar className="big">{item.ar}</Ar>
          {item.audio && item.kind !== 'listen' && <Speak word={{ id: item.audio, en: item.ar, hasAudio: true }} big />}
          {!item.audio && item.tts && item.kind !== 'hear-letter' && <SayIt text={item.tts} big />}
        </div>}
        {item.text && <div className={item.kind === 'reverse' ? 'meaning big-meaning' : 'hint'}>{item.kind === 'reverse' ? `“${item.text}”` : item.text}</div>}
        {item.verse && <figure className="example gap">
          <div className="ar verse" dir="rtl" lang="ar">{item.verse.words.map((x, i) => i === item.verse!.blank
            ? <span key={i} className={'blank' + (picked !== null ? ' filled' : '')}>{picked !== null ? x : ' '.repeat(6)} </span>
            : <span key={i}>{x} </span>)}</div>
          <figcaption><div className="verse-en">{item.verse.t}</div><div className="ref">{item.verse.ref}</div></figcaption>
        </figure>}
      </div>
      <div className={'options' + (item.options.some(o => o.ar) ? ' ar-options' : '')} role="group" aria-label="Answers">
        {item.options.map((o, i) => {
          const cls = picked === null ? '' : o.id === item.answer ? ' right' : o.id === picked ? ' wrong' : ' dim'
          return <button key={o.id} className={'opt' + cls} onClick={() => answer(o.id)} disabled={picked !== null && cls === ' dim'}>
            <kbd className="key" aria-hidden>{i + 1}</kbd>
            {o.ar ? <Ar className="optar">{o.ar}</Ar> : <span>{o.text}</span>}
          </button>
        })}
      </div>
    </div>
  )
}
