// Builds public/data/curriculum.json from public/data/words.json (run: npm run curriculum).
// - Unit 1: the most frequent "little words" (particles, pronouns) that have no root.
// - Then every word by frequency, but each word pulls its near-in-rank root siblings along with it,
//   so words from one root family are learned together.
// - 5 lessons of 6 new words per unit, 2 recycled earlier words per lesson, and a checkpoint per unit.
import fs from 'node:fs'

const WORDS = 1200, LESSON = 6, PER_UNIT = 5, PULL = 60, RECYCLE = 2
const words = JSON.parse(fs.readFileSync('public/data/words.json', 'utf8'))

const gloss = w => {
  let s = w.en.replace(/\([^)]*\)/g, '').replace(/\s+/g, ' ').trim()
  if (!s) s = w.en.replace(/[()]/g, '').trim()
  // same casing rule as gloss() in src/lib/data.ts
  return w.pos === 'PN' || /^(Allah|Lord|I)\b/.test(s) ? s : s.charAt(0).toLowerCase() + s.slice(1)
}
// deterministic PRNG so the curriculum is stable between runs
let seed = 7
const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31)

const isLittle = w => !w.root && w.freq >= 20 && w.lemma && !/^[وبلكفتسأ]$/.test(w.lemma)
const usable = w => w.form && w.en.trim() && !/^[وبلكفتسأ]$/.test(w.lemma)
const top = words.filter(usable).slice(0, WORDS)
const little = top.filter(isLittle).slice(0, LESSON * PER_UNIT)
const placed = new Set(little.map(w => w.id))

const rank = new Map(top.map((w, i) => [w.id, i]))
const byRoot = new Map()
for (const w of top) if (w.root) (byRoot.get(w.root) ?? byRoot.set(w.root, []).get(w.root)).push(w)

const order = []
for (const w of top) {
  if (placed.has(w.id)) continue
  placed.add(w.id); order.push(w)
  if (!w.root) continue
  const sibs = byRoot.get(w.root).filter(s => !placed.has(s.id) && rank.get(s.id) < rank.get(w.id) + PULL).slice(0, 2)
  for (const s of sibs) { placed.add(s.id); order.push(s) }
}

const chunks = (a, n) => Array.from({ length: Math.ceil(a.length / n) }, (_, i) => a.slice(i * n, i * n + n))
const seen = []
const mkUnit = (ws, i, title) => {
  const lessons = chunks(ws, LESSON).map((c, j) => {
    const review = []
    for (let k = 0; k < 20 && review.length < RECYCLE && seen.length; k++) {
      const id = seen[Math.floor(rnd() * seen.length)]
      if (!review.includes(id)) review.push(id)
    }
    const l = { id: `u${i}l${j + 1}`, kind: 'lesson', title: `Lesson ${j + 1}`, words: c.map(w => w.id), review }
    return l
  })
  for (const w of ws) seen.push(w.id)
  lessons.push({ id: `u${i}c`, kind: 'checkpoint', title: 'Checkpoint', words: ws.map(w => w.id), review: [] })
  return { id: i, title, lessons }
}

const units = [mkUnit(little, 1, 'Little words of the Quran')]
chunks(order, LESSON * PER_UNIT).forEach((ws, i) => {
  const title = [...ws].sort((a, b) => b.freq - a.freq).slice(0, 3).map(gloss).join(' · ')
  units.push(mkUnit(ws, i + 2, title))
})

// invariants
const all = units.flatMap(u => u.lessons.filter(l => l.kind === 'lesson').flatMap(l => l.words))
if (new Set(all).size !== all.length) throw new Error('a word appears in two lessons')
const firstLesson = new Map()
units.flatMap(u => u.lessons).filter(l => l.kind === 'lesson').forEach((l, i) => l.words.forEach(id => firstLesson.set(id, i)))
units.flatMap(u => u.lessons).filter(l => l.kind === 'lesson').forEach((l, i) => l.review.forEach(id => {
  if (!(firstLesson.get(id) < i)) throw new Error(`review word ${id} in ${l.id} is not from an earlier lesson`)
}))

fs.writeFileSync('public/data/curriculum.json', JSON.stringify(units))
const total = words.reduce((s, w) => s + w.freq, 0), cov = all.reduce((s, id) => s + words[id - 1].freq, 0)
console.log(`units ${units.length}, lessons ${units.reduce((s, u) => s + u.lessons.length, 0)}, words ${all.length}, coverage ${(100 * cov / total).toFixed(1)}%`)
