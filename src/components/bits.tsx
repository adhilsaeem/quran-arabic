import { useEffect, useState, type ReactNode } from 'react'
import { canSpeak, speak, useAudioLoading, useLessonQuiet, playWord } from '../lib/audio'
import { isMl, loadVerseMl, setLang, verseMl, type Word } from '../lib/data'
import { commit } from '../lib/store'
import { t } from '../lib/i18n'
import { toast } from './game/Toast'

/** A verse translation: Malayalam when there is one, with an EN button to see the English; `hl` marks a stretch of the English. */
export function Trans({ en, vref, hl, className = 'verse-en' }: { en: string; vref?: string; hl?: [number, number]; className?: string }) {
  const [showEn, setShowEn] = useState(false)
  const want = isMl() && vref ? vref : undefined
  const [, loaded] = useState('')
  useEffect(() => { if (want && !verseMl(want)) { let on = true; loadVerseMl(want).then(() => on && loaded(want), () => {}); return () => { on = false } } }, [want])
  const ml = want && verseMl(want)
  const english = hl ? <>{en.slice(0, hl[0])}<mark className="gap-hl">{en.slice(...hl)}</mark>{en.slice(hl[1])}</> : en
  if (!ml) return <div className={className}>{english}</div>
  return (
    <div className={className + ' has-ml'}>
      {showEn ? <span lang="en">{english}</span> : <span className="ml" lang="ml">{ml}</span>}
      <button type="button" className="lang-chip" aria-pressed={showEn} aria-label={showEn ? t('Show the Malayalam translation') : t('Show the English translation')}
        onClick={e => { e.stopPropagation(); setShowEn(x => !x) }}>{showEn ? 'മല' : 'EN'}</button>
    </div>
  )
}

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

export function Speak({ word, big, label }: { word: Pick<Word, 'id' | 'en' | 'hasAudio'> & { form?: string }; big?: boolean; label?: string }) {
  const loading = useAudioLoading() === `w:${word.id}`
  const quiet = useLessonQuiet()
  // no recording: the device's Arabic voice reads the word (marked so it isn't taken for the reciter)
  const voice = !word.hasAudio && !!word.form && canSpeak()
  if ((!word.hasAudio && !voice) || quiet) return null
  return (
    <button type="button" className={'speak' + (big ? ' big' : '') + (loading ? ' loading' : '') + (voice ? ' tts' : '')} aria-label={label ?? t('Listen: {w}', { w: word.en })} aria-busy={loading}
      title={voice ? t("Your phone's voice (no recording)") : undefined}
      onClick={e => { e.preventDefault(); e.stopPropagation(); if (voice) speak(word.form!); else playWord(word.id) }}>
      {loading ? <span className="spinner" /> : <SpeakerIcon />}
    </button>
  )
}

/** Plays Arabic text with the device's Arabic voice; hidden when the device has none. */
export function SayIt({ text, big }: { text: string; big?: boolean }) {
  const quiet = useLessonQuiet()
  if (!canSpeak() || quiet) return null
  return <button type="button" className={'speak' + (big ? ' big' : '')} aria-label={t('Listen')} title={t("Your phone's voice")} onClick={e => { e.preventDefault(); speak(text) }}><SpeakerIcon /></button>
}

export const Spinner = ({ label }: { label?: string }) => <div className="loading-block" role="status"><span className="spinner" /> {label ?? t('Loading…')}</div>

export function Meter({ value, label }: { value: number; label?: string }) {
  return <div className="meter" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(value * 100)} aria-label={label}><div style={{ width: `${Math.max(0, Math.min(1, value)) * 100}%` }} /></div>
}

/** Five bars showing how well a word is known (its review box). */
export function Strength({ box }: { box?: number }) {
  if (box === undefined) return null
  return <span className="strength" title={t('Strength {n}/5', { n: box })} aria-label={t('Strength {n} of 5', { n: box })}>{[1, 2, 3, 4, 5].map(i => <i key={i} className={i <= box ? 'on' : ''} />)}</span>
}

/** The lesson's language (EN / മല), next to the headphones: questions, meanings and explanations change where they
 *  stand, on the same card with the answers so far. The app remembers it for the next lesson. */
export function LessonLangToggle() {
  const ml = isMl()
  const flip = async () => {
    const to = ml ? 'en' : 'ml'
    try { await setLang(to); commit(s => { s.settings.lessonLang = to }) }
    catch { toast({ icon: 'alert', title: t("Couldn't load Malayalam"), body: t('Check your connection and try again.') }) }
  }
  const label = ml ? t('Lesson in Malayalam · switch to English') : t('Lesson in English · switch to Malayalam')
  return <button type="button" className="icon-btn tint lang-toggle" onClick={flip} aria-label={label} title={label}><span lang={ml ? 'ml' : 'en'}>{ml ? 'മല' : 'EN'}</span></button>
}
