// The learning engine behind Play: one stream of things to learn, and sets of cards built from it.
// Like the exam-prep recommender, each set mixes new ground, what is due for review, and words that need strengthening;
// with a big review backlog it switches to catch-up (fewer new words).
import { bare, gloss, lessonReady, loadHadith, loadVerse, noteOf, senseGloss, senseNote, translit, type Hadith, type Lesson, type Word } from './data'
import type { Data } from './DataContext'
import { buildGrammar, grammarById, grammarOfCat } from './grammar'
import { boxOf, buildDua, buildLesson, byBox, exercise, familyCheck, hadithGap, isGraded, verseBit, itemWords, match, pick, senseCheck, setListen, shuffle, type CompareRow, type Item, type Kind } from './exercises'
import { DAY, dayKey, dueIds, KNOWN_BOX, knownIds, PACE, paceOf, weakIds, type State } from './game'
import { lt, t, tk } from './i18n'
import { LETTERS_UNIT } from './letters'

/** One thing to learn next: a pair of words (or of forms of words), a prayer/dua, a grammar step, or a letters lesson. */
export type Step =
  | { kind: 'words'; lesson: string; ids: number[] }
  | { kind: 'grammar'; lesson: Lesson }
  | { kind: 'dua'; lesson: Lesson }
  | { kind: 'letters'; lesson: Lesson }

/** A word and its forms are one family to the learner: وَٱللَّه and بِٱللَّه feel like ٱللَّه again. */
const familyOf = (d: Data, id: number) => d.canon(d.byId.get(id)?.of ?? id)
/** how often one family may be asked in a set (its teaching cards not counted) */
const FAMILY_MAX = 3

const introduced = (d: Data, s: State, id: number) => !!s.cards[d.canon(id)]

/**
 * The learning stream, in course order (curriculum.json: first nouns, little words, more nouns, first verbs, then by
 * frequency, with a prayer/dua lesson after every second word lesson, short grammar steps, and lessons of other forms
 * of known words once their grammar is taught), skipping what has already been learned.
 * People who can't read Arabic yet start with the letters lessons.
 * After a placement check the stream starts at the unit it found; every third set goes to what is left of the units
 * before it (their prayers, grammar and word forms), so nothing is lost and new words don't wait for all of it.
 */
export function* stream(d: Data, s: State): Generator<Step> {
  if (s.settings.readsArabic === false) for (const l of LETTERS_UNIT.lessons) if (!s.lessons[l.id]?.crowns) yield { kind: 'letters', lesson: l }
  const at = s.startUnit ?? 0, before = d.units.slice(0, at), from = d.units.slice(at)
  for (const u of s.stats.sessions % 3 === 2 ? [...before, ...from] : [...from, ...before]) for (const l of u.lessons) {
    if (l.kind === 'dua') { if (!s.lessons[l.id]?.crowns) yield { kind: 'dua', lesson: l } }
    else if (l.kind === 'grammar') { if (!s.lessons[l.id]?.crowns) yield { kind: 'grammar', lesson: l } }
    else if (l.kind === 'lesson') yield* wordSteps(d, s, l)
    else if (l.kind === 'forms') {
      // a few forms of one word at a time
      const fresh = l.words.filter(id => d.byId.has(id) && !introduced(d, s, id))
      const bases = [...new Set(fresh.map(id => d.byId.get(id)!.of))]
      for (const b of bases) yield { kind: 'words', lesson: l.id, ids: fresh.filter(id => d.byId.get(id)!.of === b) }
    }
  }
}

/**
 * A word lesson in steps: each word with its family (the forms taught with it), look-alikes (مَا what / مَا not) in
 * the same step; a lone word with a small family is paired with the next one.
 */
function* wordSteps(d: Data, s: State, l: Lesson): Generator<Step> {
  const ws = l.words.filter(id => d.byId.has(id))
  const famOf = (id: number) => (l.fam?.[id] ?? []).filter(f => d.byId.has(f) && !introduced(d, s, f))
  const todo = (id: number) => !introduced(d, s, id) || famOf(id).length > 0
  const done = new Set<number>()
  const alikeIn = (id: number) => (d.byId.get(id)!.alike ?? []).filter(a => ws.includes(a) && !done.has(a) && todo(a))
  for (const id of ws) {
    if (done.has(id) || !todo(id)) continue
    const grp = [id, ...alikeIn(id)]
    grp.forEach(x => done.add(x))
    if (grp.length === 1) {
      const nx = ws.find(x => !done.has(x) && todo(x) && !alikeIn(x).length)
      if (nx && famOf(id).length + famOf(nx).length <= 2) { grp.push(nx); done.add(nx) }
    }
    const ids = grp.flatMap(x => [...(introduced(d, s, x) ? [] : [x]), ...famOf(x)])
    if (ids.length) yield { kind: 'words', lesson: l.id, ids }
  }
}

