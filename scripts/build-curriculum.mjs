// Builds public/data/curriculum.json: ONE course that mixes Quran vocabulary with the prayers, dhikr and daily duas.
// Run after build-duas.mjs (npm run duas && npm run curriculum).
// Word order, simple to hard:
//   1. First nouns: the most frequent plain nouns, pictured ones first
//   2. Little words: the most frequent particles and pronouns
//   3. More nouns
//   4. First verbs
//   5. Everything else by frequency, each word pulling its near-in-rank root siblings along (word families learned together)
// Every word is taught in its basic form first (build-forms.mjs): a word only recited with grammar the learner hasn't met
// yet (ٱلنَّاس needs "the" and plurals) waits until those grammar steps are done.
// Grammar comes as short steps (GRAMMAR below, content in src/lib/grammar.ts) at fixed points; after each one, the forms of
// words already learned that it unlocks (أَيَّام "days" after plurals) are queued, and a forms lesson of 6 comes after every
// 2nd word lesson while there are any, most frequent first.
// Each unit: 5 lessons of 6 new words; after every 2nd word lesson comes a prayer/dua lesson; a checkpoint ends the unit.
// Run after build-forms.mjs and build-duas.mjs (npm run forms && npm run duas && npm run curriculum).
import fs from 'node:fs'

const WORDS = 1200, LESSON = 6, PER_UNIT = 5, PULL = 60, RECYCLE = 2, PHASE = LESSON * PER_UNIT
const words = JSON.parse(fs.readFileSync('public/data/words.json', 'utf8'))
const forms = JSON.parse(fs.readFileSync('public/data/forms.json', 'utf8'))
const wordById = new Map(words.map(w => [w.id, w]))

// grammar steps: [lesson id, grammar category, title, after this many word lessons]
const GRAMMAR = [
  ['g-the', 'def', 'The: al-', 2],
  ['g-and', 'and', 'And: wa-, fa-', 10],
  ['g-prep', 'prep', 'With, for, like: bi-, li-, ka-', 11],
  ['g-plural', 'pl', 'More than one: plurals', 15],
  ['g-pron', 'pron', 'My, your, his: endings', 17],
  ['g-past', 'past', 'I did, they did', 20],
  ['g-fem', 'fem', 'She, her: feminine forms', 22],
  ['g-dual', 'du', 'Two of them', 23],
  ['g-pres', 'pres', 'He does: the present', 25],
  ['g-cmd', 'cmd', 'Do! Commands', 28],
  ['g-pass', 'pass', 'It was done: the passive', 32],
]
const duaData = JSON.parse(fs.readFileSync('public/data/duas.json', 'utf8'))

const gloss = w => {
  let s = w.en.replace(/\([^)]*\)/g, '').replace(/\s+/g, ' ').trim()
  if (!s) s = w.en.replace(/[()]/g, '').trim()
  // same casing rule as gloss() in src/lib/data.ts
  return w.pos === 'PN' || /^(Allah|Lord|I)\b/.test(s) ? s : s.charAt(0).toLowerCase() + s.slice(1)
}
// deterministic PRNG so the course is stable between runs
let seed = 7
const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31)

const CATS = new Set(GRAMMAR.map(g => g[1]))
// a feminine word paired with its masculine one (مُؤْمِنَة → مُؤْمِن, see build-forms.mjs) comes as a form of it,
// when that word has forms (the first 1,600)
const FORM_WORDS = new Set(words.slice(0, 1600).map(w => w.id))
const usable = w => !(w.femOf && FORM_WORDS.has(w.femOf)) && w.form && w.en.trim() && !/^[وبلكفتسأ]$/.test(w.lemma) && (w.need ?? []).every(c => CATS.has(c))
const needs = w => w.need ?? []
const top = words.filter(usable).slice(0, WORDS)
const placed = new Set()
const take = (cands, n, oneMeaning = false) => {
  const out = [], seenM = new Set()
  for (const w of cands) {
    if (out.length >= n) break
    if (placed.has(w.id) || (oneMeaning && seenM.has(meaning(w)))) continue
    placed.add(w.id); out.push(w); seenM.add(meaning(w))
  }
  return out
}

