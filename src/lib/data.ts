// i18n is only used inside functions (posLabel): it imports mlData from here, so nothing of it runs at module init
import { useSyncExternalStore } from 'react'
import { t } from './i18n'

export interface Word {
  id: number; lemma: string; root: string | null; pos: string; sub: string; form: string; tr: string; en: string; freq: number; ex: string[]; img: string | null; hasAudio?: boolean; au?: string
  /** grammar steps a word needs first, when it is never recited in its basic form (ٱلنَّاس needs "the" and plurals) */
  need?: string[]
  /** for a form (ids from 200001): the word it is a form of, and the grammar it shows */
  of?: number; cats?: string[]
  /** times this very word is in the Quran, where its lemma groups separate words (هَٰذَا / ذَٰلِكَ / أُولَٰئِكَ all under ذا;
   *  ٱلَّذِى / ٱلَّذِينَ); `freq` is then the whole group's. Forms carry their own count here too. */
  own?: number
  /** a feminine describing word paired with its masculine word (مُؤْمِنَة → مُؤْمِن); it is taught as a form of that word */
  femOf?: number
  /** a form in pieces: وَ "and" + ٱلْ "the" + يَوْم "day" (see Part) */
  parts?: Part[]
  /** course words written with the same letters (مَا what / مَا not): taught side by side */
  alike?: number[]
  /** a word with clearly different meanings in different verses (ءَايَة a sign / a verse) */
  senses?: Sense[]
  /** short dictionary meanings (Wiktionary, CC BY-SA 4.0, via kaikki.org): the word's wider sense beyond this gloss */
  dict?: string[]
  /** a little word: when it is used, with a short Quran example (إِذَا “when” for the future, إِذْ for the past) */
  note?: string
  /** course words with the same English meaning, taught side by side (إِذَا, إِذْ, لَمَّا “when”) */
  same?: number[]
  /** grammar steps that explain it (iḍāfa, negation, verb pattern) and, for a derived verb, its pattern number (2–10) */
  gram?: string[]; vf?: number
}
/** [arabic, kind, english]; kind: and, the, prep, more (sa-, la-, a-, yā), word, end (attached pronoun), subj (verb ending) */
export type Part = [string, string, string]
/** one meaning of a word, with a verse that has it: `f` is the word as written there */
export interface Sense { en: string; note?: string; ref: string; f: string }
/** Another form of a word (public/data/forms.json, built by scripts/build-forms.mjs): أَيَّام "days" of يَوْم "day". */
export interface Form { id: number; of: number; parts?: Part[]; form: string; tr: string; en: string; cats: string[]; n: number; au: string; ex: string[] }
/** form ids start here (Quran words < 100000, dua study words 100001…) */
export const FORM_ID = 200000
export interface Root { root: string; freq: number; words: number[] }
export interface Lesson { id: string; kind: 'lesson' | 'checkpoint' | 'letters' | 'dua' | 'grammar' | 'forms'; title: string; words: number[]; review: number[]; items?: string[]; /** grammar step: the category it teaches */ g?: string
  /** word lesson: forms taught right after each word (word id → form ids) */
  fam?: Record<string, number[]>
  /** word lesson: the grammar rule (src/lib/grammar.ts id) it introduces, shown right before the first word or form that needs it */
  intro?: string
  /** word lesson: a grammar step that explains one of its words without blocking any (src/lib/grammar.ts id) */
  soft?: string }
export interface Unit { id: number; title: string; lessons: Lesson[] }
/** [uthmani text, word id (-1 if unknown), English, transliteration] */
/** a verse word: [as written, word id, gloss here, transliteration, its pieces when more than one] */
export type VerseWord = [string, number, string, string?, VersePart[]?]
/** [arabic, kind, english]; the app fills in "the" and the word's own gloss */
export type VersePart = [string, string, string?]
/** `ml`: the Malayalam translation (Abdul Hameed & Kunhi Mohammed), added when meanings are in Malayalam */
export interface Verse { n: number; w: VerseWord[]; t: string }

