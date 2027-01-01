// "Add to Home Screen": the steps for this browser (or its one-tap Install), as a sheet; a one-time offer on Home
// and a row in Profile open it. The phone's own menu labels (Add to Home Screen, Add, Install app) stay as the phone shows them.
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { installAsked, installWay, isMobile, promptInstall, setInstallAsked, useInstall } from '../lib/install'
import { useStore } from '../lib/store'
import { useAccount } from '../lib/sync'
import { shouldOfferAccount } from './AccountSettings'
import { toast } from './game/Toast'
import { Icon } from './Icon'
import { t } from '../lib/i18n'

function Steps() {
  const way = installWay(useInstall().canPrompt)
  if (way === 'prompt') return <p className="muted">{t('Tap Install below. Saʿy gets its own icon and opens like an app.')}</p>
  const steps = way === 'ios'
    ? [<>{t('Tap the Share button')} <span className="ig-key" aria-hidden><Icon name="share" /></span> {t('(at the bottom in Safari, or at the top on iPad).')}</>,
       <>{t('Scroll down and tap')} <b>Add to Home Screen</b>.</>,
       <>{t('Tap')} <b>Add</b>. {t('Then open Saʿy from its icon.')}</>]
    : way === 'android'
    ? [<>{t('Open the browser menu')} <span className="ig-key" aria-hidden>⋮</span> {t('(top right).')}</>,
       <>{t('Tap')} <b>Add to Home screen</b> {t('or')} <b>Install app</b>.</>,
       <>{t('Confirm. Then open Saʿy from its icon.')}</>]
    : [<>{t('In Chrome or Edge, click the install icon at the right end of the address bar, or open the browser menu and choose Install.')}</>,
       <>{t('On an iPhone or Android phone, open this site in the browser and follow the steps there.')}</>]
  return <ol className="ig-steps">{steps.map((s, i) => <li key={i}>{s}</li>)}</ol>
}

/** The guide as a bottom sheet. */
export function InstallSheet({ onClose }: { onClose: () => void }) {
  const { canPrompt, installed } = useInstall()
  useEffect(() => { if (installed) onClose() }, [installed, onClose])
  return createPortal(
    <div className="sheet-back" onClick={onClose}>
      <div className="sheet install-sheet" role="dialog" aria-modal="true" aria-labelledby="ig-title" onClick={e => e.stopPropagation()}>
        <span className="acct-offer-icon" aria-hidden><Icon name="download" /></span>
        <h2 id="ig-title">{t('Add Saʿy to your Home Screen')}</h2>
        <p className="muted">{t('It opens full screen like an app, works offline, and on iPhone it is needed for reminders.')}</p>
        <Steps />
        {canPrompt && <button className="btn primary wide" onClick={async () => {
          if (await promptInstall()) toast({ icon: 'check', title: t('Saʿy is on your Home Screen') })
          onClose()
        }}>{t('Install')}</button>}
        <button className={'btn wide' + (canPrompt ? ' plain' : ' primary')} onClick={onClose}>{canPrompt ? t('Not now') : t('Got it')}</button>
      </div>
    </div>,
    document.body,
  )
}

/** One-time offer on Home: phones only, not installed yet, after the first finished set, never together with the account offer. */
export function InstallOffer() {
  const s = useStore()
  const { account } = useAccount()
  const { installed } = useInstall()
  const [ready, setReady] = useState(false), [closed, setClosed] = useState(false)
  useEffect(() => { const id = setTimeout(() => setReady(true), 1500); return () => clearTimeout(id) }, [])
  if (!ready || closed || installed || !isMobile() || installAsked() || !s.onboarded || s.stats.sessions < 1 || shouldOfferAccount(s, !!account)) return null
  return <InstallSheet onClose={() => { setInstallAsked(); setClosed(true) }} />
}

/** Profile row, shown until the app is on the Home Screen. */
export function InstallRow({ sq }: { sq: React.ReactNode }) {
  const { installed } = useInstall()
  const [open, setOpen] = useState(false)
  if (installed) return null
  return <>
    <button className="g-row" onClick={() => setOpen(true)}>{sq}<span className="g-label">{t('Add to Home Screen')}<span className="small muted block">{t('Opens like an app and works offline')}</span></span><Icon name="chev" className="chev" /></button>
    {open && <InstallSheet onClose={() => setOpen(false)} />}
  </>
}
