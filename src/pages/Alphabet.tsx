import { useNavigate } from 'react-router-dom'
import { commit } from '../lib/store'
import { Ar } from '../components/bits'
import { forms, LETTERS, MARKS } from '../lib/letters'
import { canSpeak, speak } from '../lib/sound'
import { t } from '../lib/i18n'

export default function Alphabet() {
  const talk = canSpeak()
  const nav = useNavigate()
  return (
    <>
      <h1>{t('Arabic letters')}</h1>
      <p className="muted">{t('Arabic is written right to left, and its 28 letters join up. Most change shape at the start, middle and end of a word.')} {talk ? t('Tap a letter to hear it.') : ''}</p>
      <button className="btn primary" onClick={() => { commit(s => { s.settings.readsArabic = false }); nav('/play') }}>{t('Learn them step by step')}</button>
      <div className="letter-grid">
        {LETTERS.map(l => {
          const f = forms(l)
          return <button key={l.ch} className="letter-tile" onClick={() => speak(l.ch)} disabled={!talk} aria-label={`${l.name}: ${t(l.hint)}`}>
            <Ar className="big">{l.ch}</Ar>
            <strong>{l.name}</strong>
            <span className="muted small">{t(l.hint)}</span>
            <Ar className="forms-mini">{f.final} {f.medial} {f.initial}</Ar>
          </button>
        })}
      </div>
      <h2>{t('Vowel signs')}</h2>
      <div className="letter-grid">{MARKS.map(m => <button key={m.name} className="letter-tile" onClick={() => speak('ب' + m.mark)} disabled={!talk}><Ar className="big">{'ب' + m.mark}</Ar><strong>{m.name}</strong><span className="muted small">{t(m.hint)}</span></button>)}</div>
    </>
  )
}
