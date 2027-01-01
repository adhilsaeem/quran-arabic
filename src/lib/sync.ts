// Account sign-in (a unique username + the person's name, no password) and saving progress to the sync Worker
// (sync/), so it follows the person to another device. Progress still lives in this browser first (store.ts);
// while signed in, each change is sent a few seconds later, and the account's copy is fetched when the app opens
// or comes back to the front. When two devices saved in between, the copies are merged (merge.ts).
import { useSyncExternalStore } from 'react'
import { migrate, type State } from './game'
import { t } from './i18n'
import { isEmpty, mergeStates } from './merge'
import { applyRemote, getState, setOnChange } from './store'

export const SYNC_URL = (import.meta.env.VITE_SYNC_URL ?? 'https://quran-arabic-sync.quran-arabic-reports.workers.dev').replace(/\/$/, '')
const KEY = 'quran-arabic-account'
const DELAY = 3000

export interface Account { username: string; name: string; token: string; rev: number; dirty: boolean; saved: number }
export type SyncStatus = 'idle' | 'saving' | 'saved' | 'offline' | 'error'

let account: Account | null = (() => { try { return JSON.parse(localStorage.getItem(KEY) || 'null') } catch { return null } })()
let status: SyncStatus = 'idle'
let view: { account: Account | null; status: SyncStatus } = { account, status }
const subs = new Set<() => void>()
const emit = () => { view = { account, status }; subs.forEach(f => f()) }
const save = () => { try { account ? localStorage.setItem(KEY, JSON.stringify(account)) : localStorage.removeItem(KEY) } catch { /* ignore */ } }
const set = (a: Account | null, s: SyncStatus = status) => { account = a; status = s; save(); emit() }

export const useAccount = () => useSyncExternalStore(f => (subs.add(f), () => subs.delete(f)), () => view)
export const getAccount = () => account

/** What goes to the account: everything except this device's reminder times (they belong to its push subscription). */
export function forCloud(s: State) {
  const { reminders: _r, ...settings } = s.settings
  return { ...s, settings }
}
/** The account's copy, with this device's reminders kept. */
function fromCloud(raw: unknown, here: State): State {
  const s = migrate(raw)
  s.settings.reminders = here.settings.reminders
  return s
}

export class SyncError extends Error {
  code: string
  constructor(code: string, msg: string) { super(msg); this.code = code }
}

async function api(path: string, init: { method?: string; body?: unknown; token?: string } = {}) {
  let res: Response
  try {
    res = await fetch(SYNC_URL + path, {
      method: init.method ?? (init.body ? 'POST' : 'GET'),
      headers: { 'content-type': 'application/json', ...(init.token ? { authorization: `Bearer ${init.token}` } : {}) },
      body: init.body ? JSON.stringify(init.body) : undefined,
    })
  } catch { throw new SyncError('offline', t('No connection. Try again when you are online.')) }
  const body = await res.json().catch(() => ({})) as Record<string, any>
  return { status: res.status, body }
}

function fail(status: number, body: Record<string, any>): never {
  const e = body.error as string | undefined
  if (status === 409 && e === 'taken') throw new SyncError('taken', t('That username is taken. Pick another, or sign in if it is yours.'))
  if (status === 401) throw new SyncError('nomatch', t('That username and name do not match an account.'))
  if (status === 429) throw new SyncError('slow', t('Too many tries. Wait a while and try again.'))
  if (e === 'username') throw new SyncError('username', t('Usernames are 3–20 letters, digits, _ or . (no spaces).'))
  if (e === 'name') throw new SyncError('name', t('Type your name (up to 60 characters).'))
  throw new SyncError('error', t('Something went wrong. Try again later.'))
}

// ---- saving

let timer: ReturnType<typeof setTimeout> | undefined
let busy = false, again = false, changes = 0

function signedOut() {
  set(null, 'idle')
}

