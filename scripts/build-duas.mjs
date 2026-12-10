// Builds public/data/duas.json from scripts/duas-source.mjs (run: npm run duas).
// Each dua word becomes a study word (id 100001+). Where the exact same word, with the same vowels, is recited
// somewhere in the Quran, it gets that recitation clip and a link to the Quran word (so learning it counts there too).
import fs from 'node:fs'
import { CATEGORIES, DUAS, TRACK } from './duas-source.mjs'

import { skel } from './skel.mjs'
const stripPause = s => s.replace(/\s*[ۖۗۚۛۙۘ]\s*$/, '').trim()
const bare = s => s.normalize('NFD').replace(/[ً-ٰٟۖ-ۭـ]/g, '').replace(/[آأإٱ]/g, 'ا').replace(/ى/g, 'ي')
const pad = n => String(n).padStart(3, '0')

// ---- index every Quran word occurrence by spelling key
const verses = {}
const byKey = new Map()
for (let c = 1; c <= 114; c++) {
  verses[c] = JSON.parse(fs.readFileSync(`public/data/verses/${c}.json`, 'utf8'))
  for (const v of verses[c]) v.w.forEach((t, i) => {
    if (t[1] < 1) return
    const k = skel(stripPause(t[0]))
    ;(byKey.get(k) ?? byKey.set(k, []).get(k)).push({ c, v: v.n, p: i + 1, id: t[1] })
  })
}
const clipOf = o => `wbw/${pad(o.c)}_${pad(o.v)}_${pad(o.p)}.mp3`

// ---- study words
const words = [], wordKey = new Map()
let linked = 0
function word(ar, tr, en, first, occ) {
  const key = ar + '|' + en
  if (wordKey.has(key)) return wordKey.get(key)
  let o = occ
  if (!o) {
    const cands = byKey.get(skel(ar)) ?? []
    o = cands.find(x => (x.p === 1) === first) ?? cands[0]
  }
  const w = { id: 100001 + words.length, form: ar, tr, en }
  if (o) { w.au = clipOf(o); w.wid = o.id; linked++ }
  words.push(w); wordKey.set(key, w.id)
  return w.id
}

// ---- duas
const out = []
for (const d of DUAS) {
  const { lines: src, en, quran, ...meta } = d
  const lines = []
  if (quran) {
    for (const q of quran) {
      const [c, n] = q.ref.split(':').map(Number)
      const v = verses[c].find(x => x.n === n)
      if (!v) throw new Error(`${d.id}: no verse ${q.ref}`)
      let from = 0
      if (q.start) { from = v.w.findIndex(t => bare(stripPause(t[0])) === q.start); if (from < 0) throw new Error(`${d.id}: "${q.start}" not in ${q.ref}`) }
      const ids = v.w.slice(from).map((t, i) => word(stripPause(t[0]), t[3] ?? '', t[2], i === 0, { c, v: n, p: from + i + 1, id: t[1] }))
      lines.push({ w: ids, en: v.t, ref: q.ref, ...(from === 0 ? { verse: q.ref } : {}) })
    }
  } else {
    src.forEach((ws, i) => {
      for (const x of ws) if (x.length !== 3 || x.some(s => typeof s !== 'string' || !s)) throw new Error(`${d.id} line ${i}: bad word ${JSON.stringify(x)}`)
      lines.push({ w: ws.map((x, j) => word(x[0], x[1], x[2], j === 0)), en: en[i] })
    })
  }
  const { counts, notes, ...rest } = meta
  lines.forEach((l, i) => { if (counts?.[i]) l.count = counts[i]; if (notes?.[i]) l.note = notes[i] })
  out.push({ ...rest, lines })
}

// ---- track: units 101+, lessons d1, d2, …
const ids = new Set(out.map(d => d.id))
let n = 0
const units = TRACK.map((u, i) => ({
  id: 101 + i, title: u.title,
  lessons: u.lessons.map(l => {
    for (const it of l.items) if (!ids.has(it.split(':')[0])) throw new Error(`track: unknown dua ${it}`)
    return { id: `d${++n}`, kind: 'dua', title: l.title, words: [], review: [], items: l.items }
  }),
}))

fs.writeFileSync('public/data/duas.json', JSON.stringify({ cats: CATEGORIES, duas: out, words, units }))
const withClip = words.filter(w => w.au).length
console.log(`${out.length} duas, ${words.length} study words (${withClip} with a recitation clip, ${linked} linked to Quran words), ${units.length} units / ${n} lessons`)
const noClip = words.filter(w => !w.au).map(w => w.form)
console.log('no clip:', [...new Set(noClip)].join(' '))
