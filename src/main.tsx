import './index.css'
import { takeCarried } from './lib/carry'

// progress forwarded from the old address is saved before the app (and its store) loads
takeCarried().catch(() => false).then(async carried => {
  const [{ createRoot }, { HashRouter }, { default: App }, { toast }, { t }] = await Promise.all([
    import('react-dom/client'), import('react-router-dom'), import('./App'), import('./components/game/Toast'), import('./lib/i18n'), import('./lib/sync')])
  createRoot(document.getElementById('root')!).render(<HashRouter><App /></HashRouter>)
  if (carried) setTimeout(() => toast({ icon: 'check', title: t('Your progress came along'), body: t('Saʿy has a new address: saay-app.github.io') }, 6000), 1500)

  if ('serviceWorker' in navigator && import.meta.env.PROD) {
    const hadController = !!navigator.serviceWorker.controller
    const reg = () => navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {})
    if (document.readyState === 'complete') reg(); else addEventListener('load', reg)
    // a new version took over: offer a reload (not on first install)
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (hadController) toast({ icon: 'sparkle', title: 'A new version is ready', action: { label: 'Reload', run: () => location.reload() } }, 0)
    })
    // a tapped reminder while the app is open: go to its page (e.g. #/play, #/adhkar/morning)
    navigator.serviceWorker.addEventListener('message', e => {
      const m = e.data as { type?: string; url?: string } | null
      if (m?.type === 'open' && m.url) { const h = new URL(m.url).hash; if (h) location.hash = h }
    })
  }
})
