// Builds public/data/*.json from the corpus morphology + quran.com word-by-word data.
// Afterwards run: npm run illustrate (pictures), npm run duas, npm run curriculum (the course).
import fs from 'node:fs'
import { ROOT_EMOJI } from './emoji-map.mjs'
import { SVGS } from './svg-map.mjs'

const strip = s => s.replace(/<sup[^>]*>.*?<\/sup>/g, '').replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim()
const bare = s => s.normalize('NFD').replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '').replace(/[آأإٱ]/g, 'ا').replace(/ى/g, 'ي')
// SVG illustrations: name -> markup, lemma(bare) -> name
const svgByName = {}, svgByLemma = {}
for (const [lem, [name, markup]] of Object.entries(SVGS)) { if (markup) svgByName[name] = markup; svgByLemma[bare(lem)] = name }
fs.mkdirSync('public/img/words', { recursive: true })
for (const [n, m] of Object.entries(svgByName)) fs.writeFileSync(`public/img/words/${n}.svg`, m)

// ---- 1. morphology: tokens keyed "s:a:w"
const tokens = new Map()
for (const line of fs.readFileSync('scripts/raw/morphology.txt', 'utf8').split('\n')) {
  if (!line) continue
  const [loc, form, tag, feat] = line.split('\t')
  const [s, a, w] = loc.split(':')
  const key = `${s}:${a}:${w}`
  const f = feat.split('|')
  const seg = { form, tag, f, root: f.find(x => x.startsWith('ROOT:'))?.slice(5), lem: f.find(x => x.startsWith('LEM:'))?.slice(4) }
  if (!tokens.has(key)) tokens.set(key, [])
  tokens.get(key).push(seg)
}

// ---- 2. quran.com words/verses
const lemmas = new Map() // key -> entry
const verseOut = {}
let mismatches = 0, nTokens = 0
for (let c = 1; c <= 114; c++) {
  const verses = JSON.parse(fs.readFileSync(`scripts/raw/chapters/${c}.json`, 'utf8'))
  verseOut[c] = []
  for (const v of verses) {
    const ayah = v.verse_number
    const ws = v.words.filter(w => w.char_type_name === 'word')
    const row = []
    ws.forEach((w, i) => {
      const segs = tokens.get(`${c}:${ayah}:${i + 1}`)
      if (!segs) { mismatches++; row.push([w.text_uthmani, -1, w.translation?.text ?? '']); return }
      nTokens++
      const stem = segs.find(s => !s.f.includes('PREF') && !s.f.includes('SUFF')) ?? segs[0]
      const bareForm = segs.length === 1
      const pos = stem.f.includes('PN') ? 'PN' : stem.tag
      const key = `${stem.lem}|${stem.root ?? ''}|${stem.tag}`
      let e = lemmas.get(key)
      if (!e) lemmas.set(key, e = { lem: stem.lem, root: stem.root ?? null, tag: stem.tag, f: stem.f, freq: 0, forms: new Map(), refs: [] })
      e.freq++
      const en = strip(w.translation?.text ?? ''), tr = w.transliteration?.text ?? ''
      const fk = w.text_uthmani + '\u0001' + tr + '\u0001' + en
      const fv = e.forms.get(fk) ?? { n: 0, bare: bareForm, au: w.audio_url }
      fv.n++; fv.bare = fv.bare || bareForm; e.forms.set(fk, fv)
      e.refs.push([`${c}:${ayah}`, ws.length])
      row.push([w.text_uthmani, key, en, tr])
    })
    verseOut[c].push({ n: ayah, w: row, t: strip(v.translations?.[0]?.text ?? '') })
  }
}
console.log('tokens matched', nTokens, 'unmatched', mismatches)