// nouns a beginner can picture: no adverb-like nouns ("before", "every"), and one word per meaning ("a people" / "the people")
const NOT_NOUNY = /^(before|after|not|what|whom|besides|between|under|like|every|all|anyone|other|others|most|many|better|true|near|a little|another|same|one|two|three|four|seven|thousand)$/
const meaning = w => gloss(w).replace(/^(a|an|the) /, '').replace(/s$/, '')
const plainNoun = w => ((w.pos === 'N' && !w.sub) || w.pos === 'PN') && w.root && !NOT_NOUNY.test(gloss(w).replace(/^(a|an|the) /, ''))
// pictured nouns are easier to learn first: they count as 4× as frequent
// and a basic form with its own recitation (no grammar needed) comes first
const nounRank = [...top.filter(plainNoun)].sort((a, b) => b.freq * (b.img ? 4 : 1) * (needs(b).length ? 0.2 : 1) - a.freq * (a.img ? 4 : 1) * (needs(a).length ? 0.2 : 1))
const bare = w => !needs(w).length
const isLittle = w => !w.root && w.freq >= 20 && w.lemma
const verbs = top.filter(w => w.pos === 'V')

const phases = [
  { title: 'First nouns', ws: take(nounRank.filter(bare), PHASE, true) },
  { title: 'Little words', ws: take(top.filter(w => isLittle(w) && bare(w)), PHASE) },
  { title: 'More nouns', ws: take(nounRank.filter(w => needs(w).every(c => c === 'def')), PHASE, true) },
  { title: 'First verbs', ws: take(verbs.filter(bare), PHASE, true) },
]

// the rest: by frequency, with root families together
const rank = new Map(top.map((w, i) => [w.id, i]))
const byRoot = new Map()
for (const w of top) if (w.root) (byRoot.get(w.root) ?? byRoot.set(w.root, []).get(w.root)).push(w)
const rest = []
for (const w of top) {
  if (placed.has(w.id)) continue
  placed.add(w.id); rest.push(w)
  if (!w.root) continue
  const sibs = byRoot.get(w.root).filter(s => !placed.has(s.id) && rank.get(s.id) < rank.get(w.id) + PULL).slice(0, 2)
  for (const s of sibs) { placed.add(s.id); rest.push(s) }
}

// prayer & dua lessons (ids d1… from build-duas.mjs), in teaching order: easy everyday phrases first, then the prayer step by step
const duaLessons = new Map(duaData.units.flatMap(u => u.lessons).map(l => [l.id, l]))
const DUA_ORDER = [17, 1, 2, 3, 4, 5, 6, 7, 8, 18, 9, 10, 19, 11, 12, 20, 13, 14, 15, 16, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31].map(n => 'd' + n)
if (new Set(DUA_ORDER).size !== duaLessons.size || DUA_ORDER.some(id => !duaLessons.has(id))) throw new Error('DUA_ORDER must list every dua lesson once')
const duaQueue = DUA_ORDER.map(id => duaLessons.get(id))

const chunks = (a, n) => Array.from({ length: Math.ceil(a.length / n) }, (_, i) => a.slice(i * n, i * n + n))
// ---- the course, one word lesson at a time
const order = [...phases.flatMap(p => p.ws), ...rest]
const plainPrefix = f => f.cats.every(c => c === 'and' || c === 'prep')
const formsOf = new Map()
for (const f of forms) (formsOf.get(f.of) ?? formsOf.set(f.of, []).get(f.of)).push(f)
const unlocked = new Set(), learned = [], queued = new Set(), seen = [], units = []
let fq = [], wl = 0, fl = 0, unit = null, unitWords = [], justTaught = null
const value = f => f.n * (plainPrefix(f) ? 0.3 : 1)
/** forms of learned words that only need grammar already taught, most useful first */
const enqueue = () => {
  for (const id of learned) for (const f of formsOf.get(id) ?? []) {
    if (!queued.has(f.id) && f.cats.every(c => unlocked.has(c))) { queued.add(f.id); fq.push(f) }
  }
  fq.sort((a, b) => value(b) - value(a))
}
let lastForms = -1
const formsLesson = () => {
  if (!fq.length || lastForms === wl) return
  lastForms = wl
  // right after a grammar step: its own forms first
  const first = justTaught ? fq.filter(f => f.cats.includes(justTaught)).slice(0, LESSON) : []
  const ids = new Set(first.map(f => f.id))
  const pickd = [...first, ...fq.filter(f => !ids.has(f.id)).slice(0, LESSON - first.length)]
  const done = new Set(pickd.map(f => f.id)); fq = fq.filter(f => !done.has(f.id))
  fl++; justTaught = null
  unit.lessons.push({ id: `c${unit.id}f${unit.lessons.filter(l => l.kind === 'forms').length + 1}`, kind: 'forms', title: 'New forms', words: pickd.map(f => f.id), review: [] })
}
const grammarStep = g => {
  unlocked.add(g[1]); justTaught = g[1]
  unit.lessons.push({ id: g[0], kind: 'grammar', title: g[2], g: g[1], words: [], review: [] })
  enqueue(); formsLesson()
}
const closeUnit = () => {
  if (!unit) return
  unit.lessons.push({ id: `c${unit.id}c`, kind: 'checkpoint', title: 'Checkpoint', words: unitWords.map(w => w.id), review: [] })
  unit.title = phases[unit.id - 1]?.title ?? [...unitWords].sort((a, b) => b.freq - a.freq).slice(0, 3).map(gloss).join(' · ')
  units.push(unit)
  for (const w of unitWords) seen.push(w.id)
  unit = null; unitWords = []
}
let pending = [...order]
while (pending.length) {
  if (!unit) unit = { id: units.length + 1, title: '', lessons: [] }
  let ok = pending.filter(w => needs(w).every(c => unlocked.has(c))).slice(0, LESSON)
  if (!ok.length) { // nothing teachable yet: teach the next grammar step early
    const g = GRAMMAR.find(g => !unlocked.has(g[1])); if (!g) throw new Error('words need grammar that is never taught'); grammarStep(g); continue
  }
  const taken = new Set(ok.map(w => w.id)); pending = pending.filter(w => !taken.has(w.id))
  const j = unit.lessons.filter(l => l.kind === 'lesson').length
  const review = []
  for (let k = 0; k < 20 && review.length < RECYCLE && seen.length; k++) {
    const id = seen[Math.floor(rnd() * seen.length)]
    if (!review.includes(id)) review.push(id)
  }
  unit.lessons.push({ id: `c${unit.id}l${j + 1}`, kind: 'lesson', title: `Lesson ${j + 1}`, words: ok.map(w => w.id), review })
  unitWords.push(...ok); learned.push(...ok.map(w => w.id)); wl++
  enqueue()
  for (const g of GRAMMAR) if (g[3] === wl && !unlocked.has(g[1])) grammarStep(g)
  if (j % 2 === 1) {
    if (duaQueue.length) { const d = duaQueue.shift(); unit.lessons.push({ ...d, words: [], review: [] }) }
    formsLesson()
  }
  if (j + 1 === PER_UNIT) closeUnit()
}
closeUnit()
if (duaQueue.length) throw new Error('not every dua lesson was placed')