const cache: Record<string, Promise<unknown>> = {}
const load = <T,>(p: string) => (cache[p] ??= fetch(import.meta.env.BASE_URL + 'data/' + p).then(r => {
  if (!r.ok) throw new Error(`${p}: ${r.status}`)
  return r.json()
}).catch(e => { delete cache[p]; throw e })) as Promise<T>

// ---- prayers, dhikr and duas (public/data/duas.json, built by scripts/build-duas.mjs)
export interface DuaWord { id: number; form: string; tr: string; en: string; au?: string; wid?: number
  /** the Quran word it comes from, when this exact form isn't recited (اسْمُكَ → اسْم): for the card only */
  q?: number
  /** root of a word that isn't in the Quran at all */
  root?: string }
export interface DuaLine { w: number[]; en: string; ref?: string; verse?: string; count?: number; note?: string
  /** the line read whole: recording number on hisnmuslim.com, start and end in seconds (scripts/dua-audio.json) */
  rec?: [number, number, number] }
export interface Dua { id: string; cat: string; title: string; when: string; ask?: string; src?: string; count?: number; lines: DuaLine[] }
export interface DuaData { cats: { id: string; icon: string; title: string }[]; duas: Dua[]; words: DuaWord[]; units: Unit[] }

export const loadAll = () => Promise.all([load<Word[]>('words.json'), load<Root[]>('roots.json'), load<Unit[]>('curriculum.json'), load<DuaData>('duas.json'), load<Form[]>('forms.json')])
export async function loadChapter(c: number) {
  return load<Verse[]>(`verses/${c}.json`)
}
const mlVerses = new Map<string, string>()
/** the Malayalam translation of a verse, if its chapter is loaded already */
export const verseMl = (ref: string) => mlVerses.get(ref)
/** …loading it when it isn't */
export async function loadVerseMl(ref: string) {
  const c = ref.split(':')[0]
  if (!mlVerses.has(ref)) for (const x of await load<{ n: number; t: string }[]>(`verses-ml/${c}.json`)) mlVerses.set(`${c}:${x.n}`, x.t)
  return mlVerses.get(ref)
}

/** How these lines of a prayer can be recited whole: complete Quran verses, or a recording of every line. null: no audio. */
export const recitation = (dua: Dua, lines: number[]): 'verse' | 'rec' | null => lines.every(i => dua.lines[i].verse) ? 'verse' : lines.every(i => dua.lines[i].rec) ? 'rec' : null

// ---- the language of lessons: English, or Malayalam (verse translation + word meanings drafted for the app)
export type Lang = 'en' | 'ml'
/** public/data/ml.json (scripts/build-ml.mjs): word meanings by id, piece meanings by their English, senses by word id */
export interface MlData {
  w: Record<string, string>; parts: Record<string, string>; senses: Record<string, string[]>
  /** the lessons' own text (questions, hints) by its English: scripts/ml-ui.json */
  ui: Record<string, string>
  /** grammar steps by id, written for Malayalam readers: scripts/ml-grammar.json */
  grammar: Record<string, MlGrammar>
  /** little-word notes by word id, and the notes of a word's senses */
  notes: Record<string, string>; senseNotes: Record<string, (string | null)[]>
  duas: Record<string, { title: string; when: string; ask?: string; lines: string[]; notes?: (string | null)[] }>
}
export interface MlGrammar { title: string; short: string; rules: { title: string; body: string; ex: { fromMl: string; toMl: string }[] }[] }
/** the loaded Malayalam data, when Malayalam is on */
export const mlData = () => (isMl() ? ML : null)
let LANG: Lang = 'en', ML: MlData | null = null
export const lang = () => LANG
const langSubs = new Set<() => void>()
/** redraws when the language has changed */
export const useLang = () => useSyncExternalStore(f => (langSubs.add(f), () => langSubs.delete(f)), lang)
/** Malayalam meanings are on and loaded */
export const isMl = () => LANG === 'ml' && !!ML
/** lessons and the placement check can be in Malayalam; every other screen is in English */
export const isLessonPath = (pathname: string) => /^\/(play|practice|placement)\b/.test(pathname)
export const langFor = (pathname: string, s: { lang?: Lang; lessonLang?: Lang }): Lang =>
  (isLessonPath(pathname) ? s.lessonLang ?? s.lang : 'en') ?? 'en' // (`lang`: chosen for the whole app in older versions)
