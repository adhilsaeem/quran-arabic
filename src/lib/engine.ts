// The learning engine behind Play: one stream of things to learn, and sets of cards built from it.
// Like the exam-prep recommender, each set mixes new ground, what is due for review, and words that need strengthening;
// with a big review backlog it switches to catch-up (fewer new words).
import { bare, loadVerse, type Lesson, type Word } from './data'
import type { Data } from './DataContext'
import { buildGrammar } from './grammar'
import { boxOf, buildDua, buildLesson, byBox, exercise, isGraded, itemWords, match, pick, setListen, shuffle, type Item, type Kind } from './exercises'
import { dueIds, KNOWN_BOX, knownIds, weakIds, type State } from './game'
import { LETTERS_UNIT } from './letters'

/** One thing to learn next: a pair of words (or of forms of words), a prayer/dua, a grammar step, or a letters lesson. */
export type Step =
  | { kind: 'words'; lesson: string; ids: number[] }
  | { kind: 'grammar'; lesson: Lesson }
  | { kind: 'dua'; lesson: Lesson }
  | { kind: 'letters'; lesson: Lesson }

export const SET_SIZE = 14
/** more due words than this and the set brings in fewer new words */
export const BACKLOG = 30

const introduced = (d: Data, s: State, id: number) => !!s.cards[d.canon(id)]

/**
 * The learning stream, in course order (curriculum.json: first nouns, little words, more nouns, first verbs, then by
 * frequency, with a prayer/dua lesson after every second word lesson, short grammar steps, and lessons of other forms
 * of known words once their grammar is taught), skipping what has already been learned.
 * People who can't read Arabic yet start with the letters lessons.
 */
export function* stream(d: Data, s: State): Generator<Step> {
  if (s.settings.readsArabic === false) for (const l of LETTERS_UNIT.lessons) if (!s.lessons[l.id]?.crowns) yield { kind: 'letters', lesson: l }
  for (const u of d.units) for (const l of u.lessons) {
    if (l.kind === 'dua') { if (!s.lessons[l.id]?.crowns) yield { kind: 'dua', lesson: l } }
    else if (l.kind === 'grammar') { if (!s.lessons[l.id]?.crowns) yield { kind: 'grammar', lesson: l } }
    else if (l.kind === 'lesson' || l.kind === 'forms') {
      const fresh = l.words.filter(id => d.byId.has(id) && !introduced(d, s, id))
      for (let i = 0; i < fresh.length; i += 2) yield { kind: 'words', lesson: l.id, ids: fresh.slice(i, i + 2) }
    }
  }
}

/** The next n steps of the stream. */
export function nextSteps(d: Data, s: State, n: number) {
  const out: Step[] = []
  for (const st of stream(d, s)) { out.push(st); if (out.length >= n) break }
  return out
}

/** How many new steps a set takes: two normally, one when reviews have piled up. */
export const newStepsFor = (due: number) => (due > BACKLOG ? 1 : 2)

export interface PlaySet {
  items: Item[]
  /** lessons (duas, letters) this set covers: marked done when the set is passed */
  lessons: string[]
  /** words introduced in this set */
  fresh: number[]
  mode: 'learn' | 'catch-up'
}

/**
 * One set of cards. New steps first get their teaching cards and a quick check; due words (most overdue first) and
 * weak words fill the rest, each with an exercise that gets harder the better the word is known; new words are asked
 * once more near the end. A letters lesson is a set on its own.
 */
export async function buildSet(d: Data, s: State, size = SET_SIZE): Promise<PlaySet> {
  setListen(s)
  const due = dueIds(s).filter(id => d.byId.has(id))
  const mode = due.length > BACKLOG ? 'catch-up' : 'learn'
  let steps = nextSteps(d, s, newStepsFor(due.length))
  // a prayer/dua or a grammar step is a big step: it comes on its own (with reviews), never next to new words
  steps = steps[0]?.kind === 'words' ? steps.filter(x => x.kind === 'words') : steps.slice(0, 1)
  if (steps[0]?.kind === 'letters') return { items: await buildLesson(d, s, steps[0].lesson), lessons: [steps[0].lesson.id], fresh: [], mode }

  const blocks: Item[][] = [], lessons: string[] = [], fresh: Word[] = []
  for (const st of steps) {
    if (st.kind === 'letters') break
    if (st.kind === 'dua') {
      blocks.push(await buildDua(d, s, st.lesson, true)); lessons.push(st.lesson.id)
      continue
    }
    if (st.kind === 'grammar') {
      blocks.push(buildGrammar(d, s, st.lesson)); lessons.push(st.lesson.id)
      continue
    }
    const ws = st.ids.map(id => d.byId.get(id)!).filter(Boolean)
    const near = d.lessonById.get(st.lesson)?.lesson.words.map(id => d.byId.get(id)!).filter(Boolean) ?? ws
    const block: Item[] = []
    ws.forEach(w => block.push({ t: 'word', word: w }))
    for (const [i, w] of ws.entries()) block.push(await exercise(i ? 'easy' : 'meaning', w, near, d.poolFor(w)))
    blocks.push(block); fresh.push(...ws)
  }
  const used = new Set([...fresh.map(w => d.canon(w.id)), ...blocks.flat().flatMap(itemWords).map(d.canon)])
  const graded = blocks.flat().filter(isGraded).length

  // reviews: due first, then weak words, so a set is never empty once something is learned
  const room = Math.max(4, size - graded - fresh.length)
  const revIds = [...due, ...weakIds(s).filter(id => d.byId.has(id) && (s.cards[id]?.box ?? 0) <= 2)].filter(id => !used.has(id))
  const rev: Item[] = []
  for (const id of [...new Set(revIds)].slice(0, room)) {
    const w = d.byId.get(id)!
    const it = await exercise(pick(byBox(boxOf(d, s, id))), w, [], d.poolFor(w))
    if (it.t === 'choice' || it.t === 'build' || it.t === 'type') it.rv = true
    rev.push(it)
  }

  // new words once more, a little harder, near the end
  const again: Item[] = []
  for (const w of shuffle(fresh)) again.push(await exercise(pick<Kind>(['reverse', 'listen', 'gap']), w, fresh, d.poolFor(w)))

  // a matching round when there are enough different words (a dua block has its own)
  const pairWords = [...fresh, ...rev.flatMap(itemWords).map(id => d.byId.get(id)!).filter(Boolean)].filter(w => w.pos !== 'D' && bare(w.form).length > 1)
  const m = !lessons.length && pairWords.length >= 4 ? match(pairWords) : null
  const items = interleave(blocks, rev, again, m)
  const ayah = await ayahCard(d, s, [...fresh, ...rev.flatMap(itemWords).map(id => d.byId.get(id)!)].filter(Boolean))
  if (ayah) items.push(ayah)
  return { items: spread(items), lessons, fresh: fresh.map(w => w.id), mode }
}