// invariants
const vocab = units.flatMap(u => u.lessons.filter(l => l.kind === 'lesson'))
const all = vocab.flatMap(l => l.words)
if (new Set(all).size !== all.length) throw new Error('a word appears in two lessons')
const firstLesson = new Map()
vocab.forEach((l, i) => l.words.forEach(id => firstLesson.set(id, i)))
vocab.forEach((l, i) => l.review.forEach(id => { if (!(firstLesson.get(id) < i)) throw new Error(`review word ${id} in ${l.id} is not from an earlier lesson`) }))
// in path order: a word only after the grammar it needs; a form only after its word and its grammar
{
  const taught = new Set(), known = new Set(), formIds = new Set()
  const formById = new Map(forms.map(f => [f.id, f]))
  for (const l of units.flatMap(u => u.lessons)) {
    if (l.kind === 'grammar') taught.add(l.g)
    if (l.kind === 'lesson') for (const id of l.words) {
      const w = wordById.get(id)
      if (!needs(w).every(c => taught.has(c))) throw new Error(`${w.form} comes before the grammar it needs (${w.need})`)
      known.add(id)
    }
    if (l.kind === 'forms') for (const id of l.words) {
      const f = formById.get(id)
      if (!known.has(f.of) || !f.cats.every(c => taught.has(c))) throw new Error(`form ${f.form} comes too early`)
      if (formIds.has(id)) throw new Error(`form ${f.form} twice`); formIds.add(id)
    }
  }
  if (taught.size !== GRAMMAR.length) throw new Error('not every grammar step was placed')
}

fs.writeFileSync('public/data/curriculum.json', JSON.stringify(units))
const total = words.reduce((s, w) => s + w.freq, 0), cov = all.reduce((s, id) => s + wordById.get(id).freq, 0)
const nForms = units.flatMap(u => u.lessons).filter(l => l.kind === 'forms').reduce((s, l) => s + l.words.length, 0)
console.log(`units ${units.length}, lessons ${units.reduce((s, u) => s + u.lessons.length, 0)} (${duaLessons.size} prayer & dua, ${GRAMMAR.length} grammar), words ${all.length}, forms ${nForms} of ${forms.length}, coverage ${(100 * cov / total).toFixed(1)}%`)
const fById = new Map(forms.map(f => [f.id, f]))
for (const u of units.slice(0, 7)) console.log(u.id, u.title, '|', u.lessons.map(l => l.kind === 'lesson' ? l.words.map(id => wordById.get(id).form).join(' ') : l.kind === 'dua' ? `[${l.title}]` : l.kind === 'grammar' ? `<<${l.title}>>` : l.kind === 'forms' ? `{${l.words.map(id => fById.get(id).form).join(' ')}}` : '').filter(Boolean).join(' / '))
