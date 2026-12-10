import { createRoot } from 'react-dom/client'
import { HashRouter } from 'react-router-dom'
import App from './App'
import { toast } from './components/game/Toast'
import './index.css'

createRoot(document.getElementById('root')!).render(<HashRouter><App /></HashRouter>)

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  addEventListener('load', () => {
    const hadController = !!navigator.serviceWorker.controller
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {})
    // a new version took over: offer a reload (not on first install)
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (hadController) toast({ icon: 'sparkle', title: 'A new version is ready', action: { label: 'Reload', run: () => location.reload() } }, 0)
    })
  })
}
