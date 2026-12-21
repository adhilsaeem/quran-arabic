// Dictionary meanings from Wiktionary (CC BY-SA 4.0), via the kaikki.org extract of its Arabic entries.
// Reads scripts/raw/wiktionary-ar.jsonl (gitignored; made by streaming
//   https://kaikki.org/dictionary/Arabic/kaikki.org-dictionary-Arabic.jsonl through scripts/dict-filter.mjs)
// and public/data/words.json; writes scripts/dict.json (committed, small): word id → { m: short meanings, fem, pl }.
// build-forms.mjs reads it: the dictionary line on word cards, "he …" meanings for verbs whose verse gloss is in another
// tense, and feminine words the corpus doesn't tag (كَبِيرَة of كَبِير).
import fs from 'node:fs'

const words = JSON.parse(fs.readFileSync('public/data/words.json', 'utf8'))
const entries = fs.readFileSync('scripts/raw/wiktionary-ar.jsonl', 'utf8').trim().split('\n').map(l => JSON.parse(l))

/** letters only (no vowel marks), the way Wiktionary titles pages */
const skel = s => (s ?? '').normalize('NFC').replace(/[\u064B-\u065F\u0670\u0640\u06D6-\u06ED]/g, '').replace(/[ٱأإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
/** with vowels, in one spelling: the corpus writes كِتاب, Wiktionary كِتَاب; no case endings */
const voc = s => (s ?? '').normalize('NFC').replace(/\u0670/g, 'ا').replace(/ٱ/g, 'ا').replace(/\u064E(?=ا)/g, '').replace(/[\u0652\u0640\u06D6-\u06ED]/g, '').replace(/[\u064B-\u064D]$/, '').replace(/[\u064E-\u0650]$/, '')
const POS = { N: ['noun', 'adj', 'num', 'pron', 'adv', 'name'], V: ['verb'], PN: ['name', 'noun'], P: ['particle', 'prep', 'conj', 'adv', 'pron', 'intj', 'article'] }

// what each word means across the Quran (quran.com's per-verse glosses): the dictionary entry and meanings that
// overlap them are the right ones (قَوْم "people", not the verbal noun قَوْم "rising")
const STOP = new Set('the a an and so then but in with by for to of from on at is are was were be will has have had surely indeed not that who which it its his her their them they he she you your we our i my me him us all o do does did one ones this these those as or if'.split(' '))
const toks = t => t.toLowerCase().replace(/\[[^\]]*\]|[^a-z\s-]/g, ' ').split(/\s+/).filter(x => x.length > 1 && !STOP.has(x)).map(x => x.replace(/(?:ies)$/, 'y').replace(/(?:ing|ed|es|s)$/, ''))
const seen = new Map()
for (let c = 1; c <= 114; c++) for (const v of JSON.parse(fs.readFileSync(`public/data/verses/${c}.json`, 'utf8'))) for (const t of v.w) {
  if (!(t[1] > 0)) continue
  const m = seen.get(t[1]) ?? seen.set(t[1], new Map()).get(t[1])
  for (const k of toks(t[2] ?? '')) m.set(k, (m.get(k) ?? 0) + 1)
}
const fit = (w, text) => { const m = seen.get(w.id); if (!m) return 0; return toks(text).reduce((s, k) => s + Math.log1p(m.get(k) ?? 0), 0) }

const bySkel = new Map()
for (const e of entries) (bySkel.get(skel(e.w)) ?? bySkel.set(skel(e.w), []).get(skel(e.w))).push(e)

/** a short meaning from a gloss: "to mark (symbols…) on a surface, to write, to inscribe" → "to write" */
const short = g => {
  const parts = g.replace(/\([^)]*\)/g, '').replace(/\s+/g, ' ').split(/[;,]/).map(x => x.trim()).filter(Boolean)
  // the plainest part: shortest among the first few, preferring one word ("to write" over "to mark … on a surface")
  return parts.slice(0, 4).sort((a, b) => a.split(' ').length - b.split(' ').length)[0] ?? ''
}
const SKIP = /^(verbal noun|plural of|feminine of|alternative|form-of|active participle|passive participle|elative|inflection of|masculine|feminine singular|singular of|dual of|construct state|definite state|informal|obsolete|abbreviation)/i
function meanings(e, w) {
  const out = []
  // senses that fit the Quran's use first, then the dictionary's own order
  const ss = e.senses.map((s, i) => ({ s, i, f: w ? fit(w, s.g.join(' ')) : 0 })).sort((a, b) => (b.f > 0) - (a.f > 0) || (a.f > 0 && b.f > 0 ? b.f - a.f : 0) || a.i - b.i).map(x => x.s)
  for (const s of ss) {
    if (s.tags.includes('form-of')) continue
    const g = s.g[s.g.length - 1]
    if (!g || SKIP.test(g)) continue
    const m = short(g)
    if (m && !out.includes(m) && m.length <= 40) out.push(m)
    if (out.length >= 3) break
  }
  return out
}

const dict = {}
let matched = 0
for (const w of words) {
  if (!w.lemma || w.id >= 100000) continue
  const order = POS[w.pos] ?? []
  const cands = (bySkel.get(skel(w.lemma)) ?? []).filter(e => order.includes(e.pos) && meanings(e).length)
  if (!cands.length) continue
  // the entry that fits the Quran's glosses best; same vowels and the expected part of speech break ties
  const score = e => e.senses.reduce((s, x) => s + fit(w, x.g.join(' ')), 0) / Math.sqrt(e.senses.length) + (e.canon.some(c => voc(c) === voc(w.lemma)) ? 0.5 : 0) - order.indexOf(e.pos) * 0.1
  const e = [...cands].sort((a, b) => score(b) - score(a))[0]
  // nothing in common with how the Quran uses it, and not the same spelling: probably another word
  if (score(e) < 0.5) continue
  const m = meanings(e, w)
  if (!m.length) continue
  const fem = ['noun', 'adj'].includes(e.pos) ? e.forms.filter(f => f.t.includes('feminine') && f.t.includes('singular') && !f.t.some(t => /person|possessive|plural|dual/.test(t))).map(f => f.f) : []
  const pl = ['noun', 'adj'].includes(e.pos) ? e.forms.filter(f => f.t.includes('plural') && !f.t.some(t => /person|possessive|feminine/.test(t))).map(f => f.f).slice(0, 3) : []
  dict[w.id] = { m, ...(fem.length ? { fem: [...new Set(fem)] } : {}), ...(pl.length ? { pl } : {}) }
  matched++
}
fs.writeFileSync('scripts/dict.json', JSON.stringify(dict))
const top = words.slice(0, 1200).filter(w => w.lemma)
console.log(`dictionary meanings for ${matched} words (${top.filter(w => dict[w.id]).length} of the first ${top.length})`)
for (const w of words.slice(0, 40)) console.log(w.form, '|', w.en, '|', dict[w.id]?.m.join('; ') ?? '—', dict[w.id]?.fem ? `fem ${dict[w.id].fem}` : '')
