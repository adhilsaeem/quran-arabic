// Base forms + the other forms of each word, from the Quranic Arabic Corpus morphology.
// Reads scripts/raw/morphology.txt (download: see README) and public/data/verses/*.json (word ids per position).
// Writes:
//   public/data/words.json  each word's display form becomes its BASIC form: singular noun without "the" or endings,
//                           "he did" for verbs (perfect, 3rd person masculine singular), with that occurrence's
//                           clip, transliteration and meaning. A word never recited in its basic form gets its
//                           simplest recited form and `need`: the grammar steps that must come first (ٱلنَّاس: "the").
//   public/data/forms.json  up to 4 frequent other forms per course word (plural, "the …", "his …", "they did", …),
//                           each tagged with the grammar it needs (see src/lib/grammar.ts).
// Run after build-data.mjs (and instead of fix-audio.mjs, whose clip rule this applies too); then illustrate,
// duas and curriculum.
import fs from 'node:fs'

const words = JSON.parse(fs.readFileSync('public/data/words.json', 'utf8'))
const byId = new Map(words.map(w => [w.id, w]))
const PAUSE = /\s*[ۖۗۚۛۙۘ]\s*$/
const pad = n => String(n).padStart(3, '0')

// ---- morphology segments per word position "c:a:p"
const morph = new Map()
for (const line of fs.readFileSync('scripts/raw/morphology.txt', 'utf8').split('\n')) {
  if (!line) continue
  const [loc, form, tag, feat] = line.split('\t')
  const [c, a, p] = loc.split(':')
  const k = `${c}:${a}:${p}`
  if (!morph.has(k)) morph.set(k, [])
  morph.get(k).push({ form, tag, f: feat.split('|') })
}

const PGN = /^(?:[123])?(?:M|F)?(?:S|D|P)$/
const pgnOf = f => f.find(x => PGN.test(x) && x.length >= 2 && x !== 'MOOD') ?? ''
const AND = new Set(['CONJ', 'REM', 'RSLT', 'CIRC', 'SUP', 'CAUS', 'SUB', 'RES', 'EXP'])

/** Grammar a word occurrence needs beyond its basic form. 'x' = something the course doesn't teach (then skipped). */
function catsOf(segs) {
  const stem = segs.find(s => !s.f.includes('PREF') && !s.f.includes('SUFF')) ?? segs[0]
  const cats = new Set()
  let subj = false
  for (const s of segs) {
    if (s.f.includes('PREF')) {
      if (s.f.includes('DET')) cats.add('def')
      else if (s.f.includes('FUT')) cats.add('pres')
      else if (s.tag === 'P' && [...AND].some(t => s.f.includes(t)) && /^[وف]/.test(s.form)) cats.add('and')
      else if (s.tag === 'P' && s.f.includes('P') && /^[بلك]/.test(s.form)) cats.add('prep')
      else cats.add('x')
    } else if (s.f.includes('SUFF')) {
      if (!s.f.includes('PRON')) { if (stem.tag === 'V') continue; cats.add('x'); continue }
      // a verb's subject ending (qul-nā, qāl-ū) is part of its person; only object pronouns count as "attached pronouns"
      // (3MS has no subject ending, so a 3MS pronoun after a 3MS verb is an object: زَادَهُۥ "increased him")
      if (stem.tag === 'V' && !subj && pgnOf(stem.f) !== '3MS' && pgnOf(s.f) === pgnOf(stem.f)) { subj = true; continue }
      cats.add('pron')
    }
  }
  const f = stem.f
  if (stem.tag === 'V') {
    if (f.includes('PASS')) cats.add('pass')
    if (f.includes('IMPF')) cats.add('pres')
    else if (f.includes('IMPV')) cats.add('cmd')
    else if (pgnOf(f) !== '3MS') cats.add('past')
    if (/F/.test(pgnOf(f))) cats.add('fem') // she did / she does / you (a woman) …
    if (f.includes('MOOD:JUS') && f.includes('IMPF') && !cats.has('x')) { /* jussive after lam / in conditions: still present */ }
  } else if (stem.tag === 'N') {
    const g = pgnOf(f) || (f.includes('P') ? 'P' : f.includes('D') ? 'D' : '') // broken plurals are tagged just P
    if (/P$/.test(g)) cats.add('pl')
    else if (/D$/.test(g)) cats.add('du')
  }
  return { cats: [...cats].sort(), stem }
}