// ---- 3. rank + build words
const SUBS = ['PN', 'ADJ', 'PRON', 'REL', 'DEM', 'LOC', 'T', 'ACT_PCPL', 'PASS_PCPL', 'VN', 'NEG', 'COND', 'INTG', 'CONJ', 'PREP']
const all = [...lemmas.entries()].sort((a, b) => b[1].freq - a[1].freq)
const idOf = new Map()
const words = all.map(([key, e], i) => {
  idOf.set(key, i + 1)
  // representative surface form: prefer unprefixed forms, then most frequent
  const forms = [...e.forms.entries()].sort((a, b) => (b[1].bare - a[1].bare) || (b[1].n - a[1].n))
  const [ar, tr, en] = forms[0][0].split('\u0001'); const au = forms[0][1].au
  const pos = e.f.includes('PN') ? 'PN' : e.tag
  const refs = [...new Set(e.refs.sort((a, b) => a[1] - b[1]).map(r => r[0]))].slice(0, 5)
  return {
    id: i + 1, lemma: e.lem ?? '', root: e.root, pos, sub: SUBS.find(s => e.f.includes(s)) ?? '',
    form: ar, tr, en, freq: e.freq, au, ex: refs, img: null,
  }
})
for (const ch of Object.values(verseOut)) for (const v of ch) for (const w of v.w) w[1] = idOf.get(w[1]) ?? -1

// illustrations: SVG by lemma (nouns only); emoji only for the most frequent word of a root (avoids wrong matches on polysemous roots)
// lemmas that collapse to the same bare spelling as an illustrated word but mean something else
const NOT_SAME = new Set(['إِذْن', 'رِجْل', 'رَجِل', 'جِنَّة', 'جُنَّة', 'عِين', 'حِجْر', 'وَرِق', 'فَلَك'])
const topOfRoot = {}
for (const w of words) if (w.root && !topOfRoot[w.root]) topOfRoot[w.root] = w.id
for (const w of words) {
  const name = (w.pos === 'N' || w.pos === 'PN') && !NOT_SAME.has(w.lemma) ? svgByLemma[bare(w.lemma)] : null
  if (name) w.img = 'svg:' + name
  else if (w.root && topOfRoot[w.root] === w.id && ROOT_EMOJI[w.root]) w.img = ROOT_EMOJI[w.root]
}
console.log('svg-illustrated words:', words.filter(w => w.img?.startsWith('svg:')).length)

// ---- 4. roots
const roots = {}
for (const w of words) {
  if (!w.root) continue
  const r = (roots[w.root] ??= { root: w.root, freq: 0, words: [] })
  r.freq += w.freq; r.words.push(w.id)
}
const rootList = Object.values(roots).sort((a, b) => b.freq - a.freq)

// ---- 5. curriculum
const LESSON = 6, PER_UNIT = 5
const fn = words.filter(w => !w.root && w.freq >= 20 && w.lemma && !w.lemma.match(/^[وبلكفتسأ]$/)).slice(0, 30)
const content = words.filter(w => w.root && (w.pos === 'N' || w.pos === 'V' || w.pos === 'PN') && !w.sub.match(/PRON|REL|DEM/)).slice(0, 360)
const chunks = (arr, n) => Array.from({ length: Math.ceil(arr.length / n) }, (_, i) => arr.slice(i * n, i * n + n))
const lessons = [
  ...chunks(fn, LESSON).map((c, i) => ({ title: `Little words ${i + 1}`, words: c.map(w => w.id) })),
  ...chunks(content, LESSON).map((c, i) => ({ title: `Lesson ${i + 1}`, words: c.map(w => w.id) })),
]
const units = chunks(lessons, PER_UNIT).map((ls, i) => ({
  id: i + 1,
  title: i === 0 ? 'Little words of the Quran' : `Core vocabulary ${i}`,
  lessons: ls.map((l, j) => ({ id: `u${i + 1}l${j + 1}`, ...l })),
}))

// every word gets a clip (packed into sprite shards by scripts/pack-audio.mjs)
for (const w of words) w.hasAudio = !!w.au
fs.mkdirSync('public/data/verses', { recursive: true })
fs.writeFileSync('public/data/words.json', JSON.stringify(words))
fs.writeFileSync('public/data/roots.json', JSON.stringify(rootList))
fs.writeFileSync('public/data/curriculum.json', JSON.stringify(units))
for (const [c, v] of Object.entries(verseOut)) fs.writeFileSync(`public/data/verses/${c}.json`, JSON.stringify(v))
console.log('lemmas', words.length, 'roots', rootList.length, 'units', units.length, 'lessons', lessons.length)
const noImg = content.filter(w => !w.img).slice(0, 60)
console.log('with emoji in curriculum:', content.filter(w => w.img).length, '/', content.length)
console.log(content.slice(0, 40).map(w => `${w.form}(${w.en}) ${w.img ?? ''}`).join('\n'))
