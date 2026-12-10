export interface Word { id: number; lemma: string; root: string | null; pos: string; sub: string; form: string; tr: string; en: string; freq: number; ex: string[]; img: string | null; hasAudio?: boolean }
export interface Root { root: string; freq: number; words: number[] }
export interface Lesson { id: string; title: string; words: number[] }
export interface Unit { id: number; title: string; lessons: Lesson[] }
export interface VerseWord extends Array<string | number> { 0: string; 1: number; 2: string; 3: string }
export interface Verse { n: number; w: VerseWord[]; t: string }

const cache: Record<string, Promise<unknown>> = {}
const load = <T,>(p: string) => (cache[p] ??= fetch(import.meta.env.BASE_URL + 'data/' + p).then(r => r.json())) as Promise<T>

export const loadAll = () => Promise.all([load<Word[]>('words.json'), load<Root[]>('roots.json'), load<Unit[]>('curriculum.json')])
export const loadChapter = (c: number) => load<Verse[]>(`verses/${c}.json`)

export const POS_LABEL: Record<string, string> = { N: 'noun', V: 'verb', P: 'particle', PN: 'name' }
export const posLabel = (w: Word) => POS_LABEL[w.pos] ?? w.pos
export const clean = (s: string) => s.replace(/[()]/g, '').replace(/\s+/g, ' ').trim()
