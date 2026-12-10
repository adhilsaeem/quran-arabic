import type { Word } from '../lib/data'
import { playWord } from '../lib/audio'
export const Ar = ({ children, className = '' }: { children: React.ReactNode; className?: string }) => <span className={'ar ' + className} lang="ar" dir="rtl">{children}</span>

/** Illustration: emoji when we have one, otherwise a calligraphic tile. */
export function Illustration({ word, size = 96 }: { word: Word; size?: number }) {
  if (word.img?.startsWith('svg:'))
    return <div className="illus" style={{ width: size, height: size }}><img src={`${import.meta.env.BASE_URL}img/words/${word.img.slice(4)}.svg`} alt={word.en} width={size * 0.82} height={size * 0.82} /></div>
  return word.img
    ? <div className="illus" style={{ fontSize: size * 0.7, width: size, height: size }} role="img" aria-label={word.en}>{word.img}</div>
    : <div className="illus fallback" style={{ fontSize: size * 0.42, width: size, height: size }} aria-hidden><Ar>{word.lemma}</Ar></div>
}

export function Speak({ word, big }: { word: Word; big?: boolean }) {
  if (!word.hasAudio) return null
  return <button type="button" className={'speak' + (big ? ' big' : '')} aria-label={`Listen: ${word.en}`} onClick={e => { e.preventDefault(); playWord(word.id) }}>🔊</button>
}
