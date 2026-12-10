import { createContext, useContext } from 'react'
import { registerClips } from './audio'
import type { Dua, DuaData, Lesson, Root, Unit, Word } from './data'
import { LETTERS_UNIT } from './letters'
import { coverage, type State } from './game'

/** The letters course is optional and unlocks on its own; everything else is one course. */
export type Track = 'letters' | 'course'
export const trackOf = (l: Pick<Lesson, 'kind'>): Track => l.kind === 'letters' ? 'letters' : 'course'

export interface Data {
  /** Quran words (words.json) */
  words: Word[]
  /** Quran words and dua study words by id */
  byId: Map<number, Word>
  roots: Root[]
  rootOf: Map<string, Root>
  /** the course (curriculum.json): Quran words and prayer & dua lessons together */
  units: Unit[]
  duas: Dua[]
  duaById: Map<string, Dua>
  cats: DuaData['cats']
  /** dua study words, as distractors for each other */
  duaPool: Word[]
  /** dua study word -> the Quran word it is (learning one counts for both) */
  linkOf: Map<number, number>
  /** the id progress is kept under: the Quran word for a linked dua word, otherwise the word itself */
  canon: (id: number) => number
  /** every lesson in path order: letters, then the course */
  lessons: Lesson[]
  lessonById: Map<string, { lesson: Lesson; unit: Unit; index: number }>
  /** stable distractor pool: the most frequent Quran words */
  pool: Word[]
  total: number
  cov: (s: State) => number
}

/** Recitation marks that only matter before the next word (small meem of iqlāb/ikhfāʾ): shown as a stray letter on a word on its own. */
const ALONE = /[\u06E2\u06ED]/g

export function buildData(words: Word[], roots: Root[], units: Unit[], dd: DuaData): Data {
  for (const w of words) w.form = w.form.replace(ALONE, '')
  const byId = new Map(words.map(w => [w.id, w]))
  // a dua word shows the picture of the Quran word it is
  const duaPool: Word[] = dd.words.map(w => ({ id: w.id, lemma: '', root: null, pos: 'D', sub: '', form: w.form, tr: w.tr, en: w.en, freq: 0, ex: [], img: (w.wid && byId.get(w.wid)?.img) || null, hasAudio: !!w.au, au: w.au }))
  for (const w of duaPool) byId.set(w.id, w)
  registerClips([...words.filter(w => w.hasAudio && w.au).map(w => [w.id, w.au!] as [number, string]), ...dd.words.filter(w => w.au).map(w => [w.id, w.au!] as [number, string])])
  const total = words.reduce((s, w) => s + w.freq, 0)
  const lessonById = new Map<string, { lesson: Lesson; unit: Unit; index: number }>()
  const lessons: Lesson[] = []
  for (const u of [LETTERS_UNIT, ...units]) for (const l of u.lessons) { lessonById.set(l.id, { lesson: l, unit: u, index: lessons.length }); lessons.push(l) }
  const linkOf = new Map(dd.words.filter(w => w.wid).map(w => [w.id, w.wid!]))
  return {
    words, byId, roots, rootOf: new Map(roots.map(r => [r.root, r])), units,
    duas: dd.duas, duaById: new Map(dd.duas.map(d => [d.id, d])), cats: dd.cats, duaPool,
    linkOf, canon: id => linkOf.get(id) ?? id,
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

/** Lessons that list this dua (for the library's "Learn it" button). */
export const lessonsWithDua = (d: Data, duaId: string) => d.lessons.filter(l => l.items?.some(it => it.split(':')[0] === duaId))

/**
 * Matches progress saved under an older course layout to the current one (runs once, when state.course < 2):
 * - cards of dua words that are Quran words move to the Quran word (one card per word, so it is reviewed once);
 * - a word lesson whose words are all learned already counts as done, and so does a checkpoint after all its lessons.
 */
export function syncCourse(d: Data, s: State) {
  if (s.course >= 2) return false
  for (const [id, c] of Object.entries(s.cards)) {
    const to = d.canon(+id)
    if (to === +id) continue
    const t = s.cards[to]
    if (!t || c.box > t.box) s.cards[to] = c
    delete s.cards[+id]
  }
  const known = (id: number) => (s.cards[d.canon(id)]?.box ?? 0) >= 1
  for (const u of d.units) {
    for (const l of u.lessons) if (l.kind === 'lesson' && !s.lessons[l.id] && l.words.every(known)) s.lessons[l.id] = { crowns: 1, best: 0 }
    const cp = u.lessons.find(l => l.kind === 'checkpoint')
    if (cp && !s.lessons[cp.id] && u.lessons.every(l => l === cp || (s.lessons[l.id]?.crowns ?? 0) > 0)) s.lessons[cp.id] = { crowns: 1, best: 0 }
  }
  s.course = 2
  return true
}