/** Teaching blocks spaced out with reviews in between, then the second look at new words, then the rest. */
function interleave(blocks: Item[][], rev: Item[], again: Item[], m: Item | null) {
  const out: Item[] = []
  const r = [...rev]
  const lead = blocks.length ? 1 : 0
  out.push(...r.splice(0, lead))
  for (const b of blocks) { out.push(...b); out.push(...r.splice(0, 3)) }
  const tail = [...(m ? [m] : []), ...r]
  // the re-asks go in the second half, among the remaining reviews
  const off = m ? 1 : 0
  again.forEach((a, k) => tail.splice(Math.min(tail.length, off + Math.round(((k + 1) * (tail.length - off)) / (again.length + 1)) + k), 0, a))
  return [...out, ...tail]
}

/** Avoids asking about the same word twice in a row by swapping with a later card when possible. */
export function spread(items: Item[]): Item[] {
  const out = [...items]
  const ws = (i: Item) => new Set(i.t === 'word' ? [i.word.id] : itemWords(i))
  for (let i = 1; i < out.length; i++) {
    const prev = ws(out[i - 1]), cur = ws(out[i])
    if (out[i - 1].t === 'word' || !isGraded(out[i])) continue // a teaching card is meant to be followed by its check
    if (![...cur].some(id => prev.has(id))) continue
    const j = out.findIndex((x, k) => k > i && isGraded(x) && ![...ws(x)].some(id => prev.has(id)))
    if (j > 0) [out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

/** "You can read this": a short verse with one of the set's words where the learner already knows some of the words. */
async function ayahCard(d: Data, s: State, ws: Word[]): Promise<Item | null> {
  const knows = (id: number) => (s.cards[d.canon(id)]?.box ?? 0) >= KNOWN_BOX
  let best: { ref: string; v: Awaited<ReturnType<typeof loadVerse>>; k: number; r: number } | null = null
  for (const w of shuffle(ws.filter(w => w.ex.length)).slice(0, 4)) {
    for (const ref of w.ex.slice(0, 3)) {
      try {
        const v = await loadVerse(ref)
        if (!v || v.w.length < 3 || v.w.length > 12) continue
        const k = v.w.filter(x => x[1] > 0 && knows(x[1])).length, r = k / v.w.length
        if (k >= 2 && (!best || r > best.r)) best = { ref, v, k, r }
      } catch { return null }
    }
  }
  if (!best?.v) return null
  return { t: 'ayah', ref: best.ref, en: best.v.t, known: best.k, words: best.v.w.map(x => ({ ar: x[0], known: x[1] > 0 && knows(x[1]) })) }
}

// ---- levels: by words learned, so a level means "this much Arabic"
export const LEVEL_WORDS = [0, 10, 25, 45, 70, 100, 140, 190, 250, 320, 400, 500, 620, 760, 920, 1100]
const TIER = (l: number) => l <= 3 ? 'Beginner' : l <= 6 ? 'Elementary' : l <= 10 ? 'Intermediate' : 'Advanced'
/** words needed to reach level l: the table, then every 200 words */
const reach = (l: number) => l <= LEVEL_WORDS.length ? LEVEL_WORDS[l - 1] : LEVEL_WORDS[LEVEL_WORDS.length - 1] + 200 * (l - LEVEL_WORDS.length)
export function levelOf(words: number) {
  let l = 1
  while (words >= reach(l + 1)) l++
  const a = reach(l), b = reach(l + 1)
  return { level: l, name: TIER(l), words, into: words - a, need: b - a, next: b }
}
export const levelInfo = (s: State) => levelOf(knownIds(s).length)
