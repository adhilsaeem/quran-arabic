import { useSyncExternalStore } from 'react'

export interface Progress { lessons: Record<string, number>; cards: Record<number, { box: number; due: number }> }
const KEY = 'quran-arabic-progress-v1'
const DAY = 864e5
// Leitner boxes: days until next review
const INTERVALS = [0, 1, 2, 4, 8, 16]
let state: Progress = (() => { try { const p = JSON.parse(localStorage.getItem(KEY) ?? ''); if (p?.lessons && p?.cards) return p } catch { /* no storage */ } return { lessons: {}, cards: {} } })()
const subs = new Set<() => void>()
const emit = () => { try { localStorage.setItem(KEY, JSON.stringify(state)) } catch { /* ignore */ } state = { ...state }; subs.forEach(f => f()) }

export const useProgress = () => useSyncExternalStore(f => (subs.add(f), () => subs.delete(f)), () => state)

export function completeLesson(id: string, score: number) {
  state.lessons[id] = Math.max(state.lessons[id] ?? 0, score)
  emit()
}
export function grade(wordId: number, correct: boolean) {
  const c = state.cards[wordId] ?? { box: 0, due: 0 }
  c.box = correct ? Math.min(c.box + 1, INTERVALS.length - 1) : 0
  c.due = Date.now() + INTERVALS[c.box] * DAY
  state.cards[wordId] = c
  emit()
}
export const dueWords = (p: Progress) => Object.entries(p.cards).filter(([, c]) => c.due <= Date.now()).map(([id]) => +id)