/** Sends this device's progress when it has changed since the last save. */
export async function push(): Promise<void> {
  clearTimeout(timer)
  if (!account?.dirty) return
  if (busy) { again = true; return }
  busy = true; again = false
  const seen = changes
  set(account, 'saving')
  try {
    const a = account
    const { status: code, body } = await api('/progress', { method: 'PUT', token: a.token, body: { state: forCloud(getState()), rev: a.rev } })
    if (account !== a) return // signed out meanwhile
    if (code === 200) set({ ...a, rev: body.rev, dirty: changes !== seen, saved: body.updated }, 'saved')
    else if (code === 409) {
      // another device saved first: join both and send the result
      if (body.state) applyRemote(mergeStates(getState(), fromCloud(body.state, getState())))
      set({ ...a, rev: body.rev }, 'saving'); again = true
    } else if (code === 401) signedOut()
    else set(a, 'error')
  } catch { set(account, 'offline') } finally {
    busy = false
    if (again && account?.dirty) void push()
  }
}

/** Fetches the account's copy; takes it when it is newer (joining it with unsent changes here). */
export async function pull(): Promise<void> {
  const a = account
  if (!a || busy) return
  try {
    const { status: code, body } = await api('/progress', { token: a.token })
    if (account !== a) return
    if (code === 401) return signedOut()
    if (code !== 200) return
    if (body.rev > a.rev && body.state) {
      const there = fromCloud(body.state, getState())
      if (a.dirty) { applyRemote(mergeStates(getState(), there)); set({ ...a, rev: body.rev }); void push() }
      else { applyRemote(there); set({ ...a, rev: body.rev, saved: body.updated }, 'saved') }
    } else if (a.dirty) void push()
    else if (status === 'offline') set(a, 'saved')
  } catch { set(account, 'offline') }
}

setOnChange(() => {
  changes++
  if (!account) return
  if (!account.dirty) set({ ...account, dirty: true })
  clearTimeout(timer)
  timer = setTimeout(() => void push(), DELAY)
})

if (typeof window !== 'undefined') {
  addEventListener('online', () => void pull())
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') void pull(); else void push() })
  addEventListener('pagehide', () => void push())
  // another tab signed in or out
  addEventListener('storage', e => { if (e.key === KEY) { try { account = JSON.parse(e.newValue || 'null') } catch { account = null } emit() } })
  setTimeout(() => void pull(), 1500)
}

// ---- signing in and out

export async function register(username: string, name: string) {
  const { status: code, body } = await api('/register', { body: { username, name } })
  if (code !== 200) fail(code, body)
  set({ username: body.username, name: body.name, token: body.token, rev: body.rev ?? 0, dirty: true, saved: 0 }, 'saving')
  await push()
}

/** Signs in; when both this device and the account have progress, `ask` decides whether to join them
 *  (true) or use only the account's (false). */
export async function login(username: string, name: string, ask: (xp: number, cloudXp: number) => boolean) {
  const { status: code, body } = await api('/login', { body: { username, name } })
  if (code !== 200) fail(code, body)
  const a: Account = { username: body.username, name: body.name, token: body.token, rev: body.rev, dirty: false, saved: body.updated ?? 0 }
  const here = getState()
  if (!body.state) { set({ ...a, dirty: true }, 'saving'); return push() }
  const there = fromCloud(body.state, here)
  if (isEmpty(here) || !ask(here.xp, there.xp)) { applyRemote(there); set(a, 'saved') }
  else { applyRemote(mergeStates(here, there)); set({ ...a, dirty: true }, 'saving'); await push() }
}

/** Signs this device out; its progress stays here. */
export async function logout() {
  const a = account
  if (!a) return
  await push().catch(() => {})
  set(null, 'idle')
  await api('/logout', { method: 'POST', token: a.token }).catch(() => {})
}

/** Deletes the account and its saved progress (this device keeps its own copy). */
export async function deleteAccount() {
  const a = account
  if (!a) return
  const { status: code, body } = await api('/account', { method: 'DELETE', token: a.token })
  if (code !== 200 && code !== 401) fail(code, body)
  set(null, 'idle')
}
