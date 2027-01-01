// Adding the app to the Home Screen: whether it is already there, which way this browser does it, and the
// browser's own install prompt where there is one (Chrome and Edge on Android and desktop).
import { useSyncExternalStore } from 'react'

export type InstallWay = 'prompt' | 'ios' | 'android' | 'desktop'

type BIPEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }> }
let deferred: BIPEvent | null = null
let installed = false
const subs = new Set<() => void>()
const emit = () => subs.forEach(f => f())

export const isStandalone = () => typeof window !== 'undefined' &&
  (matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true)
export const isIOS = (ua = navigator.userAgent, platform = navigator.platform, touch = navigator.maxTouchPoints) =>
  /iP(hone|ad|od)/.test(ua) || (platform === 'MacIntel' && touch > 1)
export const isMobile = (ua = navigator.userAgent) => isIOS(ua) || /Android|Mobi/i.test(ua)

/** How this browser adds the app: its own prompt, the iPhone Share menu, the Android browser menu, or the desktop address bar. */
export function installWay(hasPrompt = !!deferred, ua = navigator.userAgent, platform = navigator.platform, touch = navigator.maxTouchPoints): InstallWay {
  if (hasPrompt) return 'prompt'
  if (isIOS(ua, platform, touch)) return 'ios'
  if (/Android/i.test(ua)) return 'android'
  return 'desktop'
}

/** Shows the browser's install prompt; true when the person installed. */
export async function promptInstall(): Promise<boolean> {
  const e = deferred
  if (!e) return false
  deferred = null; emit()
  await e.prompt()
  const { outcome } = await e.userChoice
  return outcome === 'accepted'
}

if (typeof window !== 'undefined') {
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferred = e as BIPEvent; emit() })
  addEventListener('appinstalled', () => { installed = true; deferred = null; emit() })
}

let snap = { canPrompt: false, installed: false }
/** Live: whether the browser's prompt is ready and whether the app was just installed. */
export const useInstall = () => useSyncExternalStore(f => (subs.add(f), () => subs.delete(f)), () => {
  const canPrompt = !!deferred, inst = installed || isStandalone()
  if (snap.canPrompt !== canPrompt || snap.installed !== inst) snap = { canPrompt, installed: inst }
  return snap
})

// the one-time offer on Home is per device (installing is about this phone), so it is not part of synced progress
const ASKED = 'quran-arabic-install-asked'
export const installAsked = () => { try { return localStorage.getItem(ASKED) === '1' } catch { return true } }
export const setInstallAsked = () => { try { localStorage.setItem(ASKED, '1') } catch { /* ignore */ } }