const loadMl = async () => { ML ??= await load<MlData>('ml.json') }
let asked: Lang = 'en'
/** Switches the lesson language where it stands; rejects (and stays in English) when Malayalam can't be loaded. */
export async function setLang(l: Lang) {
  asked = l
  if (l === 'ml' && !ML) await loadMl()
  if (asked !== l || LANG === l) return // changed again meanwhile
  LANG = l
  langSubs.forEach(f => f())
}
/** Before a set is built: with the Malayalam meanings at hand, its answers are chosen to differ in both languages.
 *  Offline or on a slow line the lesson starts without them. */
export const lessonReady = () => Promise.race([loadMl().catch(() => {}), new Promise<void>(r => setTimeout(r, 4000))])
/** a piece's meaning (وَ "and", ـهُم "their, them") in the current language */
export const partGloss = (en: string) => (isMl() && ML!.parts[en]) || en
/** the k-th sense of a word with several meanings, in the current language */
export const senseGloss = (w: Pick<Word, 'id' | 'senses'>, k: number) => (isMl() && ML!.senses[w.id]?.[k]) || w.senses![k].en
/** a little word's note ("Says no to the present…") in the current language */
export const noteOf = (w: Pick<Word, 'id' | 'note'>) => (isMl() && ML!.notes?.[w.id]) || w.note
/** the note of a word's k-th sense in the current language */
export const senseNote = (w: Pick<Word, 'id' | 'senses'>, k: number) => (isMl() && ML!.senseNotes?.[w.id]?.[k]) || w.senses![k].note
/** a prayer's texts in the current language: title, when it is said, that as an answer, a line's meaning and its note */
const mlDua = (x: Pick<Dua, 'id'>) => (isMl() ? ML!.duas?.[x.id] : undefined)
export const duaTitle = (x: Dua) => mlDua(x)?.title ?? x.title
export const duaWhen = (x: Dua) => mlDua(x)?.when ?? x.when
export const duaAsk = (x: Dua) => mlDua(x)?.ask ?? x.ask!
export const lineText = (x: Dua, i: number) => mlDua(x)?.lines[i] ?? x.lines[i].en
export const lineNote = (x: Dua, i: number) => mlDua(x)?.notes?.[i] ?? x.lines[i].note
/** a key line of one of the 40 Hadith of an-Nawawī, its words linked to course words (scripts/build-hadith.mjs) */
export interface Hadith { n: number; src: string; ar: string; en: string; w: VerseWord[] }
export const loadHadith = () => load<Hadith[]>('hadith.json')
export async function loadVerse(ref: string) {
  const [c, a] = ref.split(':').map(Number)
  return (await loadChapter(c)).find(v => v.n === a) ?? null
}

// t-keys: ['noun', 'verb', 'particle', 'name', 'dua word']
export const POS_LABEL: Record<string, string> = { N: 'noun', V: 'verb', P: 'particle', PN: 'name', D: 'dua word' }
const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X']
/** a derived verb's pattern as a Roman numeral (II–X), else '' */
export const vfName = (w: Word) => (w.vf && ROMAN[w.vf]) || ''
export const posLabel = (w: Word) => vfName(w) ? t('verb, form {n}', { n: vfName(w) }) : /PRON/.test(w.sub) ? t('pronoun') : /DEM/.test(w.sub) ? t('pointing word') : /REL/.test(w.sub) ? t('relative')
  : /INTG/.test(w.sub) || w.lemma === 'أَيْن' || w.lemma === 'كَأَيِّن' ? t('question word') : /^T$/.test(w.sub) ? t('time word') : /^LOC$/.test(w.sub) ? t('place word') : POS_LABEL[w.pos] ? t(POS_LABEL[w.pos]) : w.pos