// ---- occurrences per word id
const occ = new Map()
for (let c = 1; c <= 114; c++) {
  for (const v of JSON.parse(fs.readFileSync(`public/data/verses/${c}.json`, 'utf8'))) {
    v.w.forEach((t, i) => {
      const id = t[1]
      if (!(id > 0)) return
      const segs = morph.get(`${c}:${v.n}:${i + 1}`)
      if (!segs) return
      const { cats, stem } = catsOf(segs)
      const lem = stem.f.find(x => x.startsWith('LEM:'))?.slice(4) ?? ''
      const o = { f: t[0].replace(PAUSE, ''), pgn: stem.tag === 'V' ? pgnOf(stem.f) : '', en: t[2] ?? '', tr: t[3] ?? '', cats, lem, ref: `${c}:${v.n}`, au: `wbw/${pad(c)}_${pad(v.n)}_${pad(i + 1)}.mp3`, first: i === 0, len: v.w.length }
      ;(occ.get(id) ?? occ.set(id, []).get(id)).push(o)
    })
  }
}

// ---- feminine describing words: the corpus files مُؤْمِنَة under its own lemma; pair it with مُؤْمِن so it becomes a form
// (same root and part of speech, both describing words, lemma = masculine lemma + ـَة). A few have their own meaning.
const DESC = /ADJ|PCPL/
const lemN = l => l.normalize('NFC').replace(/\u0670/g, 'ا').replace(/\u0640/g, '')
const lemBare = l => lemN(l).replace(/[\u064B-\u0652]/g, '')
const KEEP_APART = new Set(['مصيبة', 'واقعة', 'صالحة'])
const byLem = new Map()
for (const w of words) if (w.lemma) (byLem.get(lemN(w.lemma)) ?? byLem.set(lemN(w.lemma), []).get(lemN(w.lemma))).push(w)
const femsOf = new Map() // masculine id → feminine words
for (const w of words) {
  delete w.femOf
  if (!w.lemma || !DESC.test(w.sub ?? '') || KEEP_APART.has(lemBare(w.lemma))) continue
  const l = lemN(w.lemma)
  if (!l.endsWith('\u064Eة')) continue
  const m = (byLem.get(l.slice(0, -2)) ?? []).find(x => x.root === w.root && x.pos === w.pos && DESC.test(x.sub ?? ''))
  if (!m) continue
  w.femOf = m.id
  ;(femsOf.get(m.id) ?? femsOf.set(m.id, []).get(m.id)).push(w)
}

const mostCommon = arr => { const m = new Map(); for (const x of arr) m.set(x, (m.get(x) ?? 0) + 1); return [...m.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] }
/** the clip to play for a spelling: verse-initial for words starting with hamzat al-wasl, so the clip starts cleanly */
const bestOcc = os => os.reduce((a, b) => {
  const s = o => (o.first ? (o.f.startsWith('ٱ') ? 50 : 5) : 0) - o.len * 0.01
  return s(b) > s(a) ? b : a
})
const cleanEn = os => {
  const ens = os.map(o => o.en.trim()).filter(Boolean)
  return mostCommon(ens.filter(e => !/[()]/.test(e))) ?? mostCommon(ens) ?? ''
}
/** spelling variants that sound the same (madd sign, small marks) group together */
const norm = f => f.replace(/[\u0653\u06D6-\u06ED]/g, '')
/** the same form in another case (ءَايَـٰتُ / ءَايَـٰتِ / ءَايَـٰتٍ): drop the final case vowel */
const caseless = f => norm(f).replace(/^(.)\u0651/, '$1').replace(/[\u064B-\u0650\u0652]+$/, '')
  .replace(/\u064F?و(\u0646)$/, '\u0650ي$1').replace(/\u064E?ا(\u0646)$/, '\u064Eي$1') // -ūn/-īn, -ān/-ayn: one form in two cases
const KEEP_CAPS = /^(Allah|Lord|I|Quran|Messenger|Book)$/
/** quran.com capitalises sentence starts and some nouns ("A Day", "the Hereafter"); lower-case all but names */
const lower = (w, en) => w.pos === 'PN' ? en.replace(/^(And|Then|So|But|In|With|By|For|To|Like|Of|The)\b/, m => m.toLowerCase()) : en.split(' ').map(t => KEEP_CAPS.test(t.replace(/[^A-Za-z]/g, '')) ? t : t.toLowerCase()).join(' ')
/** how much grammar a form needs: "the" is taught first, so a word only ever seen with it is nearly basic */
const COST = { def: 1, and: 2, prep: 2, pl: 3, pron: 3, past: 3, fem: 3, du: 4, pres: 4, cmd: 4, pass: 5 }

