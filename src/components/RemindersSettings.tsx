import { useState } from 'react'
import { type Reminders } from '../lib/game'
import { disableReminders, enableReminders, pushStatus, sendTest, updateReminders, type PushStatus } from '../lib/push'
import { useStore } from '../lib/store'
import { toast } from './game/Toast'
import { Icon } from './Icon'
import { t, tk } from '../lib/i18n'

const NOTE: Partial<Record<PushStatus, string>> = {
  unconfigured: tk('Reminders are coming soon.'),
  unsupported: tk('This browser can’t show reminders. Try Chrome, Edge, Firefox or Safari.'),
  install: tk('On iPhone and iPad, add the app to your Home Screen first (Share → Add to Home Screen), then open it from there.'),
  denied: tk('Notifications are blocked for this site. Allow them in your browser or phone settings, then come back.'),
}

/** Profile → Reminders: daily practice and morning/evening adhkar notifications. */
export default function RemindersSettings() {
  const r = useStore().settings.reminders
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState<PushStatus>(() => pushStatus())
  const note = NOTE[status]

  const run = async (f: () => Promise<unknown>) => {
    setBusy(true)
    try { await f() } catch (e) { toast({ icon: 'alert', title: t('Couldn’t update reminders'), body: (e as Error).message }) }
    setBusy(false); setStatus(pushStatus())
  }
  const toggle = (on: boolean) => run(async () => {
    if (!on) return disableReminders()
    const st = await enableReminders(r)
    if (st === 'ok') toast({ icon: 'check', title: t('Reminders are on') })
    setStatus(st)
  })
  const set = (patch: Partial<Reminders>) => run(() => updateReminders({ ...r, ...patch }))
  const time = (k: 'practice' | 'morning' | 'evening', label: string) => (
    <div className="set-row g-row rem-row" key={k}>
      <label className="rem-label"><input type="checkbox" checked={r[k] !== null} disabled={busy || !r.on} onChange={e => set({ [k]: e.target.checked ? ({ practice: '19:00', morning: '06:30', evening: '17:30' } as const)[k] : null })} /> {label}</label>
      <input type="time" value={r[k] ?? ''} disabled={busy || !r.on || r[k] === null} aria-label={t('{label} time', { label })} onChange={e => e.target.value && set({ [k]: e.target.value })} />
    </div>
  )

  return (
    <div className="settings group">
      <label className="set-row g-row"><span className="sq" style={{ background: '#E5484D' }} aria-hidden><Icon name="bell" /></span><span className="g-label">{t('Reminders')}<span className="small muted block">{note ? t(note) : t('Notifications on this device, even when the app is closed.')}</span></span>
        <input type="checkbox" className="switch" checked={r.on && status === 'ok'} disabled={busy || (status !== 'ok' && !r.on)} onChange={e => toggle(e.target.checked)} /></label>
      {r.on && status === 'ok' && <>
        {time('practice', t('Daily practice'))}
        {time('morning', t('Morning adhkar'))}
        {time('evening', t('Evening adhkar'))}
        <p className="small muted g-note">{t('The practice reminder is skipped on days you have already met your goal.')}</p>
        <button className="btn g-btn" disabled={busy} onClick={() => run(async () => { await sendTest(); toast({ icon: 'check', title: t('Test sent'), body: t('It should arrive in a few seconds.') }) })}>{t('Send a test notification')}</button>
      </>}
    </div>
  )
}
