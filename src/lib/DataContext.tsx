import { createContext, useContext } from 'react'
import type { Lesson, Root, Unit, Word } from './data'
import { LETTERS_UNIT } from './letters'
import { coverage, type State } from './game'

export interface Data {
  words: Word[]
  byId: Map<number, Word>
  roots: Root[]
  rootOf: Map<string, Root>
  /** vocabulary units from curriculum.json */
  units: Unit[]
  /** every lesson in path order: letters first, then vocabulary */
  lessons: Lesson[]
  lessonById: Map<string, { lesson: Lesson; unit: Unit; index: number }>
  /** stable distractor pool: the most frequent words */
  pool: Word[]
  total: number
  cov: (s: State) => number
}

export function buildData(words: Word[], roots: Root[], units: Unit[]): Data {
  const byId = new Map(words.map(w => [w.id, w]))
  const total = words.reduce((s, w) => s + w.freq, 0)
  const lessonById = new Map<string, { lesson: Lesson; unit: Unit; index: number }>()
  const lessons: Lesson[] = []
  for (const u of [LETTERS_UNIT, ...units]) for (const l of u.lessons) { lessonById.set(l.id, { lesson: l, unit: u, index: lessons.length }); lessons.push(l) }
  return {
    words, byId, roots, rootOf: new Map(roots.map(r => [r.root, r])), units, lessons, lessonById,
    pool: words.slice(0, 1500), total,
    cov: s => coverage(s, id => byId.get(id)?.freq ?? 0, total),
  }
}

export const DataCtx = createContext<Data>(null!)
export const useData = () => useContext(DataCtx)

/** A lesson is open when it is the first of its track or the one before it is passed. Letters and vocabulary are separate tracks. */
export function isUnlocked(d: Data, s: State, id: string) {
  const e = d.lessonById.get(id); if (!e) return false
  const prev = d.lessons[e.index - 1]
  if (!prev || (prev.kind === 'letters') !== (e.lesson.kind === 'letters')) return true
  return (s.lessons[prev.id]?.crowns ?? 0) > 0
}
/** The next lesson to do on a track: the first open one without a crown. */
export function nextLesson(d: Data, s: State, letters = false) {
  return d.lessons.find(l => (l.kind === 'letters') === letters && !(s.lessons[l.id]?.crowns) && isUnlocked(d, s, l.id))
}
