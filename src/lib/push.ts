// Push reminders: subscribe this device with the reminders Worker (push/) and keep its times in sync.
import { dayKey, type Reminders } from './game'
import { commit, getState } from './store'
import { t } from './i18n'

const URL_ = import.meta.env.VITE_PUSH_URL?.replace(/\/$/, '')
const KEY = import.meta.env.VITE_PUSH_PUBLIC_KEY

export type PushStatus =
  | 'ok' // can subscribe
  | 'unconfigured' // the site was built without a reminders server
  | 'unsupported' // browser has no push
  | 'install' // iPhone/iPad: push only works once added to the Home Screen
  | 'denied' // the user blocked notifications

const isIOS = () => /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
const standalone = () => matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true

export function pushStatus(): PushStatus {
  if (!URL_ || !KEY) return 'unconfigured'
  if (isIOS() && !standalone()) return 'install'
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) return 'unsupported'
  if (Notification.permission === 'denied') return 'denied'
  return 'ok'
}

const b64 = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (s.length % 4)) % 4)), c => c.charCodeAt(0))
const tz = () => Intl.DateTimeFormat().resolvedOptions().timeZone

async function post(path: string, body: unknown) {
  const res = await fetch(URL_ + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
  if (!res.ok) throw new Error(t('Reminder server: {status}', { status: res.status }))
  return res.json()
}

async function subscription(create: boolean) {
  const reg = await navigator.serviceWorker.ready
  const old = await reg.pushManager.getSubscription()
  if (old || !create) return old
  return reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(KEY!) })
}

const prefs = (r: Reminders) => ({ practice: r.practice, morning: r.morning, evening: r.evening })

/** Call from a tap: asks permission, subscribes and saves the times. Returns the resulting status. */
export async function enableReminders(r: Reminders): Promise<PushStatus> {
  const st = pushStatus()
  if (st !== 'ok') return st
  if ((await Notification.requestPermission()) !== 'granted') return Notification.permission === 'denied' ? 'denied' : 'unsupported'
  const sub = await subscription(true)
  await post('/subscribe', { subscription: sub!.toJSON(), tz: tz(), prefs: prefs(r) })
  commit(s => { s.settings.reminders = { ...r, on: true, asked: true } })
  reportGoalMet()
  return 'ok'
}

/** Saves new times (only when reminders are on). */
export async function updateReminders(r: Reminders) {
  commit(s => { s.settings.reminders = r })
  if (!r.on || pushStatus() !== 'ok') return
  const sub = await subscription(false)
  if (sub) await post('/subscribe', { subscription: sub.toJSON(), tz: tz(), prefs: prefs(r) })
}

export async function disableReminders() {
  commit(s => { s.settings.reminders.on = false })
  if (!URL_ || !('serviceWorker' in navigator)) return
  const sub = await subscription(false)
  if (!sub) return
  await post('/unsubscribe', { endpoint: sub.endpoint }).catch(() => {})
  await sub.unsubscribe().catch(() => {})
}

export async function sendTest() {
  const sub = await subscription(false)
  if (!sub) throw new Error(t('Not subscribed on this device'))
  await post('/test', { endpoint: sub.endpoint })
}

/** Tells the server today's goal is met, so today's practice reminder is skipped. Once per day; never throws. */
export async function reportGoalMet() {
  const s = getState(), day = dayKey(Date.now())
  const r = s.settings.reminders
  if (!r.on || r.goalSent === day || (s.days[day] ?? 0) < s.goal || pushStatus() !== 'ok') return
  try {
    const sub = await subscription(false)
    if (!sub) return
    await post('/done', { endpoint: sub.endpoint, day })
    commit(x => { x.settings.reminders.goalSent = day })
  } catch { /* offline: the reminder may still come, which is harmless */ }
}
