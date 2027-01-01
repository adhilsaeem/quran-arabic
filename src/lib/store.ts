// Persists the game state on this device. Every write goes through commit(): that is the one place
// to hook cloud sync into later (send the new state, or a diff, after saving locally).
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

export function commit(mutate: (s: State) => void) {
  const next = structuredClone(state)
  mutate(next)
  state = next
  try { localStorage.setItem(KEY, JSON.stringify(state)) } catch { /* ignore */ }
  subs.forEach(f => f())
}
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