/** a form's gloss; "the" only where the form has al- (وَيَوْمَ "and (the) day" → "and day") */
const SUBJ = { '1S': 'I', '1P': 'we', '2MS': 'you', '2FS': 'you', '2MP': 'you all', '2FP': 'you all', '2D': 'you two', '3MS': 'he', '3FS': 'she/it', '3MP': 'they', '3FP': 'they', '3MD': 'they two', '3FD': 'they two' }
const PRONS = /^\(?(?:i|we|you|you all|he|she|it|they|those who|who)\)?\s+/i
const IRR = new Set('said came went made gave took saw knew sent found brought sat ate wrote heard left got set put did became was were had told thought struck fought met led fell rose built drew bore spoke sold bought held kept forgot forgave swore threw slew understood stood took overtook began'.split(' '))
const isPast = x => { const v = x.replace(/^(?:has|have|had)\s+/, '').split(/[\s(]/)[0]; return /ed$/.test(v) || IRR.has(v) }
const core = e => e.replace(/\[[^\]]*\]\s*/g, '').replace(PRONS, '')
const MODAL = /^(will|would|can|could|shall|should|may|might|must|is|was|has|had|does|did|not|never|almost|as)$/
/** "he/she … " in the present: guide → guides, reciting → is reciting, not → is not */
const third = (verb, pres) => {
  const [v, ...rest] = verb.split(' ')
  if (v === 'not') return `is ${verb}`
  if (!pres || !v || MODAL.test(v) || isPast(v) || /[^a-z]/.test(v) || /s$/.test(v)) return verb
  const s = /ing$/.test(v) ? `is ${v}` : /[^aeiou]y$/.test(v) ? v.slice(0, -1) + 'ies' : /(sh|ch|x|o|z)$/.test(v) ? v + 'es' : v + 's'
  return [s, ...rest].join(' ')
}
const formEn = (w, g) => {
  let e = lower(w, cleanEn(g.os))
  // verbs: the person comes from the ending, so say it ("ءَامَنُوا۟" → "they believed", not the verse's "believe")
  const pgn = mostCommon(g.os.map(o => o.pgn))
  if (w.pos === 'V' && SUBJ[pgn] && !g.cats.includes('cmd') && !g.cats.includes('pass')) {
    const verb = g.cats.includes('past') && isPast(core(w.en)) ? core(w.en) : core(e)
    e = `${SUBJ[pgn]} ${/^3MS|^3FS/.test(pgn) ? third(verb, g.cats.includes('pres')) : verb.replace(/^has\b/, 'have').replace(/^is\b/, 'are').replace(/^was\b/, 'were')}`.replace(/^I are/, 'I am').replace(/^I were/, 'I was')
  }
  if (!g.cats.includes('def') && !g.os[0].f.startsWith('ٱل') && w.pos !== 'PN') e = e.replace(/\(the\)\s*/g, '').replace(/^((?:and|then|so|but|in|with|by|for|to|like)\s+)?the\s+/, '$1')
  return e.replace(/\s+/g, ' ').trim()
}

// ---- course words (forms only for those; the curriculum script picks from the top of words.json)
const COURSE = new Set(words.slice(0, 1600).map(w => w.id))

