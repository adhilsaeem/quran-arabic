export interface Word {
  id: number; lemma: string; root: string | null; pos: string; sub: string; form: string; tr: string; en: string; freq: number; ex: string[]; img: string | null; hasAudio?: boolean; au?: string
  /** grammar steps a word needs first, when it is never recited in its basic form (ٱلنَّاس needs "the" and plurals) */
  need?: string[]
  /** for a form (ids from 200001): the word it is a form of, and the grammar it shows */
  of?: number; cats?: string[]
  /** a feminine describing word paired with its masculine word (مُؤْمِنَة → مُؤْمِن); it is taught as a form of that word */
  femOf?: number
}
/** Another form of a word (public/data/forms.json, built by scripts/build-forms.mjs): أَيَّام "days" of يَوْم "day". */
export interface Form { id: number; of: number; form: string; tr: string; en: string; cats: string[]; n: number; au: string; ex: string[] }
/** form ids start here (Quran words < 100000, dua study words 100001…) */
export const FORM_ID = 200000
export interface Root { root: string; freq: number; words: number[] }
export interface Lesson { id: string; kind: 'lesson' | 'checkpoint' | 'letters' | 'dua' | 'grammar' | 'forms'; title: string; words: number[]; review: number[]; items?: string[]; /** grammar step: the category it teaches */ g?: string }
export interface Unit { id: number; title: string; lessons: Lesson[] }
/** [uthmani text, word id (-1 if unknown), English, transliteration] */
export type VerseWord = [string, number, string, string?]
export interface Verse { n: number; w: VerseWord[]; t: string }

const cache: Record<string, Promise<unknown>> = {}
const load = <T,>(p: string) => (cache[p] ??= fetch(import.meta.env.BASE_URL + 'data/' + p).then(r => {
  if (!r.ok) throw new Error(`${p}: ${r.status}`)
  return r.json()
}).catch(e => { delete cache[p]; throw e })) as Promise<T>

// ---- prayers, dhikr and duas (public/data/duas.json, built by scripts/build-duas.mjs)
export interface DuaWord { id: number; form: string; tr: string; en: string; au?: string; wid?: number }
export interface DuaLine { w: number[]; en: string; ref?: string; verse?: string; count?: number; note?: string }
export interface Dua { id: string; cat: string; title: string; when: string; ask?: string; src?: string; count?: number; lines: DuaLine[] }
export interface DuaData { cats: { id: string; icon: string; title: string }[]; duas: Dua[]; words: DuaWord[]; units: Unit[] }

export const loadAll = () => Promise.all([load<Word[]>('words.json'), load<Root[]>('roots.json'), load<Unit[]>('curriculum.json'), load<DuaData>('duas.json'), load<Form[]>('forms.json')])
export const loadChapter = (c: number) => load<Verse[]>(`verses/${c}.json`)
export async function loadVerse(ref: string) {
  const [c, a] = ref.split(':').map(Number)
  return (await loadChapter(c)).find(v => v.n === a) ?? null
}

export const POS_LABEL: Record<string, string> = { N: 'noun', V: 'verb', P: 'particle', PN: 'name' }
export const posLabel = (w: Word) => POS_LABEL[w.pos] ?? w.pos
export const clean = (s: string) => s.replace(/[()]/g, '').replace(/\s+/g, ' ').trim()

/** A tidy English meaning: drops bracketed helper words ("(the) Lord" → "Lord") and sentence capitals ("Verily" → "verily"). */
export function gloss(w: Pick<Word, 'en' | 'pos'>) {
  let s = w.en.replace(/\([^)]*\)/g, '').replace(/\s+/g, ' ').trim()
  if (!s) s = clean(w.en)
  return w.pos === 'PN' || /^(Allah|Lord|I)\b/.test(s) ? s : s.charAt(0).toLowerCase() + s.slice(1)
}
/** Transliteration as shown: the corpus drops the a- of al- ("l-laha"), put it back. */
export const translit = (w: Pick<Word, 'tr'>) => w.tr.replace(/^l-/, 'al-')

/** Arabic without vowel marks, with alef variants folded, for search and comparison. */
export const bare = (s: string) => s.normalize('NFD').replace(/[ً-ٰٟۖ-ۭـ]/g, '').replace(/[آأإٱ]/g, 'ا').replace(/ى/g, 'ي')
/** Latin without diacritics or punctuation, for lenient typed answers. */
export const latin = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[ʿʾ'’`‘\-\s]/g, '')

/** Whether a verse token [text, word id] is this word in this very form (a form matches its own spelling; a base word its base spelling). */
export const isToken = (w: Word, tok: VerseWord) => w.of ? tok[1] === w.of && bare(tok[0]) === bare(w.form) : tok[1] === w.id
/** …or any form of it, for highlighting */
export const ofWord = (w: Word, tok: VerseWord) => tok[1] === (w.of ?? w.id)

export const totalFreq = (words: Word[]) => words.reduce((s, w) => s + w.freq, 0)