/** dictionary meanings worth showing next to a gloss: not the gloss itself */
export const dictMeanings = (w: Word) => (w.dict ?? []).filter(m => m.replace(/^to /, '').toLowerCase() !== glossEn(w).replace(/^(?:he|a|an|the) /, '').toLowerCase())
export const clean = (s: string) => s.replace(/[()]/g, '').replace(/\s+/g, ' ').trim()

/** A tidy English meaning: drops bracketed helper words ("(the) Lord" → "Lord") and sentence capitals ("Verily" → "verily"). */
export function gloss(w: Pick<Word, 'en' | 'pos'> & { id?: number }) {
  if (w.id != null && isMl()) { const m = ML!.w[w.id]; if (m) return m }
  return glossEn(w)
}
/** false for a word with no Malayalam meaning: as an answer it would show in English and stand out */
export const hasGloss = (w: { id: number }) => !ML || !!ML.w[w.id]
/** a word's meaning in each language, to compare words by: two answers must differ in both */
export const glossKeys = (w: Word) => [glossEn(w), ...(ML?.w[w.id] ? [ML.w[w.id]] : [])].map(x => x.toLowerCase())
/** the English meaning, whatever the language setting */
export function glossEn(w: Pick<Word, 'en' | 'pos'>) {
  let s = w.en.replace(/\([^)]*\)/g, '').replace(/\s+/g, ' ').trim()
  if (!s) s = clean(w.en)
  return w.pos === 'PN' || /^(Allah|Lord|I)\b/.test(s) ? s : s.charAt(0).toLowerCase() + s.slice(1)
}
/** Transliteration as shown: the corpus drops the a- of al- ("l-kitābi"), put it back; the name Allah reads as one
 *  word ("l-lahi" → "allāhi", "wal-lahu" → "wallāhu"). */
export const translit = (w: Pick<Word, 'tr'>) =>
  w.tr.replace(/(^|[a-zāīū])l-lah/, (_, p: string) => (p ? p + 'llāh' : 'allāh')).replace(/^l-/, 'al-')

/** Arabic without vowel marks, with alef variants folded, for search and comparison. */
export const bare = (s: string) => s.normalize('NFD').replace(/[ً-ٰٟۖ-ۭـ]/g, '').replace(/[آأإٱ]/g, 'ا').replace(/ى/g, 'ي')
/** Latin without diacritics or punctuation, for lenient typed answers. */
export const latin = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[ʿʾ'’`‘\-\s]/g, '')

/** Whether a verse token [text, word id] is this word in this very form (a form matches its own spelling; a base word its base spelling). */
export const isToken = (w: Word, tok: VerseWord) => w.of ? tok[1] === w.of && bare(tok[0]) === bare(w.form) : tok[1] === w.id
/** letters of a spelling, the small alif counted as an alif (ٱلَّتِى ≠ ٱلَّـٰتِى) */
const spell = (s: string) => s.normalize('NFC').replace(/\u0670/g, 'ا').replace(/[\u064B-\u065F\u06D6-\u06ED\u0640]/g, '').replace(/[ٱأإآ]/g, 'ا').replace(/ى/g, 'ي')
/** a verse word that is this very word, with at most وَ / فَ / بِ / كَ / لِ / أَ in front (for words whose lemma groups
 *  separate words: on the هَٰذَا card, أُولَٰئِكَ is not هَٰذَا) */
export const isBaseToken = (w: Pick<Word, 'id' | 'form'>, tok: VerseWord) => {
  if (tok[1] !== w.id) return false
  const k = spell(w.form), t = spell(tok[0])
  return t === k || (t.endsWith(k) && /^(?:[وف]?[بكل]?|ا)$/.test(t.slice(0, t.length - k.length)))
}
/** …or any form of it, for highlighting (only itself when its forms are separate words) */
export const ofWord = (w: Word, tok: VerseWord) => !w.of && w.own != null ? isBaseToken(w, tok) : tok[1] === (w.of ?? w.id)

export const totalFreq = (words: Word[]) => words.reduce((s, w) => s + w.freq, 0)
