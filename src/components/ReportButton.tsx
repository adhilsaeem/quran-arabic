import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import type { Item } from '../lib/exercises'
import { t, tk } from '../lib/i18n'
import { checkReportsEnabled, describe, REASONS, sendReport, useReportsEnabled, type Reason } from '../lib/report'
import { toast } from './game/Toast'
import { Icon } from './Icon'

const LABELS: Record<Reason, string> = {
  meaning: tk('Wrong meaning'), arabic: tk('Arabic text or vowels'), audio: tk('Audio problem'),
  translation: tk('Translation'), answer: tk('My answer was marked wrong'), other: tk('Something else'),
}

/** The flag at the top of a lesson: reports a problem with the card on screen. */
export default function ReportButton({ item, place, lesson }: { item: Item | undefined; place: 'play' | 'practice'; lesson?: string }) {
  const on = useReportsEnabled()
  const [open, setOpen] = useState<Item | null>(null)
  useEffect(() => { checkReportsEnabled() }, [])
  if (!on || !item) return null
  return (
    <>
      <button className="icon-btn report-btn" onClick={() => setOpen(item)} aria-label={t('Report a problem with this card')} title={t('Report a problem')}>
        <Icon name="alert" size={20} />
      </button>
      {open && <ReportSheet item={open} place={place} lesson={lesson ?? ''} onClose={() => setOpen(null)} />}
    </>
  )
}

function ReportSheet({ item, place, lesson, onClose }: { item: Item; place: 'play' | 'practice'; lesson: string; onClose: () => void }) {
  const [reason, setReason] = useState<Reason | null>(null)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const first = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    first.current?.focus()
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    addEventListener('keydown', esc)
    return () => removeEventListener('keydown', esc)
  }, [onClose])
  const send = async () => {
    if (!reason) return
    setBusy(true)
    const r = await sendReport({ reason, message, card: describe(item), place, lesson })
    toast(r === 'sent'
      ? { icon: 'check', title: t('Thanks for the report'), body: t("We'll look at this card.") }
      : { icon: 'alert', title: t('Saved for later'), body: t("You're offline. The report will be sent when you're back online.") })
    onClose()
  }
  return createPortal(
    <div className="sheet-back" onClick={onClose}>
      <div className="sheet report-sheet" role="dialog" aria-modal="true" aria-labelledby="report-title" onClick={e => e.stopPropagation()}>
        <div className="sheet-head">
          <h2 id="report-title">{t('Report a problem')}</h2>
          <span className="muted" />
          <button className="icon-btn" onClick={onClose} aria-label={t('Close')}><Icon name="close" /></button>
        </div>
        <p className="muted small">{t("What's wrong with this card?")}</p>
        <div className="report-reasons" role="radiogroup" aria-label={t('Problem')}>
          {REASONS.map((r, i) => (
            <button key={r} ref={i === 0 ? first : undefined} type="button" role="radio" aria-checked={reason === r} className={'report-reason' + (reason === r ? ' on' : '')} onClick={() => setReason(r)}>
              {t(LABELS[r])}
            </button>
          ))}
        </div>
        <label className="report-msg">
          <span className="small muted">{t('Tell us more (optional)')}</span>
          <textarea value={message} maxLength={1000} rows={3} onChange={e => setMessage(e.target.value)} placeholder={t('e.g. the meaning should be “garden”')} />
        </label>
        <button className="btn primary wide" disabled={!reason || busy} onClick={send}>{busy ? t('Sending…') : t('Send report')}</button>
      </div>
    </div>,
    document.body,
  )
}
