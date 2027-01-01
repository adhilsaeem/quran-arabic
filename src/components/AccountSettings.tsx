// Profile's Account group: sign up / sign in with a username and name, then "Signed in as @user · saved".
import { useState, type FormEvent } from 'react'
import { deleteAccount, login, logout, register, useAccount } from '../lib/sync'
import { toast } from './game/Toast'
import { Icon } from './Icon'
import { t } from '../lib/i18n'

const sq = <span className="sq" style={{ background: '#0A84FF' }} aria-hidden><Icon name="user" /></span>

function when(ms: number) {
  if (!ms) return ''
  const d = new Date(ms), today = new Date()
  return d.toDateString() === today.toDateString() ? d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : d.toLocaleDateString()
}

export default function AccountSettings() {
  const { account, status } = useAccount()
  const [mode, setMode] = useState<null | 'signup' | 'signin'>(null)

  if (account) {
    const line = status === 'saving' ? t('Saving…') : status === 'offline' ? t('Offline: will save when you are back online') : status === 'error' ? t('Could not save. Will try again.')
      : account.dirty ? t('Saving…') : account.saved ? t('Saved {when}', { when: when(account.saved) }) : t('Saved')
    return <>
      <div className="group">
        <div className="g-row">{sq}<span className="g-label">{account.name}<span className="small muted block">@{account.username} · {line}</span></span></div>
        <button className="g-row" onClick={async () => { await logout(); toast({ icon: 'check', title: t('Signed out'), body: t('Your progress stays on this device too.') }) }}>
          <span className="sq" style={{ background: '#8E8E93' }} aria-hidden><Icon name="lock" /></span><span className="g-label">{t('Sign out')}</span></button>
        <button className="g-row danger" onClick={async () => {
          if (!confirm(t('Delete your account @{user} and the progress saved in it? This device keeps its own copy. This cannot be undone.', { user: account.username }))) return
          try { await deleteAccount(); toast({ icon: 'check', title: t('Account deleted') }) } catch (e) { toast({ icon: 'alert', title: t('Could not delete'), body: (e as Error).message }) }
        }}><span className="sq" style={{ background: '#C9342B' }} aria-hidden><Icon name="alert" /></span><span className="g-label">{t('Delete account')}</span></button>
      </div>
      <p className="small muted g-foot">{t('Your progress is saved to your account and comes back when you sign in on another device with the same username and name.')}</p>
    </>
  }

  return <>
    <div className="group">
      {!mode ? <>
        <button className="g-row" onClick={() => setMode('signup')}>{sq}<span className="g-label">{t('Save progress to an account')}<span className="small muted block">{t('Pick a username. Keep your progress if you change phones.')}</span></span><Icon name="chev" className="chev" /></button>
        <button className="g-row" onClick={() => setMode('signin')}><span className="sq" style={{ background: '#14915F' }} aria-hidden><Icon name="lock" /></span><span className="g-label">{t('I have an account: sign in')}</span><Icon name="chev" className="chev" /></button>
      </> : <AccountForm mode={mode} setMode={setMode} onCancel={() => setMode(null)} onDone={() => setMode(null)} />}
    </div>
  </>
}

/** The make-account / sign-in form (Profile and the first-use screen). */
export function AccountForm({ mode, setMode, onCancel, onDone, cancelLabel }: { mode: 'signup' | 'signin'; setMode: (m: 'signup' | 'signin') => void; onCancel: () => void; onDone: () => void; cancelLabel?: string }) {
  const [username, setUsername] = useState(''), [name, setName] = useState('')
  const [busy, setBusy] = useState(false), [error, setError] = useState('')
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (busy) return
    setBusy(true); setError('')
    try {
      if (mode === 'signup') await register(username, name)
      else await login(username, name, (xp, cloudXp) => confirm(t('This device has {xp} XP and your account has {cloud} XP. Join them? (Cancel uses only the account’s progress.)', { xp, cloud: cloudXp })))
      toast({ icon: 'check', title: mode === 'signup' ? t('Account made') : t('Signed in'), body: t('Your progress will be saved to your account.') })
      onDone()
    } catch (err) { setError((err as Error).message) } finally { setBusy(false) }
  }

  return <form className="acct-form" onSubmit={submit}>
        <b>{mode === 'signup' ? t('Make an account') : t('Sign in')}</b>
        <label>{t('Username')}<input value={username} onChange={e => setUsername(e.target.value)} autoComplete="username" autoCapitalize="none" spellCheck={false} maxLength={21} placeholder="e.g. amina_99" required /></label>
        <label>{t('Your name')}<input value={name} onChange={e => setName(e.target.value)} autoComplete="name" maxLength={60} required /></label>
        <p className="small muted">{mode === 'signup'
          ? t('There is no password: your username and name are how you sign in, so write them down. Anyone who knows both can open your progress.')
          : t('Type the same name you used when you made the account (capitals do not matter).')}</p>
        {error && <p className="small acct-error" role="alert">{error}</p>}
        <div className="acct-actions">
          <button type="button" className="btn plain" onClick={() => { setError(''); onCancel() }}>{cancelLabel ?? t('Cancel')}</button>
          <button className="btn primary" disabled={busy}>{busy ? t('Please wait…') : mode === 'signup' ? t('Make account') : t('Sign in')}</button>
        </div>
        <button type="button" className="btn plain small-btn" onClick={() => { setMode(mode === 'signup' ? 'signin' : 'signup'); setError('') }}>
          {mode === 'signup' ? t('I have an account: sign in') : t('New here? Make an account')}</button>
      </form>
}