/** The next n steps of the stream. */
export function nextSteps(d: Data, s: State, n: number) {
  const out: Step[] = []
  for (const st of stream(d, s)) { out.push(st); if (out.length >= n) break }
  return out
}

/**
 * The new steps of the next set. A prayer/dua, grammar or letters step is a big step: it comes on its own (with
 * reviews). Word steps are added up to the learner's pace (src/lib/game.ts), a little over where a family has to stay
 * whole (and never a set of one word at Normal or faster); only one when reviews have piled up, and none every other set while the pile is twice that.
 */
export function planSteps(d: Data, s: State, due = dueIds(s).filter(id => d.byId.has(id)).length): Step[] {
  const pace = paceOf(s), out: Step[] = []
  let n = 0
  if (due > 2 * pace.backlog && s.stats.sessions % 2) return out
  for (const st of stream(d, s)) {
    if (!out.length) out.push(st)
    else if (st.kind === 'words' && (n + st.ids.length <= pace.words + 1 || n * 2 < pace.words)) out.push(st)
    else break
    if (st.kind !== 'words' || due > pace.backlog) break
    n += st.ids.length
    if (n >= pace.words) break
  }
  return out
}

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
export async function buildSet(d: Data, s: State): Promise<PlaySet> {
  await lessonReady()
  setListen(s)
  const due = dueIds(s).filter(id => d.byId.has(id))
  const { size, backlog } = paceOf(s)
  const mode = due.length > backlog ? 'catch-up' : 'learn'
  const steps = planSteps(d, s, due.length)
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
    blocks.push(await wordBlock(d, s, ws, st.lesson, lessons)); fresh.push(...ws)
  }
  const fam = (id: number) => familyOf(d, id)
  // how often each family is asked in this set so far; reviews leave out the families it teaches
  const asks = new Map<number, number>()
  const count = (i: Item) => { if (isGraded(i)) for (const f of new Set(itemWords(i).map(fam))) asks.set(f, (asks.get(f) ?? 0) + 1) }
  blocks.flat().forEach(count)
  const used = new Set([...fresh.map(w => fam(w.id)), ...asks.keys()])
  const graded = blocks.flat().filter(isGraded).length

  // reviews: due first, then weak words not seen for half a day (longest ago first, so it isn't the same few every
  // set), one per family. With nothing new and nothing due, the words seen longest ago, so a set is never empty
  // (catch-up is for the backlog: always at least 8 of them, however big the new step)
  const room = Math.max(mode === 'catch-up' ? 8 : 4, size - graded - fresh.length)
  const seenLast = (a: number, b: number) => s.cards[a].last - s.cards[b].last
  const rested = weakIds(s).filter(id => d.byId.has(id) && s.cards[id].box <= 2 && s.cards[id].last < Date.now() - DAY / 2).sort(seenLast)
  const revIds: number[] = []
  const take = (ids: number[]) => { for (const id of ids) if (revIds.length < room && !used.has(fam(id))) { used.add(fam(id)); revIds.push(id) } }
  take(due); take(rested)
  if (!blocks.length && !revIds.length) take(weakIds(s).filter(id => d.byId.has(id)).sort(seenLast))
  const rev: Item[] = []
  for (const id of revIds) {
    const w = d.byId.get(id)!
    const it = await exercise(pick(byBox(boxOf(d, s, id))), w, [], d.poolFor(w))
    if (it.t === 'choice' || it.t === 'build' || it.t === 'type') it.rv = true
    rev.push(it); count(it)
  }

  // new words once more, a little harder, near the end: one of each family, if it hasn't been asked enough
  // (a big set asks half of them; the matching round takes the others)
  const again: Item[] = []
  const met = new Set<number>()
  const order = shuffle(fresh).filter(w => { const f = fam(w.id), ok = !met.has(f) && (asks.get(f) ?? 0) < FAMILY_MAX; if (ok) met.add(f); return ok }), asked = order.length >= PACE[3].words - 1 ? Math.ceil(order.length / 2) : order.length
  for (const w of order.slice(0, asked)) { const it = await exercise(pick<Kind>(['reverse', 'listen', 'gap']), w, fresh, d.poolFor(w)); again.push(it); count(it) }

  // a matching round when there are enough different words (a dua block has its own)
  const pairWords = [...order.slice(asked), ...order.slice(0, asked), ...rev.flatMap(itemWords).map(id => d.byId.get(id)!).filter(Boolean)].filter(w => w.pos !== 'D' && bare(w.form).length > 1 && (asks.get(fam(w.id)) ?? 0) < FAMILY_MAX)
  const m = !lessons.length && pairWords.length >= 4 ? match(asked < order.length ? pairWords.slice(0, 6) : pairWords) : null
  const items = interleave(blocks, rev, again, m)
  const setWords = [...fresh, ...rev.flatMap(itemWords).map(id => d.byId.get(id)!)].filter(Boolean)
  const ayah = await ayahCard(d, s, setWords)
  // a hadith whose words are known: every other set it is the closing card, otherwise a "Complete the hadith" check
  const had = await hadithFor(d, s, setWords)
  if (had && (s.stats.sessions % 2 === 1 || !ayah)) items.push(hadithCard(d, s, had))
  else {
    // the word as the line writes it: the word itself or one of its forms the learner has met
    const asWritten = (x: [string, number, ...unknown[]]) => [d.byId.get(x[1])!, ...(d.formsOf.get(x[1]) ?? []).filter(f => s.cards[f.id])].find(w => w && bare(w.form) === bare(x[0]))
    const inSet = new Set(setWords.map(w => d.canon(w.id)))
    const gw = had && shuffle(had.w.filter(x => x[1] > 0 && bare(x[0]).length > 2)).sort((a, b) => +inSet.has(d.canon(b[1])) - +inSet.has(d.canon(a[1]))).map(asWritten).find(Boolean)
    const g = had && gw ? hadithGap(had, gw, setWords, d.poolFor(gw)) : null
    if (g) items.push(g)
    if (ayah) items.push(ayah)
  }
  return { items: spread(items, fam), lessons, fresh: fresh.map(w => w.id), mode }
}

