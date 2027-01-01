import { createContext, useContext } from 'react'
import { registerClips } from './audio'
import type { Dua, DuaData, Form, Lesson, Root, Unit, Word } from './data'
import { LETTERS_UNIT } from './letters'
import { coverage, type State } from './game'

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
  /** dua word -> the Quran word it comes from (another form of it), for the word card only */
  quranOf: Map<number, number>
  /** the id progress is kept under: the Quran word for a linked dua word, otherwise the word itself */
  canon: (id: number) => number
  /** every lesson in path order: letters, then the course */
  lessons: Lesson[]
  lessonById: Map<string, { lesson: Lesson; unit: Unit; index: number }>
  /** stable distractor pool: the most frequent Quran words (basic forms only) */
  pool: Word[]
  /** other forms of each word (أَيَّام of يَوْم), as Words with `of` and `cats`; also in byId */
  formsOf: Map<number, Word[]>
  /** distractors for a word: dua words for dua words, forms showing the same grammar for a form, else the pool */
  poolFor: (w: Word) => Word[]
  total: number
  cov: (s: State) => number
}

/** Recitation marks that only matter before the next word (small meem of iqlāb/ikhfāʾ): shown as a stray letter on a word on its own. */
const ALONE = /[\u06E2\u06ED]/g

export function buildData(words: Word[], roots: Root[], units: Unit[], dd: DuaData, fs: Form[] = []): Data {
  for (const w of words) w.form = w.form.replace(ALONE, '')
  const byId = new Map(words.map(w => [w.id, w]))
  // a dua word shows the picture of the Quran word it is
  const duaPool: Word[] = dd.words.map(w => ({ id: w.id, lemma: '', root: w.root ?? null, pos: 'D', sub: '', form: w.form, tr: w.tr, en: w.en, freq: 0, ex: [], img: (w.wid && byId.get(w.wid)?.img) || null, hasAudio: !!w.au, au: w.au }))
  for (const w of duaPool) byId.set(w.id, w)
  // a form is learned like a word: its own card, clip and verses; the picture and root of its word
  const formsOf = new Map<number, Word[]>(), formPool = new Map<string, Word[]>()
  for (const f of fs) {
    const b = byId.get(f.of)
    if (!b) continue
    const w: Word = { id: f.id, lemma: b.lemma, root: b.root, pos: b.pos, sub: b.sub, form: f.form.replace(ALONE, ''), tr: f.tr, en: f.en, freq: 0, ex: f.ex, img: b.img, hasAudio: !!f.au, au: f.au, of: f.of, cats: f.cats, parts: f.parts, ...(b.own != null ? { own: f.n } : {}) }
    byId.set(w.id, w)
    ;(formsOf.get(f.of) ?? formsOf.set(f.of, []).get(f.of)!).push(w)
    for (const c of f.cats) (formPool.get(c) ?? formPool.set(c, []).get(c)!).push(w)
  }
  const allForms = [...formsOf.values()].flat()
  registerClips([...words.filter(w => w.hasAudio && w.au).map(w => [w.id, w.au!] as [number, string]), ...allForms.filter(w => w.au).map(w => [w.id, w.au!] as [number, string]), ...dd.words.filter(w => w.au).map(w => [w.id, w.au!] as [number, string])])
  const total = words.reduce((s, w) => s + w.freq, 0)
  const lessonById = new Map<string, { lesson: Lesson; unit: Unit; index: number }>()
  const lessons: Lesson[] = []
  for (const u of [LETTERS_UNIT, ...units]) for (const l of u.lessons) { lessonById.set(l.id, { lesson: l, unit: u, index: lessons.length }); lessons.push(l) }
  const linkOf = new Map(dd.words.filter(w => w.wid).map(w => [w.id, w.wid!]))
  return {
    words, byId, roots, rootOf: new Map(roots.map(r => [r.root, r])), units,
    duas: dd.duas, duaById: new Map(dd.duas.map(d => [d.id, d])), cats: dd.cats, duaPool,
    linkOf, quranOf: new Map(dd.words.filter(w => w.q).map(w => [w.id, w.q!])), canon: id => linkOf.get(id) ?? id,
    lessons, lessonById, pool: words.slice(0, 1500), total, formsOf,
    poolFor: w => w.pos === 'D' ? duaPool : w.of ? [...(formPool.get(mainCat(w.cats!)) ?? []), ...allForms].slice(0, 400) : words.slice(0, 1500),
    cov: s => coverage(s, id => byId.get(id)?.freq ?? 0, total),
  }
}

/** the grammar a form is mostly about: its plural or tense rather than an "and" in front */
export const mainCat = (cats: string[]) => cats.find(c => c !== 'def' && c !== 'and' && c !== 'prep') ?? cats.find(c => c !== 'and') ?? cats[0]

export const DataCtx = createContext<Data>(null!)
export const useData = () => useContext(DataCtx)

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
