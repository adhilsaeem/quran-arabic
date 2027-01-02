// Builds the sequence of teaching cards and exercises for a session.
import { bare, duaAsk, duaTitle, gloss, glossKeys, hasGloss, isMl, isToken, lessonReady, lineText, loadVerse, loadVerseMl, translit, type Dua, type Hadith, type Lesson, type VerseWord, type Word } from './data'
import { buildGrammar, type Grammar } from './grammar'
import type { Data } from './DataContext'
import { canListen, dueIds, knownIds, type State } from './game'
import { forms, LETTERS, letterLesson, letterOf, LONG, lookalikesOf, MARKS, type Letter } from './letters'
import { lt, type Tx } from './i18n'
import { canSpeak } from './sound'
import { getState } from './store'

export interface Opt { id: string; ar?: string; text?: Tx }
export interface VerseGap { words: string[]; blank: number; t: string; ref: string
  /** the verse's words with ids and pieces, so they can be tapped once answered */
  toks?: VerseWord[]
  /** where the missing word's meaning is in the translation `t` (start, end), shown highlighted as a hint */
  hl?: [number, number]
  /** in Malayalam, the hint is the missing word's meaning on its own line (it can't be found inside the translation) */
  mlHint?: Tx
  /** a line of a dua: its meaning and the dua's title, in the current language */
  dua?: { t: Tx; ref: Tx } }

