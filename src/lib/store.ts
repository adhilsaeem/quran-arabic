// Persists the game state on this device. Every write goes through commit(), which also tells the account
// sync (src/lib/sync.ts) that there is something to save; progress fetched from the account comes in through applyRemote().
import { useSyncExternalStore } from 'react'
import { fresh, migrate, type State } from './game'
import { t } from './i18n'

const KEY = 'quran-arabic-state-v2', OLD_KEY = 'quran-arabic-progress-v1'

function read(): State {
  try {
    const now = localStorage.getItem(KEY)
    if (now) return migrate(JSON.parse(now))
    const old = localStorage.getItem(OLD_KEY)
    if (old) return migrate(JSON.parse(old))
  } catch { /* storage blocked or corrupt */ }
  return fresh()
}

let state = read()
const subs = new Set<() => void>()
let onChange: (() => void) | null = null
/** Called after every local change (not for applyRemote); the account sync listens here. */
export const setOnChange = (f: (() => void) | null) => { onChange = f }

function save(next: State) {
  state = next
  try { localStorage.setItem(KEY, JSON.stringify(state)) } catch { /* ignore */ }
  subs.forEach(f => f())
}
export function commit(mutate: (s: State) => void) {
  const next = structuredClone(state)
  mutate(next)
  save(next)
  onChange?.()
}
/** Replaces progress with the account's copy; not a local change, so it is not sent back. */
export const applyRemote = (next: State) => save(migrate(next))
/** Like commit, but returns what the mutator returns. */
export function commitWith<T>(mutate: (s: State) => T): T {
  let out!: T
  commit(s => { out = mutate(s) })
  return out
}
export const getState = () => state
export const useStore = () => useSyncExternalStore(f => (subs.add(f), () => subs.delete(f)), () => state)

// cross-tab: another tab saved progress
if (typeof window !== 'undefined') addEventListener('storage', e => { if (e.key === KEY) { state = read(); subs.forEach(f => f()) } })

export function exportState() {
  const blob = new Blob([JSON.stringify(state, null, 1)], { type: 'application/json' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = `quran-arabic-progress-${new Date().toISOString().slice(0, 10)}.json`
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}
export async function importState(file: File) {
  const data = JSON.parse(await file.text())
  if (data?.v !== 2 || typeof data.xp !== 'number') throw new Error(t('This is not a Saʿy progress file.'))
  commit(s => Object.assign(s, migrate(data)))
}
export const resetState = () => commit(s => Object.assign(s, fresh()))
