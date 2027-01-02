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

// ---- dua words not recited in the Quran in this exact form, whose word is in the Quran in another form
// (اسْمُكَ → اسْم, وَأَشْهَدُ → شَهِدَ). Checked by hand. Only for what the word card shows (the Quran word, how often
// it comes, its root and verses): progress stays on the dua word, unlike `wid`.
const QURAN_WORD = {
  'وَبِحَمْدِكَ': 256, 'وَبِحَمْدِهِ': 256, 'حَمِدَهُ': 256, 'اسْمُكَ': 286, 'بِاسْمِكَ': 286, 'وَبِسْمِ': 286, 'جَدُّكَ': 4481, 'غَيْرُكَ': 73,
  'التَّحِيَّاتُ': 1172, 'وَالصَّلَوَاتُ': 126, 'الصَّلَاةِ': 126, 'الصَّلَاةُ': 126, 'وَالطَّيِّبَاتُ': 575, 'وَرَحْمَةُ': 98,
  'وَأَشْهَدُ': 250, 'مُحَمَّدًا': 1491, 'عَبْدُهُ': 85, 'عَبْدُكَ': 85, 'صَلِّ': 711, 'صَلَّيْتَ': 711, 'آلِ': 400, 'مَجِيدٌ': 1596,
  'بَارِكْ': 987, 'بَارَكْتَ': 987, 'بَارَكَ': 987, 'تَبَارَكْتَ': 913, 'وَالْإِكْرَامِ': 2754, 'أَعِنِّي': 2531, 'ذِكْرِكَ': 142,
  'وَشُكْرِكَ': 3980, 'وَحُسْنِ': 664, 'عِبَادَتِكَ': 906, 'وَأَتُوبُ': 181, 'عَهْدِكَ': 363, 'وَوَعْدِكَ': 233, 'صَنَعْتُ': 622,
  'أَبُوءُ': 1119, 'وَأَبُوءُ': 1119, 'بِنِعْمَتِكَ': 224, 'بِذَنْبِي': 306, 'فَاغْفِرْ': 170, 'وَسَلَّمَ': 1141, 'وَعَلَيْكُمُ': 9,
  'جَزَاكَ': 152, 'فِيكَ': 4, 'يَرْحَمُكَ': 380, 'يَهْدِيكُمُ': 77, 'بَالَكُمْ': 1607, 'أَوَّلَهُ': 130, 'وَآخِرَهُ': 71,
  'أَطْعَمَنِي': 681, 'وَرَزَقَنِيهِ': 186, 'حَوْلٍ': 544, 'أَحْيَانَا': 218, 'أَمَاتَنَا': 471, 'وَلَجْنَا': 1866, 'خَرَجْنَا': 211,
  'الْخُبُثِ': 890, 'وَالْخَبَائِثِ': 1198, 'أَسْأَلُكَ': 101, 'فَضْلِكَ': 124, 'النَّوْمِ': 1734,
}
// not in the Quran as a word at all: their root, where they have one
const ROOT_ONLY = { 'الْفَلَاحِ': 'فلح' }

// the same word recited in the Quran, in a spelling the index doesn't match (مَّجِيدٌ, ءَالِ, ٱلصَّلَوٰةِ): its clip only
const CLIP = {
  'مَجِيدٌ': '11:73:14', 'آلِ': '3:11:2', 'وَالْإِكْرَامِ': '55:27:6', 'فَاغْفِرْ': '3:16:6', 'وَالطَّيِّبَاتُ': '24:26:5', 'الصَّلَاةِ': '24:37:11', 'الصَّلَاةُ': '62:10:3',
}
// whole lines read by one reciter, for duas with words the Quran doesn't have: the recording's number on
// hisnmuslim.com and where each line starts and ends in it (seconds). Without this file the words are played one by one.
const REC = fs.existsSync('scripts/dua-audio.json') ? JSON.parse(fs.readFileSync('scripts/dua-audio.json', 'utf8')) : {}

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
  else if (QURAN_WORD[ar]) w.q = QURAN_WORD[ar]
  else if (ROOT_ONLY[ar]) w.root = ROOT_ONLY[ar]
  if (!w.au && CLIP[ar]) { const [c, v, p] = CLIP[ar].split(':').map(Number); w.au = clipOf({ c, v, p }) }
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
  const rec = REC[d.id]
  if (rec) rec.at.forEach(([a, b], i) => {
    if (!lines[i] || !(a < b) || b > rec.dur + 0.1 || a < (rec.at[i - 1]?.[1] ?? 0) - 0.1) throw new Error(`${d.id} line ${i}: bad recording times ${a}-${b}`)
    lines[i].rec = [rec.rec, a, b]
  })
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
