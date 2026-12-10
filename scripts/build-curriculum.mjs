// Builds public/data/curriculum.json: ONE course that mixes Quran vocabulary with the prayers, dhikr and daily duas.
// Run after build-duas.mjs (npm run duas && npm run curriculum).
// Word order, simple to hard:
//   1. First nouns: the most frequent plain nouns, pictured ones first
//   2. Little words: the most frequent particles and pronouns
//   3. More nouns
//   4. First verbs
//   5. Everything else by frequency, each word pulling its near-in-rank root siblings along (word families learned together)
// Each unit: 5 lessons of 6 new words; after every 2nd word lesson comes a prayer/dua lesson; a checkpoint ends the unit.
import fs from 'node:fs'

const WORDS = 1200, LESSON = 6, PER_UNIT = 5, PULL = 60, RECYCLE = 2, PHASE = LESSON * PER_UNIT
const words = JSON.parse(fs.readFileSync('public/data/words.json', 'utf8'))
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

const usable = w => w.form && w.en.trim() && !/^[وبلكفتسأ]$/.test(w.lemma)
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
const nounRank = [...top.filter(plainNoun)].sort((a, b) => b.freq * (b.img ? 4 : 1) - a.freq * (a.img ? 4 : 1))
const isLittle = w => !w.root && w.freq >= 20 && w.lemma
const verbs = top.filter(w => w.pos === 'V')

const phases = [
  { title: 'First nouns', ws: take(nounRank, PHASE, true) },
  { title: 'Little words', ws: take(top.filter(isLittle), PHASE) },
  { title: 'More nouns', ws: take(nounRank, PHASE, true) },
  { title: 'First verbs', ws: take(verbs, PHASE, true) },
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
const seen = []
const units = []
const mkUnit = (ws, title) => {
  const no = units.length + 1
  const lessons = []
  chunks(ws, LESSON).forEach((c, j) => {
    const review = []
    for (let k = 0; k < 20 && review.length < RECYCLE && seen.length; k++) {
      const id = seen[Math.floor(rnd() * seen.length)]
      if (!review.includes(id)) review.push(id)
    }
    lessons.push({ id: `c${no}l${j + 1}`, kind: 'lesson', title: `Lesson ${j + 1}`, words: c.map(w => w.id), review })
    if (j % 2 === 1 && duaQueue.length) { const d = duaQueue.shift(); lessons.push({ ...d, words: [], review: [] }) }
  })
  for (const w of ws) seen.push(w.id)
  lessons.push({ id: `c${no}c`, kind: 'checkpoint', title: 'Checkpoint', words: ws.map(w => w.id), review: [] })
  units.push({ id: no, title, lessons })
}
for (const p of phases) mkUnit(p.ws, p.title)
for (const ws of chunks(rest, PHASE)) mkUnit(ws, [...ws].sort((a, b) => b.freq - a.freq).slice(0, 3).map(gloss).join(' · '))
if (duaQueue.length) throw new Error('not every dua lesson was placed')

// invariants
const vocab = units.flatMap(u => u.lessons.filter(l => l.kind === 'lesson'))
const all = vocab.flatMap(l => l.words)
if (new Set(all).size !== all.length) throw new Error('a word appears in two lessons')
const firstLesson = new Map()
vocab.forEach((l, i) => l.words.forEach(id => firstLesson.set(id, i)))
vocab.forEach((l, i) => l.review.forEach(id => { if (!(firstLesson.get(id) < i)) throw new Error(`review word ${id} in ${l.id} is not from an earlier lesson`) }))

fs.writeFileSync('public/data/curriculum.json', JSON.stringify(units))
const total = words.reduce((s, w) => s + w.freq, 0), cov = all.reduce((s, id) => s + words[id - 1].freq, 0)
console.log(`units ${units.length}, lessons ${units.reduce((s, u) => s + u.lessons.length, 0)} (${duaLessons.size} prayer & dua), words ${all.length}, coverage ${(100 * cov / total).toFixed(1)}%`)
for (const u of units.slice(0, 5)) console.log(u.id, u.title, '|', u.lessons.map(l => l.kind === 'lesson' ? l.words.map(id => gloss(words[id - 1])).join(', ') : l.kind === 'dua' ? `[${l.title}]` : '').filter(Boolean).join(' / '))