/**
 * New words with their families, taught together:
 *  1. the grammar a word or form needs, if not met yet: its rule cards, right before it (and the rule counts as done
 *     when the set is passed);
 *  2. the word, then its forms (وَ "and" + ٱلْ "the" + يَوْم "day" on each form card);
 *  3. look-alikes (مَا what / مَا not) or a word's different meanings side by side, with a "what does it mean in this
 *     verse?" check;
 *  4. a quick check on each: the word's meaning; for a form, its meaning among its family.
 */
async function wordBlock(d: Data, s: State, ws: Word[], lessonId: string, lessons: string[]): Promise<Item[]> {
  const near = d.lessonById.get(lessonId)?.lesson.words.map(id => d.byId.get(id)!).filter(Boolean) ?? ws
  const block: Item[] = [], checks: Item[] = []
  const soft = d.lessonById.get(lessonId)?.lesson.soft
  for (const w of ws) {
    for (const c of w.cats ?? w.need ?? []) {
      const g = grammarOfCat.get(c)
      if (!g || s.lessons[g.id]?.crowns || lessons.includes(g.id)) continue
      lessons.push(g.id)
      block.push(...g.rules.map((_, n) => ({ t: 'rule' as const, grammar: g, n })))
    }
    // a step that explains without blocking (iḍāfa, negation, verb patterns): before the first word it explains
    const sg = soft && w.gram?.length ? grammarById.get(soft) : undefined
    if (sg && w.gram!.includes(sg.cat) && !s.lessons[sg.id]?.crowns && !lessons.includes(sg.id)) {
      lessons.push(sg.id)
      block.push(...sg.rules.map((_, n) => ({ t: 'rule' as const, grammar: sg, n })))
    }
    block.push({ t: 'word', word: w })
  }
  // side by side: look-alikes among these words (or already known), and words with several meanings
  const shown = new Set<number>(), sameShown = new Set<number>()
  // a "what does it mean in this verse?" check takes the place of the word's own quick check, one per family
  const sensed = new Set<number>()
  const addCheck = (chk: Item | null) => { const id = chk && itemWords(chk)[0]; if (!chk || !id || sensed.has(familyOf(d, id))) return; sensed.add(familyOf(d, id)); checked.add(id); checks.push(chk) }
  const checked = new Set<number>()
  for (const w of ws.filter(w => !w.of)) {
    const mates = (w.alike ?? []).map(id => d.byId.get(id)!).filter(m => m && (ws.includes(m) || introduced(d, s, m.id)) && !shown.has(m.id))
    if (mates.length && !shown.has(w.id)) {
      const grp = [w, ...mates]; grp.forEach(m => shown.add(m.id))
      const rows: CompareRow[] = await Promise.all(grp.map(async m => ({ ar: m.form, tr: translit(m), en: () => gloss(m), wid: m.id,
        ...(m.ex[0] ? { ctx: await verseBit(m.ex[0], t => t[1] === m.id), at: m.ex[0] } : {}) })))
      block.push({ t: 'compare', title: lt('Same letters, different words'), sub: lt('Look at the vowel marks, and at the verse around it.'), rows })
      const k = Math.floor(Math.random() * grp.length)
      addCheck(await senseCheck(grp[k], rows, k))
    }
    // the same meaning in other words: إِذَا / إِذْ / لَمَّا "when", each with when it is used
    const kin = (w.same ?? []).map(id => d.byId.get(id)!).filter(m => m && !sameShown.has(m.id) && (ws.includes(m) || introduced(d, s, m.id)))
    if (kin.length && !sameShown.has(w.id)) {
      const grp = [w, ...kin.sort((a, b) => b.freq - a.freq).slice(0, 2)]; grp.forEach(m => sameShown.add(m.id))
      const rows: CompareRow[] = grp.map(m => ({ ar: m.form, tr: translit(m), en: () => gloss(m), ...(m.note ? { note: () => noteOf(m)! } : {}), wid: m.id }))
      block.push({ t: 'compare', title: lt('Same meaning, different words'), sub: lt('Each one has its own use.'), rows })
      const k = Math.floor(Math.random() * grp.length)
      addCheck(await senseCheck(grp[k], rows, k))
    }
    if (w.senses?.length) {
      const rows: CompareRow[] = await Promise.all(w.senses.map(async (x, k) => ({ ar: x.f, en: () => senseGloss(w, k), ...(x.note ? { note: () => senseNote(w, k)! } : {}), ref: x.ref,
        ctx: await verseBit(x.ref, t => t[1] === w.id && bare(t[0]) === bare(x.f)) })))
      block.push({ t: 'compare', title: lt('One word, different meanings'), sub: lt('The verse tells you which one is meant.'), rows })
      addCheck(await senseCheck(w, rows, Math.floor(Math.random() * rows.length)))
    }
  }
  for (const [i, w] of ws.entries()) {
    if (checked.has(w.id)) continue
    if (w.of) {
      const family = [d.byId.get(w.of)!, ...(d.formsOf.get(w.of) ?? []).filter(f => ws.includes(f) || introduced(d, s, f.id))].filter(Boolean)
      block.push(familyCheck(w, family, d.poolFor(w)))
    } else block.push(await exercise(i ? 'easy' : 'meaning', w, near, d.poolFor(w)))
  }
  return [...block, ...checks]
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

/** Keeps questions about the same word (or family, by `fam`) at least two cards apart by swapping with a later question
 *  when possible; a question never comes before the card that teaches its word. */
export function spread(items: Item[], fam: (id: number) => number = id => id): Item[] {
  const out = [...items]
  const ws = (i: Item) => new Set((i.t === 'word' ? [i.word.id] : itemWords(i)).map(fam))
  const near = (i: number, x: Item) => { const c = ws(x); return [1, 2].some(k => i >= k && isGraded(out[i - k]) && [...ws(out[i - k])].some(id => c.has(id))) }
  const taughtAt = (x: Item) => Math.max(-1, ...itemWords(x).map(id => out.findIndex(y => y.t === 'word' && y.word.id === id)))
  for (let i = 1; i < out.length; i++) {
    if (!isGraded(out[i]) || !near(i, out[i])) continue
    const j = out.findIndex((x, k) => k > i && isGraded(x) && taughtAt(x) < i && !near(i, x))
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
  return { t: 'ayah', ref: best.ref, en: best.v.t, known: best.k, words: best.v.w.map(x => ({ ar: x[0], known: x[1] > 0 && knows(x[1]) })), toks: best.v.w }
}

/** Home's verse of the day: a short verse (3–10 words) with as many words the learner knows as possible,
 *  the same all day (seeded by the date); al-Fātiḥa 1:2 until a few words are known. */
export async function verseOfDay(d: Data, s: State, day = dayKey(Date.now())) {
  const knows = (id: number) => id > 0 && (s.cards[d.canon(id)]?.box ?? 0) >= KNOWN_BOX
  let seed = 0
  for (const ch of day) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32 }
  const ws = knownIds(s).map(id => d.byId.get(id)).filter((w): w is Word => !!w && w.ex.length > 0)
    .map(w => [rnd(), w] as const).sort((a, b) => a[0] - b[0]).map(x => x[1])
  const chapters = new Set<number>()
  let best: { ref: string; v: NonNullable<Awaited<ReturnType<typeof loadVerse>>>; k: number; r: number } | null = null
  for (const w of ws.slice(0, 12)) {
    for (const ref of w.ex.slice(0, 3)) {
      const c = +ref.split(':')[0]
      if (!chapters.has(c) && chapters.size >= 4) continue
      chapters.add(c)
      try {
        const v = await loadVerse(ref)
        if (!v || v.w.length < 3 || v.w.length > 10) continue
        const k = v.w.filter(x => knows(x[1])).length, r = k / v.w.length
        if (k >= 2 && (!best || r > best.r || (r === best.r && k > best.k))) best = { ref, v, k, r }
      } catch { /* offline: try the next */ }
    }
  }
  if (!best) {
    const v = await loadVerse('1:2').catch(() => null)
    if (!v) return null
    best = { ref: '1:2', v, k: v.w.filter(x => knows(x[1])).length, r: 0 }
  }
  return { ref: best.ref, en: best.v.t, words: best.v.w, known: best.k, isKnown: (id: number) => knows(id) }
}

/** A hadith line (an-Nawawī's Forty) with at least one word of this set, 80% of its linked words known; rotates by set. */
async function hadithFor(d: Data, s: State, ws: Word[]): Promise<Hadith | null> {
  let hs: Hadith[]
  try { hs = await loadHadith() } catch { return null }
  const knows = (id: number) => (s.cards[d.canon(id)]?.box ?? 0) >= KNOWN_BOX
  const inSet = new Set(ws.map(w => d.canon(w.id)))
  const ok = hs.filter(h => {
    const ids = h.w.filter(x => x[1] > 0 && d.byId.has(x[1])).map(x => d.canon(x[1]))
    const k = ids.filter(knows).length
    return ids.length >= 2 && k >= 2 && k >= 0.8 * ids.length && ids.some(id => inSet.has(id))
  })
  return ok.length ? ok[s.stats.sessions % ok.length] : null
}
function hadithCard(d: Data, s: State, h: Hadith): Item {
  const knows = (id: number) => id > 0 && (s.cards[d.canon(id)]?.box ?? 0) >= KNOWN_BOX
  const words = h.w.map(x => ({ ar: x[0], known: knows(x[1]) }))
  return { t: 'ayah', ref: `h:${h.n}`, en: h.en, known: words.filter(w => w.known).length, words, toks: h.w, hadith: { n: h.n, src: h.src } }
}

// ---- levels: by words learned, so a level means "this much Arabic"
export const LEVEL_WORDS = [0, 10, 25, 45, 70, 100, 140, 190, 250, 320, 400, 500, 620, 760, 920, 1100]
const TIER = (l: number) => l <= 3 ? tk('Beginner') : l <= 6 ? tk('Elementary') : l <= 10 ? tk('Intermediate') : tk('Advanced')
/** words needed to reach level l: the table, then every 200 words */
const reach = (l: number) => l <= LEVEL_WORDS.length ? LEVEL_WORDS[l - 1] : LEVEL_WORDS[LEVEL_WORDS.length - 1] + 200 * (l - LEVEL_WORDS.length)
export function levelOf(words: number) {
  let l = 1
  while (words >= reach(l + 1)) l++
  const a = reach(l), b = reach(l + 1)
  return { level: l, name: t(TIER(l)), words, into: words - a, need: b - a, next: b }
}
export const levelInfo = (s: State) => levelOf(knownIds(s).length)