const LITTLE = new Set('the a an and of is are was were be been in to for it its that this these those who which with by on at as or so then has have had will not o surely indeed verily i me my we us our you your he him his she her they them their one'.split(' '))
const plain = (x: string) => x.normalize('NFD').replace(/[\u0300-\u036f\u02BB-\u02BF’']/g, '').toLowerCase()
const sameWord = (a: string, b: string) => a.length <= 3 || b.length <= 3 ? a === b : a.slice(0, 5) === b.slice(0, 5)
/**
 * Where a word's gloss sits in a verse translation: "(is) the book" in "This is the Book about which…" → the span of
 * "Book". Content words of the gloss are found by their first letters; the shortest stretch with most of them wins.
 * Null when under half of them are there, so a wrong place is never highlighted.
 */
export function glossSpan(t: string, gl: string): [number, number] | null {
  const all = plain(gl.replace(/\[[^\]]*\]|\([^)]*\)/g, ' ')).match(/[a-z']+/g) ?? []
  let want = all.filter(w => !LITTLE.has(w))
  if (!want.length) want = all
  if (!want.length) return null
  const tw = [...t.matchAll(/[\p{L}']+/gu)].map(m => ({ w: plain(m[0]), s: m.index!, e: m.index! + m[0].length }))
  let best: { n: number; i: number; j: number } | null = null
  for (let i = 0; i < tw.length; i++) {
    if (!want.some(w => sameWord(w, tw[i].w))) continue
    const got = new Set<number>()
    let last = i
    for (let j = i; j < Math.min(tw.length, i + want.length + 3); j++) {
      const k = want.findIndex((w, k) => !got.has(k) && sameWord(w, tw[j].w))
      if (k >= 0) { got.add(k); last = j }
    }
    if (!best || got.size > best.n || (got.size === best.n && last - i < best.j - best.i)) best = { n: got.size, i, j: last }
  }
  if (!best || best.n < Math.ceil(want.length / 2)) return null
  return [tw[best.i].s, tw[best.j].e]
}
export type ChoiceKind = 'meaning' | 'reverse' | 'picture' | 'listen' | 'gap' | 'context' | 'letter-name' | 'name-letter' | 'spot' | 'shape' | 'syllable' | 'read' | 'hear-letter' | 'grammar' | 'sense'
export type Item =
  | { t: 'word'; word: Word }
  | { t: 'letter'; letter: Letter }
  | { t: 'note'; title: Tx; body: Tx; ar?: string[] }
  /** a grammar step's explanation card (src/lib/grammar.ts) */
  | { t: 'rule'; grammar: Grammar; n: number }
  /** side by side: words with the same letters (مَا what / مَا not), or one word's meanings (ءَايَة sign / verse) */
  | { t: 'compare'; title: Tx; sub: Tx; rows: CompareRow[] }
  | { t: 'choice'; rv?: boolean; kind: ChoiceKind; wid?: number; word?: Word; prompt: Tx; ar?: string; text?: Tx; img?: Word; audio?: number; tts?: string; verse?: VerseGap; options: Opt[]; answer: string }
  | { t: 'match'; prompt: Tx; pairs: { id: string; left: Opt; right: Opt }[]; wids: number[] }
  | { t: 'build'; rv?: boolean; wid: number; word: Word; tiles: string[]; answer: string }
  | { t: 'type'; rv?: boolean; wid: number; word: Word }
  | { t: 'dua'; dua: Dua; lines: number[] }
  | { t: 'order'; prompt: Tx; words: Word[]; tiles: number[]; en: Tx; wids: number[] }
  /** a verse where the learner already knows some words (shown, not graded) */
  | { t: 'ayah'; ref: string; words: { ar: string; known: boolean }[]; en: string; known: number; toks?: VerseWord[]
      /** a hadith instead of a verse: its number in an-Nawawī's Forty and who reported it */
      hadith?: { n: number; src: string } }

export interface CompareRow { ar: string; tr?: string; en: Tx; note?: Tx; ref?: string; wid?: number
  /** a few words of a verse around it: [before, the word, after] */
  ctx?: [string, string, string]
  /** the verse of `ctx`, when it isn't `ref` (`ref` is the verse the check uses) */
  at?: string }

/** the word in a few words of its verse (two either side), for a compare row */
export async function verseBit(ref: string, find: (tok: VerseWord) => boolean): Promise<[string, string, string] | undefined> {
  try {
    const v = await loadVerse(ref)
    const i = v ? v.w.findIndex(find) : -1
    if (!v || i < 0) return undefined
    const ws = v.w.map(x => x[0])
    return [(i > 2 ? '… ' : '') + ws.slice(Math.max(0, i - 2), i).join(' '), ws[i], ws.slice(i + 1, i + 3).join(' ') + (i + 3 < ws.length ? ' …' : '')]
  } catch { return undefined }
}

/** a review of an earlier word, mixed into the lesson by spaced repetition */
export const isReview = (i: Item) => (i.t === 'choice' || i.t === 'build' || i.t === 'type') && !!i.rv
export const isGraded = (i: Item) => i.t === 'choice' || i.t === 'match' || i.t === 'build' || i.t === 'type' || i.t === 'order'
export const itemWords = (i: Item): number[] =>
  i.t === 'match' || i.t === 'order' ? i.wids : (i.t === 'choice' || i.t === 'build' || i.t === 'type') && i.wid ? [i.wid] : []

// ---- helpers
export const shuffle = <T,>(a: readonly T[]) => { const r = [...a]; for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]] } return r }
export const pick = <T,>(a: readonly T[]) => a[Math.floor(Math.random() * a.length)]

/** Up to n distractor words: same part of speech first, never the same spelling or the same meaning as the answer or each other. */
export function distractors(word: Word, near: Word[], pool: Word[], n = 3) {
  const out: Word[] = []
  pool = pool.filter(hasGloss)
  const forms = new Set([bare(word.form)]), meanings = new Set(glossKeys(word))
  const take = (cands: Word[]) => {
    for (const w of cands) {
      if (out.length >= n) return
      if (w.id === word.id || forms.has(bare(w.form)) || glossKeys(w).some(k => meanings.has(k))) continue
      out.push(w); forms.add(bare(w.form)); glossKeys(w).forEach(k => meanings.add(k))
    }
  }
  take(shuffle(near).slice(0, 2))
  take(shuffle(pool.filter(w => w.pos === word.pos)).slice(0, 40))
  take(shuffle(pool).slice(0, 40))
  return out
}

const opt = (w: Word, side: 'ar' | 'en'): Opt => side === 'ar' ? { id: String(w.id), ar: w.form } : { id: String(w.id), text: () => gloss(w) }

function choice(kind: ChoiceKind, word: Word, near: Word[], pool: Word[], verse?: VerseGap): Item {
  const others = distractors(word, near, pool)
  const side = kind === 'meaning' ? 'en' : 'ar'
  const options = shuffle([word, ...others]).map(w => opt(w, side))
  const base = { t: 'choice' as const, kind, wid: word.id, word, options, answer: String(word.id) }
  switch (kind) {
    case 'meaning': return { ...base, prompt: lt('What does this mean?'), ar: word.form, audio: word.id }
    case 'reverse': return { ...base, prompt: lt('Which word means…'), text: () => gloss(word) }
    case 'picture': return { ...base, prompt: lt('Which word is this?'), img: word }
    case 'listen': return { ...base, prompt: lt('Tap the word you hear'), audio: word.id }
    case 'gap': return { ...base, prompt: lt('Complete the verse'), verse }
    default: return { ...base, prompt: () => '' }
  }
}

function build(word: Word): Item | null {
  const letters = [...bare(word.form)].filter(c => /[ء-ي]/.test(c))
  if (letters.length < 2 || letters.length > 7) return null
  const decoys = shuffle(letters.flatMap(c => lookalikesOf(c))).filter(c => !letters.includes(c)).slice(0, 2)
  return { t: 'build', wid: word.id, word, tiles: shuffle([...letters, ...decoys]), answer: letters.join('') }
}

/**
 * The word's meaning in the verse translation, highlighted as a hint while the verse still has words the learner
 * doesn't know; once all the others are known, the verse itself is the clue.
 */
const needHint = (v: { w: VerseWord[] }, i: number, self: number) => !knownSet || v.w.some((x, k) => k !== i && x[1] > 0 && x[1] !== self && !knownSet!.has(x[1]))
function hintSpan(v: { w: VerseWord[]; t: string }, i: number, self: number): [number, number] | null {
  return needHint(v, i, self) ? glossSpan(v.t, v.w[i][2] ?? '') : null
}
/** the Malayalam hint for a gap: the missing word's meaning, while the verse still has words the learner doesn't know */
const mlHintFor = (v: { w: VerseWord[] }, i: number, word: Word) => needHint(v, i, word.of ?? word.id) ? { mlHint: () => gloss(word) } : {}

async function gap(word: Word, near: Word[], pool: Word[]): Promise<Item | null> {
  for (const ref of word.ex.slice(0, 3)) {
    try {
      const v = await loadVerse(ref)
      if (!v || v.w.length > 14) continue
      // only where the verse has this very form, so the answer fits the gap
      const blank = v.w.findIndex(x => isToken(word, x) && (!!word.of || bare(x[0]) === bare(word.form)))
      if (blank < 0) continue
      const hl = hintSpan(v, blank, word.of ?? word.id)
      return choice('gap', word, near, pool, { words: v.w.map(x => x[0]), toks: v.w, blank, t: v.t, ref: `Quran ${ref}`, ...(hl ? { hl } : {}), ...mlHintFor(v, blank, word) })
    } catch { return null }
  }
  return null
}

/** "Complete the hadith": a word of a hadith key line left out, where the line has it in the word's own form. */
export function hadithGap(h: Hadith, word: Word, near: Word[], pool: Word[]): Item | null {
  const blank = h.w.findIndex(x => (x[1] === word.id || x[1] === word.of) && bare(x[0]) === bare(word.form))
  if (blank < 0) return null
  const hl = hintSpan({ w: h.w, t: h.en }, blank, word.of ?? word.id)
  const it = choice('gap', word, near, pool, { words: h.w.map(x => x[0]), toks: h.w, blank, t: h.en, ref: `an-Nawawī ${h.n}`, ...(hl ? { hl } : {}), ...mlHintFor(h, blank, word) })
  return it.t === 'choice' ? { ...it, prompt: lt('Complete the hadith') } : it
}

export type Kind = 'meaning' | 'reverse' | 'picture' | 'listen' | 'gap' | 'build' | 'type' | 'easy'
/** set per session: listening exercises are left out while muted or after "Can't listen now" */
let listenOk = true
/** words the learner knows (box ≥ KNOWN_BOX), for hints; null outside a session: hints on */
let knownSet: Set<number> | null = null
/** per session: listening allowed, and which words are known */
export const setSession = (s: State) => { listenOk = canListen(s); knownSet = new Set(knownIds(s)) }
export const setListen = setSession
/** One exercise of the requested kind, falling back to a simpler kind when the word does not suit it. */
export async function exercise(kind: Kind, w: Word, near: Word[], pool: Word[]): Promise<Item> {
  if (kind === 'easy') kind = w.img && Math.random() < 0.5 ? 'picture' : pick(['meaning', 'meaning', 'listen'] as const)
  if (kind === 'picture' && !w.img) kind = 'meaning'
  if (kind === 'listen' && (!w.hasAudio || !listenOk)) kind = 'reverse'
  if (kind === 'gap') return (await gap(w, near, pool)) ?? choice('reverse', w, near, pool)
  if (kind === 'build') return build(w) ?? choice('reverse', w, near, pool)
  if (kind === 'type') return w.tr.length <= 14 ? { t: 'type', wid: w.id, word: w } : choice('reverse', w, near, pool)
  return choice(kind, w, near, pool)
}

/**
 * "What does مَا mean here?": a verse with the word highlighted, the answer one of the meanings being compared.
 * For look-alikes the verse is one where that very word occurs (by id); for a word's meanings, the sense's own verse.
 */
export async function senseCheck(word: Word, rows: CompareRow[], target: number): Promise<Item | null> {
  const row = rows[target]
  const refs = row.ref ? [row.ref] : (row.wid ? word.ex : [])
  for (const ref of refs.slice(0, 3)) {
    try {
      const v = await loadVerse(ref)
      if (!v || v.w.length > 11 || v.t.length > 120 || (isMl() && ((await loadVerseMl(ref).catch(() => ''))?.length ?? 0) > 150)) continue // short enough to fit a small phone
      const at = row.wid && !row.ref ? v.w.findIndex(x => x[1] === row.wid) : v.w.findIndex(x => x[1] === (word.of ?? word.id) && bare(x[0]) === bare(row.ar))
      const i = at >= 0 ? at : v.w.findIndex(x => x[1] === (word.of ?? word.id))
      if (i < 0) continue
      const hl = hintSpan(v, i, v.w[i][1])
      return { t: 'choice', kind: 'sense', wid: word.id, word, prompt: lt('What does the highlighted word mean here?'), verse: { words: v.w.map(x => x[0]), toks: v.w, blank: i, t: v.t, ref: `Quran ${ref}`, ...(hl ? { hl } : {}) },
        options: shuffle(rows.map((r, k) => ({ id: String(k), text: r.en }))), answer: String(target) }
    } catch { return null }
  }
  return null
}

/** a word and its forms the learner meets together: their meanings side by side as the options ("Which one means 'the day'?") */
export function familyCheck(f: Word, family: Word[], pool: Word[]): Item {
  return choice('reverse', f, family.filter(x => x.id !== f.id), pool)
}

export function match(ws: Word[]): Item {
  // unique on both sides, so every pair has one answer
  const seenF = new Set<string>(), seenG = new Set<string>()
  const five = shuffle(ws).filter(w => { const f = bare(w.form), g = glossKeys(w); if (seenF.has(f) || g.some(k => seenG.has(k))) return false; seenF.add(f); g.forEach(k => seenG.add(k)); return true }).slice(0, 5)
  return { t: 'match', prompt: lt('Match the pairs'), wids: five.map(w => w.id), pairs: five.map(w => ({ id: String(w.id), left: { id: String(w.id), ar: w.form }, right: { id: String(w.id), text: () => gloss(w) } })) }
}

/** Harder kinds as a lesson is replayed for more crowns. */
const MIX: Kind[][] = [
  ['easy', 'reverse', 'listen'],
  ['reverse', 'listen', 'gap', 'build'],
  ['build', 'gap', 'reverse', 'type'],
  ['type', 'gap', 'build', 'listen'],
]
export const byBox = (box: number): Kind[] => MIX[Math.min(3, Math.floor(box / 1.5))]

/** Spaced repetition, built into every lesson: up to n words that are due (most overdue first), else the lesson's recycled words. */
export function reviewWords(d: Data, s: State, exclude: number[], n: number, fallback: number[] = []) {
  const skip = new Set(exclude.map(d.canon))
  const due = dueIds(s).filter(id => !skip.has(id)).map(id => d.byId.get(id)).filter((w): w is Word => !!w)
  const ws = due.length ? due : fallback.map(id => d.byId.get(id)).filter((w): w is Word => !!w && !skip.has(d.canon(w.id)))
  return ws.slice(0, n)
}
export const boxOf = (d: Data, s: State, id: number) => s.cards[d.canon(id)]?.box ?? 0
async function reviewItems(d: Data, s: State, ws: Word[]) {
  const out: Item[] = []
  for (const w of ws) {
    const it = await exercise(pick(byBox(boxOf(d, s, w.id))), w, [], d.poolFor(w))
    if (it.t === 'choice' || it.t === 'build' || it.t === 'type') it.rv = true
    out.push(it)
  }
  return out
}
/** Puts review items among the lesson's own exercises (not before the first teaching card). */
function sprinkle(items: Item[], rev: Item[]) {
  const out = [...items]
  rev.forEach((r, k) => out.splice(Math.min(out.length, Math.max(3, Math.round(((k + 1) * out.length) / (rev.length + 1))) + k), 0, r))
  return out
}

export async function buildLesson(d: Data, s: State, lesson: Lesson): Promise<Item[]> {
  setSession(s)
  if (lesson.kind === 'letters') return buildLetters(d, lesson.id)
  if (lesson.kind === 'dua') return buildDua(d, s, lesson)
  if (lesson.kind === 'grammar') return buildGrammar(d, s, lesson)
  const ws = lesson.words.map(id => d.byId.get(id)!).filter(Boolean)
  const crowns = s.lessons[lesson.id]?.crowns ?? 0
  const items: Item[] = []
  if (lesson.kind === 'checkpoint') {
    const sample = shuffle(ws).slice(0, 14)
    for (const [i, w] of sample.entries()) items.push(await exercise(pick(MIX[Math.min(3, 1 + Math.floor(i / 5))]), w, ws, d.pool))
    items.splice(5, 0, match(ws))
    return sprinkle(items, await reviewItems(d, s, reviewWords(d, s, lesson.words, 3)))
  }
  if (crowns === 0) {
    // teach in pairs: card, card, a quick check on each. Words already learned elsewhere (in a dua) skip the card.
    const known = (w: Word) => boxOf(d, s, w.id) >= 2
    for (let i = 0; i < ws.length; i += 2) {
      const pair = ws.slice(i, i + 2)
      pair.forEach(w => { if (!known(w)) items.push({ t: 'word', word: w }) })
      for (const w of pair) items.push(await exercise(known(w) ? 'reverse' : i ? 'easy' : 'meaning', w, ws, d.pool))
    }
    items.push(match(ws))
    for (const [i, w] of shuffle(ws).slice(0, 4).entries()) items.push(await exercise((['reverse', 'listen', 'gap', 'build'] as Kind[])[i], w, ws, d.pool))
  } else {
    const mix = MIX[Math.min(3, crowns)]
    for (const [i, w] of shuffle(ws).entries()) items.push(await exercise(mix[i % mix.length], w, ws, d.pool))
    items.splice(3, 0, match(ws))
  }
  return sprinkle(items, await reviewItems(d, s, reviewWords(d, s, lesson.words, 4, lesson.review)))
}

/** Review: one exercise per word, harder the better it is known. */
export async function buildReview(d: Data, s: State, ids: number[]): Promise<Item[]> {
  await lessonReady()
  setSession(s)
  const ws = ids.map(id => d.byId.get(id)!).filter(Boolean)
  const items: Item[] = []
  // dua words take their distractors from other dua words
  for (const w of ws) items.push(await exercise(pick(byBox(boxOf(d, s, w.id))), w, ws, d.poolFor(w)))
  if (ws.length >= 5) items.splice(2, 0, match(ws))
  return items
}

/** Placement test for a unit: words from that unit only, mid to hard. */
export async function buildTest(d: Data, unitWords: number[]): Promise<Item[]> {
  setSession(getState())
  const ws = shuffle(unitWords.map(id => d.byId.get(id)!).filter(Boolean)).slice(0, 12)
  const items: Item[] = []
  for (const [i, w] of ws.entries()) items.push(await exercise((['reverse', 'meaning', 'listen', 'gap', 'build'] as Kind[])[i % 5], w, ws, d.pool))
  return items
}

// ---- letters course
const lopt = (l: Letter): Opt => ({ id: l.ch, ar: l.ch })
const nopt = (l: Letter): Opt => ({ id: l.ch, text: () => l.name })
function letterChoices(l: Letter, lessonLetters: Letter[], n = 3) {
  const near = [...lookalikesOf(l.ch).map(c => letterOf.get(c)!), ...shuffle(lessonLetters)].filter(x => x.ch !== l.ch)
  const others: Letter[] = []
  for (const x of [...near, ...shuffle(LETTERS)]) if (x.ch !== l.ch && !others.includes(x) && others.length < n) others.push(x)
  return shuffle([l, ...others])
}
function wordStartingWith(d: Data, ch: string) {
  const ws = d.pool.slice(0, 600).filter(w => bare(w.form)[0] === ch && bare(w.form).length <= 6 && w.hasAudio)
  return ws.length ? pick(ws.slice(0, 15)) : null
}

function buildLetters(d: Data, id: string): Item[] {
  const ll = letterLesson.get(id)!
  const ls = [...ll.letters].map(c => letterOf.get(c)!).filter(Boolean)
  const items: Item[] = []
  const speakable = canSpeak()
  if (ll.kind === 'letters') {
    for (let i = 0; i < ls.length; i += 2) {
      const pair = ls.slice(i, i + 2)
      pair.forEach(l => items.push({ t: 'letter', letter: l }))
      for (const l of pair) items.push({ t: 'choice', kind: 'letter-name', prompt: lt('What is this letter called?'), ar: l.ch, tts: l.ch, options: letterChoices(l, ls).map(nopt), answer: l.ch })
    }
    for (const l of shuffle(ls)) {
      items.push({ t: 'choice', kind: 'name-letter', prompt: lt('Which one is {name}?', { name: l.name }), text: lt(l.hint), options: letterChoices(l, ls).map(lopt), answer: l.ch })
      const w = wordStartingWith(d, l.ch)
      if (w) items.push({ t: 'choice', kind: 'spot', prompt: lt('Which letter does this word start with?'), ar: w.form, audio: w.id, options: letterChoices(l, ls).map(lopt), answer: l.ch })
      if (speakable && listenOk) items.push({ t: 'choice', kind: 'hear-letter', prompt: lt('Tap the letter you hear'), tts: l.ch, options: letterChoices(l, ls).map(lopt), answer: l.ch })
    }
    items.push({ t: 'match', prompt: lt('Match each letter to its name'), wids: [], pairs: shuffle(ls).slice(0, 5).map(l => ({ id: l.ch, left: lopt(l), right: nopt(l) })) })
  } else if (ll.kind === 'forms') {
    items.push({ t: 'note', title: lt('Letters join up'), body: lt('Arabic is joined-up writing. Most letters take a slightly different shape at the start, middle and end of a word, but the core shape and the dots stay the same.'), ar: ['ب ← بـ ـبـ ـب', 'ع ← عـ ـعـ ـع'] })
    items.push({ t: 'note', title: lt('Six letters never join forward'), body: lt('ا د ذ ر ز و connect to the letter before them, but never to the letter after. The next letter starts fresh.'), ar: ['دار', 'ورد'] })
    for (const l of shuffle(ls).slice(0, 8)) {
      const f = forms(l), where = pick(['initial', 'medial', 'final'] as const)
      items.push({ t: 'choice', kind: 'shape', prompt: where === 'initial' ? lt('This is a letter at the start of a word. Which letter is it?') : where === 'medial' ? lt('This is a letter at the middle of a word. Which letter is it?') : lt('This is a letter at the end of a word. Which letter is it?'), ar: f[where], options: letterChoices(l, ls).map(lopt), answer: l.ch })
    }
    items.splice(5, 0, { t: 'match', prompt: lt('Match each letter to its start-of-word shape'), wids: [], pairs: shuffle(ls).slice(0, 5).map(l => ({ id: l.ch, left: lopt(l), right: { id: l.ch, ar: forms(l).initial } })) })
  } else if (ll.kind === 'vowels' || ll.kind === 'long') {
    const long = ll.kind === 'long'
    if (!long) {
      for (const m of MARKS.slice(0, 3)) items.push({ t: 'note', title: () => m.name, body: lt(m.hint), ar: ['ب' + m.mark, 'ك' + m.mark, 'م' + m.mark] })
    } else {
      items.push({ t: 'note', title: lt('Long vowels'), body: lt('A vowel sign followed by its matching letter makes a long vowel: fatḥa + alif = ā, kasra + yā’ = ī, ḍamma + wāw = ū.'), ar: ['بَا', 'بِي', 'بُو'] })
    }
    const syll = (l: Letter) => {
      const all = [...MARKS.slice(0, 4).map(m => ({ ar: l.ch + m.mark, tr: l.tr + m.v })), ...LONG.map(x => ({ ar: l.ch + x.after + x.ch, tr: l.tr + x.v }))]
      const target = long ? pick(all.slice(4)) : pick(all.slice(0, 4))
      const others = shuffle(all.filter(x => x.tr !== target.tr)).slice(0, 3)
      return { t: 'choice' as const, kind: 'syllable' as const, prompt: lt('How is this read?'), ar: target.ar, tts: target.ar, options: shuffle([target, ...others]).map(x => ({ id: x.tr, text: () => x.tr })), answer: target.tr }
    }
    for (const l of shuffle(ls)) items.push(syll(l))
    if (!long) {
      for (const m of MARKS.slice(3)) items.push({ t: 'note', title: () => m.name, body: lt(m.hint), ar: ['ب' + m.mark, 'م' + m.mark] })
      for (const l of shuffle(ls).slice(0, 4)) items.push(syll(l))
    }
  } else {
    // read real words
    const ws = shuffle(d.pool.slice(0, 120).filter(w => bare(w.form).length <= 4 && w.hasAudio && w.tr.length <= 8)).slice(0, 10)
    items.push({ t: 'note', title: lt('Now read real Quran words'), body: lt('Put it together: letters, vowel signs and long vowels. Sound each word out, then check.') })
    for (const w of ws) {
      const others = shuffle(ws.filter(x => x.id !== w.id && translit(x) !== translit(w))).slice(0, 3)
      items.push({ t: 'choice', kind: 'read', prompt: lt('How is this word read?'), ar: w.form, word: w, options: shuffle([w, ...others]).map(x => ({ id: String(x.id), text: () => translit(x) })), answer: String(w.id) })
    }
  }
  return items
}

// ---- prayers & dhikr
/** "tashahhud:0-3" -> the dua and the line numbers it covers */
function parseItem(d: Data, it: string) {
  const [id, range] = it.split(':')
  const dua = d.duaById.get(id)!
  let lines = dua.lines.map((_, i) => i)
  if (range) { const [a, b] = range.split('-').map(Number); lines = lines.filter(i => i >= a && i <= b) }
  return { dua, lines }
}
/** Lines longer than 7 words are cut into pieces for ordering. */
function chunksOf(ws: Word[]) {
  if (ws.length <= 7) return [ws]
  const n = Math.ceil(ws.length / 6), size = Math.ceil(ws.length / n)
  return Array.from({ length: n }, (_, i) => ws.slice(i * size, i * size + size)).filter(c => c.length >= 2)
}
function order(ws: Word[], en: Tx): Item {
  let tiles = shuffle(ws.map((_, i) => i))
  if (tiles.every((t, i) => t === i)) tiles = [...tiles].reverse()
  return { t: 'order', prompt: lt('Put the words in order'), words: ws, tiles, en, wids: [...new Set(ws.map(w => w.id))] }
}
function lineGap(dua: Dua, ws: Word[], i: number, d: Data): Item | null {
  const cand = ws.map((w, i) => [w, i] as const).filter(([w]) => bare(w.form).length >= 2)
  if (ws.length < 3 || !cand.length) return null
  const [w, blank] = pick(cand)
  const others = distractors(w, ws, d.duaPool)
  return { t: 'choice', kind: 'gap', wid: w.id, word: w, prompt: lt('Complete the phrase'), verse: { words: ws.map(x => x.form), blank, t: dua.lines[i].en, ref: dua.title, dua: { t: () => lineText(dua, i), ref: () => duaTitle(dua) } }, options: shuffle([w, ...others]).map(x => opt(x, 'ar')), answer: String(w.id) }
}
function context(dua: Dua, ws: Word[], d: Data): Item | null {
  if (!dua.ask) return null
  const others = shuffle(d.duas.filter(x => x.ask && x.id !== dua.id && x.cat !== 'surahs' && x.ask !== dua.ask)).slice(0, 3)
  return { t: 'choice', kind: 'context', prompt: lt('When do you say this?'), ar: ws.slice(0, 6).map(w => w.form).join(' ') + (ws.length > 6 ? ' …' : ''),
    options: shuffle([dua, ...others]).map(x => ({ id: x.id, text: () => duaAsk(x) })), answer: dua.id }
}

/** A prayer/dua lesson. `lite` (in the feed): fewer new words and exercises, no review mixed in (the feed adds its own). */
export async function buildDua(d: Data, s: State, lesson: Lesson, lite = false): Promise<Item[]> {
  const crowns = s.lessons[lesson.id]?.crowns ?? 0
  const specs = (lesson.items ?? []).map(it => parseItem(d, it))
  const all: Word[] = []
  for (const { dua, lines } of specs) for (const i of lines) for (const id of dua.lines[i].w) { const w = d.byId.get(id); if (w && !all.includes(w)) all.push(w) }
  const known = (w: Word) => boxOf(d, s, w.id) >= 1
  let teach = crowns === 0 ? (lite ? 4 : 8) : 0
  const items: Item[] = []
  const later: Item[] = []
  for (const { dua, lines } of specs) {
    items.push({ t: 'dua', dua, lines })
    const ws = [...new Set(lines.flatMap(i => dua.lines[i].w))].map(id => d.byId.get(id)!).filter(Boolean)
    const fresh = ws.filter(w => !known(w) && bare(w.form).length > 1)
    for (let i = 0; i < fresh.length && teach > 0; i += 2) {
      const pair = fresh.slice(i, Math.min(i + 2, i + teach))
      pair.forEach(w => items.push({ t: 'word', word: w })); teach -= pair.length
      for (const w of pair) items.push(choice('meaning', w, all, d.duaPool))
    }
    const c = context(dua, dua.lines[lines[0]].w.map(id => d.byId.get(id)!).filter(Boolean), d)
    if (c) later.push(c)
    for (const i of lines) {
      const lw = dua.lines[i].w.map(id => d.byId.get(id)!).filter(Boolean)
      for (const ch of chunksOf(lw)) if (ch.length >= 2) later.push(order(ch, ch.length === lw.length ? () => lineText(dua, i) : () => lt('Part of: {line}', { line: lineText(dua, i) })()))
      const g = lineGap(dua, lw, i, d); if (g && Math.random() < (crowns ? 0.7 : 0.4)) later.push(g)
    }
  }
  if (all.length >= 3) items.push(match(all))
  const quiz = shuffle(all.filter(w => bare(w.form).length > 1)).slice(0, crowns ? 6 : 4)
  quiz.forEach((w, i) => { const k: Kind = (['reverse', 'listen', 'meaning', 'reverse', 'listen', 'meaning'] as Kind[])[i]; later.push(choice(k === 'listen' && (!w.hasAudio || !listenOk) ? 'reverse' : k as ChoiceKind, w, all, d.duaPool)) })
  // keep it a session, not a marathon
  const orders = later.filter(i => i.t === 'order'), rest = later.filter(i => i.t !== 'order')
  const own = [...items, ...shuffle([...shuffle(orders).slice(0, lite ? 2 : crowns ? 6 : 4), ...rest]).slice(0, lite ? 5 : 14)]
  if (lite) return own
  return sprinkle(own, await reviewItems(d, s, reviewWords(d, s, all.map(w => w.id), 3)))
}
