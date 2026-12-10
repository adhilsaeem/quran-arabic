import { createContext, useContext } from 'react'
import { registerClips } from './audio'
import type { Dua, DuaData, Lesson, Root, Unit, Word } from './data'
import { LETTERS_UNIT } from './letters'
import { coverage, type State } from './game'

export type Track = 'letters' | 'dua' | 'quran'
export const trackOf = (l: Pick<Lesson, 'kind'>): Track => l.kind === 'letters' ? 'letters' : l.kind === 'dua' ? 'dua' : 'quran'

export interface Data {
  /** Quran words (words.json) */
  words: Word[]
  /** Quran words and dua study words by id */
  byId: Map<number, Word>
  roots: Root[]
  rootOf: Map<string, Root>
  /** Quran vocabulary units from curriculum.json */
  units: Unit[]
  /** prayer & dhikr units */
  duaUnits: Unit[]
  duas: Dua[]
  duaById: Map<string, Dua>
  cats: DuaData['cats']
  /** dua study words, as distractors for each other */
  duaPool: Word[]
  /** dua study word -> the Quran word it is (learning one counts for both) */
  linkOf: Map<number, number>
  /** every lesson in path order: letters, prayer & dhikr, Quran */
  lessons: Lesson[]
  lessonById: Map<string, { lesson: Lesson; unit: Unit; index: number }>
  /** stable distractor pool: the most frequent Quran words */
  pool: Word[]
  total: number
  cov: (s: State) => number
}

export function buildData(words: Word[], roots: Root[], units: Unit[], dd: DuaData): Data {
  const byId = new Map(words.map(w => [w.id, w]))
  const duaPool: Word[] = dd.words.map(w => ({ id: w.id, lemma: '', root: null, pos: 'D', sub: '', form: w.form, tr: w.tr, en: w.en, freq: 0, ex: [], img: null, hasAudio: !!w.au, au: w.au }))
  for (const w of duaPool) byId.set(w.id, w)
  registerClips([...words.filter(w => w.hasAudio && w.au).map(w => [w.id, w.au!] as [number, string]), ...dd.words.filter(w => w.au).map(w => [w.id, w.au!] as [number, string])])
  const total = words.reduce((s, w) => s + w.freq, 0)
  const lessonById = new Map<string, { lesson: Lesson; unit: Unit; index: number }>()
  const lessons: Lesson[] = []
  for (const u of [LETTERS_UNIT, ...dd.units, ...units]) for (const l of u.lessons) { lessonById.set(l.id, { lesson: l, unit: u, index: lessons.length }); lessons.push(l) }
  return {
    words, byId, roots, rootOf: new Map(roots.map(r => [r.root, r])), units,
    duaUnits: dd.units, duas: dd.duas, duaById: new Map(dd.duas.map(d => [d.id, d])), cats: dd.cats, duaPool,
    linkOf: new Map(dd.words.filter(w => w.wid).map(w => [w.id, w.wid!])),
    lessons, lessonById, pool: words.slice(0, 1500), total,
    cov: s => coverage(s, id => byId.get(id)?.freq ?? 0, total),
  }
}

export const DataCtx = createContext<Data>(null!)
export const useData = () => useContext(DataCtx)

/** A lesson is open when it is the first of its track or the one before it is passed. Each track unlocks on its own. */
export function isUnlocked(d: Data, s: State, id: string) {
  const e = d.lessonById.get(id); if (!e) return false
  const prev = d.lessons[e.index - 1]
  if (!prev || trackOf(prev) !== trackOf(e.lesson)) return true
  return (s.lessons[prev.id]?.crowns ?? 0) > 0
}
/** The next lesson to do on a track: the first open one without a crown. */
export function nextLesson(d: Data, s: State, track: Track) {
  return d.lessons.find(l => trackOf(l) === track && !(s.lessons[l.id]?.crowns) && isUnlocked(d, s, l.id))
}
