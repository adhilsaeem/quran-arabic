import type { ReactNode } from 'react'
import { useAudioLoading, useLessonQuiet, playWord } from '../lib/audio'
import type { Word } from '../lib/data'
import { canSpeak, speak } from '../lib/sound'

export const Ar = ({ children, className = '' }: { children: ReactNode; className?: string }) => <span className={'ar ' + className} lang="ar" dir="rtl">{children}</span>

/** Illustration: drawn SVG or emoji when we have one, otherwise the word in calligraphy on a tile. */
export function Illustration({ word, size = 96 }: { word: Word; size?: number }) {
  if (word.img?.startsWith('svg:'))
    return <div className="illus" style={{ width: size, height: size }}><img src={`${import.meta.env.BASE_URL}img/words/${word.img.slice(4)}.svg`} alt={word.en} width={size * 0.82} height={size * 0.82} /></div>
  return word.img
    ? <div className="illus" style={{ fontSize: size * 0.6, width: size, height: size }} role="img" aria-label={word.en}>{word.img}</div>
    : <div className="illus fallback" style={{ fontSize: size * 0.36, width: size, height: size }} aria-hidden><Ar>{word.lemma || word.form}</Ar></div>
}

const SpeakerIcon = () => <svg viewBox="0 0 24 24" width="1em" height="1em" aria-hidden><path fill="currentColor" d="M3 9v6h4l5 5V4L7 9H3zm13.5 3A4.5 4.5 0 0 0 14 8v8a4.5 4.5 0 0 0 2.5-4zM14 3.2v2.1a7 7 0 0 1 0 13.4v2.1a9 9 0 0 0 0-17.6z" /></svg>

export function Speak({ word, big, label }: { word: Pick<Word, 'id' | 'en' | 'hasAudio'>; big?: boolean; label?: string }) {
  const loading = useAudioLoading() === `w:${word.id}`
  const quiet = useLessonQuiet()
  if (!word.hasAudio || quiet) return null
  return (
    <button type="button" className={'speak' + (big ? ' big' : '') + (loading ? ' loading' : '')} aria-label={label ?? `Listen: ${word.en}`} aria-busy={loading}
      onClick={e => { e.preventDefault(); e.stopPropagation(); playWord(word.id) }}>
      {loading ? <span className="spinner" /> : <SpeakerIcon />}
    </button>
  )
}

/** Plays Arabic text with the device's Arabic voice; hidden when the device has none. */
export function SayIt({ text, big }: { text: string; big?: boolean }) {
  const quiet = useLessonQuiet()
  if (!canSpeak() || quiet) return null
  return <button type="button" className={'speak' + (big ? ' big' : '')} aria-label="Listen" onClick={e => { e.preventDefault(); speak(text) }}><SpeakerIcon /></button>
}

export const Spinner = ({ label = 'Loading…' }: { label?: string }) => <div className="loading-block" role="status"><span className="spinner" /> {label}</div>

export function Meter({ value, label }: { value: number; label?: string }) {
  return <div className="meter" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(value * 100)} aria-label={label}><div style={{ width: `${Math.max(0, Math.min(1, value)) * 100}%` }} /></div>
}

/** Five bars showing how well a word is known (its review box). */
export function Strength({ box }: { box?: number }) {
  if (box === undefined) return null
  return <span className="strength" title={`Strength ${box}/5`} aria-label={`Strength ${box} of 5`}>{[1, 2, 3, 4, 5].map(i => <i key={i} className={i <= box ? 'on' : ''} />)}</span>
}