const forms = []
let changed = 0, noPlain = 0, nextId = 200001
const catCount = {}
for (const w of words) {
  const os = occ.get(w.id)
  if (!os?.length) continue
  const plain = os.filter(o => !o.cats.length)
  const before = w.form
  // the simplest recited form: plain if there is one, else the one that needs the least grammar
  // (ٱلنَّاس only ever comes with "the"; عَبَدَ is only recited as تَعْبُدُونَ …). `need` = the grammar it needs first.
  const usable = os.filter(o => !o.cats.includes('x'))
  if (!usable.length) { delete w.need; continue }
  const cost = o => o.cats.reduce((t, c) => t + (COST[c] ?? 5), 0)
  const minC = Math.min(...usable.map(cost))
  const near = usable.filter(o => cost(o) === minC)
  const f = mostCommon(near.map(o => o.f)), same = near.filter(o => o.f === f), b = bestOcc(same)
  // verses: the short ones build-data chose (the word card shows the first), then up to 2 short ones with this very form (for gaps)
  w.ex = [...new Set([...w.ex, ...[...same].filter(o => o.len <= 8).sort((x, y) => x.len - y.len).map(o => o.ref).slice(0, 2)])]
  w.form = f; w.tr = mostCommon(same.map(o => o.tr)) || b.tr; w.en = lower(w, cleanEn(same) || w.en); w.au = b.au; w.hasAudio = true
  delete w.heard
  if (same[0].cats.length) { w.need = same[0].cats; noPlain++ } else delete w.need
  // only a "wa-/fa-" or "bi-/li-/ka-" in front: the word itself is the rest (وَعَبَدَ → عَبَدَ); that spelling has no clip
  if (w.need && w.need.every(c => c === 'and' || c === 'prep')) {
    const m = f.match(/^((?:[وف]َ)?)((?:[بل]ِ|كَ)?)(.+)$/)
    if (m && (m[1] || m[2]) && !/^\p{M}/u.test(m[3])) {
      w.form = m[3]; w.hasAudio = false; delete w.au; delete w.need
      w.tr = w.tr.replace(/^(?:wa|fa)?(?:bi|li|ka)?-?/, '')
      w.en = w.en.replace(/^\(?(?:and|then|so|but)\)?\s+/, '').replace(/^\(?(?:in|with|by|for|to|like)\)?\s+/, '')
      noPlain--
    }
  }
  // a basic form's gloss: no "the" unless the word needs "the"; verbs without a named subject ("Allah has promised" → "has promised")
  if (!w.need?.includes('def') && w.pos !== 'PN' && !w.form.startsWith('ٱل')) w.en = w.en.replace(/^(?:\(?the\)?\s+)(?=\S)/i, '')
  if (w.pos === 'V') {
    w.en = w.en.replace(/^(?:Allah|adam|you|we|they)\s+(?=\S)/i, '')
    if (!w.need && !PRONS.test(w.en) && isPast(w.en)) w.en = 'he ' + w.en
  }

  if (w.form !== before) changed++

  // pronouns, demonstratives and relatives are separate words in Arabic (hum, hādhihi, alladhīna); no forms for them
  if (!COURSE.has(w.id) || /PRON|DEM/.test(w.sub) || !w.lemma) continue
  // other forms: by spelling, most frequent first; nothing the course doesn't teach
  const groups = new Map()
  // feminine words paired with this one: their occurrences are this word's feminine forms
  const femOs = (femsOf.get(w.id) ?? []).flatMap(fw => (occ.get(fw.id) ?? []).map(o => ({ ...o, cats: [...new Set([...o.cats, 'fem'])].sort(), lem: w.lemma })))
  for (const o of [...os, ...femOs]) {
    if (!o.cats.length || o.cats.includes('x') || caseless(o.f) === caseless(w.form) || o.lem !== w.lemma) continue
    const cats = [...o.cats]
    const k = caseless(o.f) + '|' + cats.sort().join()
    const g = groups.get(k) ?? { os: [], cats: cats.sort() }
    g.os.push(o); groups.set(k, g)
  }
  // real changes to the word (plural, tense, endings) before a mere "and"/"with" in front; at most one of those
  const plainPrefix = g => g.cats.every(c => c === 'and' || c === 'prep')
  const ranked = [...groups.values()].filter(g => g.os.length >= 2 && g.cats.length <= 2)
    .sort((a, b) => (plainPrefix(a) - plainPrefix(b)) || (a.cats.length - b.cats.length) || (b.os.length - a.os.length))
  const top = [...ranked.filter(g => !plainPrefix(g)).slice(0, 4), ...ranked.filter(plainPrefix).slice(0, 1)].slice(0, 4)
  // a word with feminine forms always shows one (مُؤْمِن → مُؤْمِنَة)
  const fem1 = ranked.find(g => g.cats.includes('fem'))
  if (fem1 && !top.some(g => g.cats.includes('fem'))) top.splice(Math.min(top.length, 3), 1, fem1)
  for (const g of top) {
    const f = mostCommon(g.os.map(o => o.f)), b = bestOcc(g.os.filter(o => o.f === f))
    for (const c of g.cats) catCount[c] = (catCount[c] ?? 0) + 1
    forms.push({ id: nextId++, of: w.id, form: f, tr: mostCommon(g.os.map(o => o.tr)) || b.tr, en: formEn(w, g), cats: g.cats, n: g.os.length, au: b.au, ex: [...new Set(g.os.sort((x, y) => x.len - y.len).map(o => o.ref))].slice(0, 3) })
  }
}

fs.writeFileSync('public/data/words.json', JSON.stringify(words))
fs.writeFileSync('public/data/forms.json', JSON.stringify(forms))
console.log(`base forms changed for ${changed} words; ${noPlain} words never recited in their basic form (they need grammar first); ${forms.length} forms`)
console.log('feminine words paired:', [...femsOf.values()].flat().length)
console.log('forms per grammar:', JSON.stringify(catCount))
const show = id => { const w = byId.get(id); return `${w.form} ${w.tr} "${w.en}"${w.need ? ` [needs ${w.need}]` : ''} → ${forms.filter(f => f.of === id).map(f => `${f.form} "${f.en}" [${f.cats}]`).join(', ')}` }
for (const id of words.slice(0, 30).map(w => w.id)) console.log(show(id))
const top1200 = words.slice(0, 1200)
const needs = top1200.filter(w => w.need)
console.log('top 1200 that need grammar first:', needs.length, JSON.stringify(Object.fromEntries(Object.entries(Object.groupBy(needs, w => w.need.join('+'))).map(([k, v]) => [k, v.length]))))
console.log(needs.slice(0, 30).map(w => `${w.form} "${w.en}" [${w.need}]`).join(' · '))
