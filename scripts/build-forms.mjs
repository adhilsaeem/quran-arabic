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
      const nx = morph.get(`${c}:${v.n}:${i + 2}`), nxStem = nx?.find(x => !x.f.includes('PREF') && !x.f.includes('SUFF'))
      // iḍāfa: a plain noun (no al-, no -n, no ending) followed by a definite noun in the genitive: رَبِّ ٱلْعَالَمِينَ
      const idf = stem.tag === 'N' && stem.f.some(x => x.startsWith('ROOT:')) && !stem.f.some(x => /^(PN|ADJ|INDEF)$/.test(x)) && !segs.some(x => x.f.includes('DET') || (x.f.includes('SUFF') && x.f.includes('PRON')))
        && !!nxStem && nxStem.tag === 'N' && nxStem.f.includes('GEN') && (nxStem.f.includes('PN') || nx.some(x => x.f.includes('DET')))
      const vf = stem.tag === 'V' ? +(stem.f.find(x => x.startsWith('VF:'))?.slice(3) ?? 1) : 0
      const o = { idf, vf, segs, f: t[0].replace(PAUSE, ''), pgn: stem.tag === 'V' ? pgnOf(stem.f) : '', en: t[2] ?? '', tr: t[3] ?? '', cats, lem, ref: `${c}:${v.n}`, au: `wbw/${pad(c)}_${pad(v.n)}_${pad(i + 1)}.mp3`, first: i === 0, len: v.w.length }
      ;(occ.get(id) ?? occ.set(id, []).get(id)).push(o)
    })
  }
}

// ---- feminine describing words: the corpus files مُؤْمِنَة under its own lemma; pair it with مُؤْمِن so it becomes a form
// (same root and part of speech, both describing words, lemma = masculine lemma + ـَة). A few have their own meaning.
const DESC = /ADJ|PCPL/
const lemN = l => l.normalize('NFC').replace(/\u0670/g, 'ا').replace(/\u0640/g, '')
const lemBare = l => lemN(l).replace(/[\u064B-\u0652]/g, '')
const KEEP_APART = new Set(['مصيبة', 'واقعة', 'صالحة', 'حسنة', 'سيئة'])
// Wiktionary meanings and forms (scripts/build-dict.mjs; CC BY-SA 4.0 via kaikki.org): {id: {m, fem?, pl?}}
const dict = fs.existsSync('scripts/dict.json') ? JSON.parse(fs.readFileSync('scripts/dict.json', 'utf8')) : {}
const vocN = s => lemN(s).replace(/ٱ/g, 'ا').replace(/[\u064B-\u064D]$/, '').replace(/[\u064E-\u0650]$/, '')
const glossToks = t => new Set((t ?? '').toLowerCase().replace(/[^a-z\s]/g, ' ').split(/\s+/).filter(x => x.length > 2 && !/^(the|and|was|who|are|for|with)$/.test(x)).map(x => x.replace(/(?:ful|ness|ly|s)$/, '')))
const byLem = new Map()
for (const w of words) if (w.lemma) (byLem.get(lemN(w.lemma)) ?? byLem.set(lemN(w.lemma), []).get(lemN(w.lemma))).push(w)
const femsOf = new Map() // masculine id → feminine words
for (const w of words) {
  delete w.femOf
  if (!w.lemma || !DESC.test(w.sub ?? '') || KEEP_APART.has(lemBare(w.lemma))) continue
  const l = lemN(w.lemma)
  if (!l.endsWith('\u064Eة')) continue
  let m = (byLem.get(l.slice(0, -2)) ?? []).find(x => x.root === w.root && x.pos === w.pos && DESC.test(x.sub ?? ''))
  if (!m) continue
  w.femOf = m.id
  ;(femsOf.get(m.id) ?? femsOf.set(m.id, []).get(m.id)).push(w)
}
// the dictionary names more feminines (كَبِير → كَبِيرَة) where the corpus doesn't tag the masculine as an adjective;
// only when the two are glossed alike (not حَسَنَة "a good deed" for حَسَن "good")
for (const w of words) {
  if (w.femOf || !w.lemma || w.pos !== 'N' || KEEP_APART.has(lemBare(w.lemma)) || !lemN(w.lemma).endsWith('\u064Eة')) continue
  const l = lemN(w.lemma)
  const m = (byLem.get(l.slice(0, -2)) ?? []).find(x => x.root === w.root && x.pos === 'N' && !x.femOf && (dict[x.id]?.fem ?? []).some(f => vocN(f) === vocN(l)))
  if (!m) continue
  const a = glossToks(m.en + ' ' + (dict[m.id]?.m ?? []).join(' ')), b = glossToks(w.en)
  if (![...b].some(t => a.has(t))) continue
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
const skel0 = f => (f ?? '').normalize('NFC').replace(/ءَ?ا/g, 'ا').replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '').replace(/[ٱأإآ]/g, 'ا').replace(/ى/g, 'ي')
const PAST = { do: 'did', give: 'gave', take: 'took', forgive: 'forgave', see: 'saw', go: 'went', come: 'came', make: 'made', know: 'knew', send: 'sent', find: 'found', bring: 'brought', say: 'said', strike: 'struck', run: 'ran', think: 'thought', leave: 'left', seek: 'sought', feel: 'felt', hit: 'hit', put: 'put', get: 'got', become: 'became', be: 'was', is: 'was', are: 'were', sit: 'sat', eat: 'ate', write: 'wrote', hear: 'heard', tell: 'told', fight: 'fought', lead: 'led', mislead: 'misled', fall: 'fell', rise: 'rose', build: 'built', draw: 'drew', bear: 'bore', speak: 'spoke', sell: 'sold', buy: 'bought', hold: 'held', keep: 'kept', forget: 'forgot', swear: 'swore', throw: 'threw', slay: 'slew', understand: 'understood', stand: 'stood', begin: 'began', grow: 'grew', spend: 'spent', lose: 'lost', win: 'won', choose: 'chose', break: 'broke', hide: 'hid', flee: 'fled', meet: 'met', pay: 'paid', lay: 'laid', let: 'let', cast: 'cast', set: 'set', shut: 'shut', catch: 'caught', teach: 'taught', sleep: 'slept', weep: 'wept', feed: 'fed', bind: 'bound', blow: 'blew', shake: 'shook', deal: 'dealt', mean: 'meant', dwell: 'dwelt', bite: 'bit', tear: 'tore', steal: 'stole', have: 'had', has: 'had', fly: 'flew', show: 'showed', wake: 'woke', befall: 'befell', overtake: 'overtook', withhold: 'withheld', drink: 'drank', ride: 'rode', wear: 'wore', can: 'could', will: 'willed' }
const PPART = { taken: 'took', given: 'gave', forgiven: 'forgave', done: 'did', seen: 'saw', known: 'knew', gone: 'went', come: 'came', written: 'wrote', spoken: 'spoke', chosen: 'chose', risen: 'rose', fallen: 'fell', been: 'was', become: 'became', shown: 'showed', drawn: 'drew', sworn: 'swore', borne: 'bore', slain: 'slew', thrown: 'threw', eaten: 'ate', begun: 'began', grown: 'grew', forgotten: 'forgot', hidden: 'hid', broken: 'broke', made: 'made' }
const DOUBLE = /^(stop|admit|permit|commit|prefer|occur|refer|plan|beg|drop|submit|transmit|regret|equip|rob|grab)$/
const toPast = v => PAST[v] ?? (DOUBLE.test(v) ? v + v.at(-1) + 'ed' : /e$/.test(v) ? v + 'd' : /[^aeiou]y$/.test(v) ? v.slice(0, -1) + 'ied' : v + 'ed')
/** "gives" → "give"; null when it isn't a 3rd-person present */
const base3 = v => v === 'does' ? 'do' : v === 'goes' ? 'go' : v === 'has' ? 'have' : v === 'is' ? 'be' : /[^aeiou]ies$/.test(v) ? v.slice(0, -3) + 'y' : /(?:ch|sh|ss|x|z)es$/.test(v) ? v.slice(0, -2) : /[^su]s$/.test(v) ? v.slice(0, -1) : null
/** a "he …" gloss in the past from the corpus gloss, else from the dictionary's "to …" with the same verb */
function pastGloss(en, dm) {
  const e = en.replace(/^\((?:who|which)\)\s+/, '').replace(/^\(?he\)?\s+/, '').replace(/^\((has|have|had)\)\s+/, '$1 ').replace(/\[[^\]]*\]/g, '').trim()
  let m = e.match(/^(?:has|have|had)\s+(?:\(\w+\)\s+)?([a-z]+)\b(.*)$/)
  if (m) return (PPART[m[1]] ?? (isPast(m[1]) ? m[1] : null)) && `${PPART[m[1]] ?? m[1]}${m[2]}`
  m = e.match(/^\(?(is|are)\)?\s+(.+)$/)
  if (m) return `was ${m[2]}`
  m = e.match(/^([a-z]+)\b(.*)$/)
  if (!m) return null
  if (isPast(m[1]) || Object.values(PAST).includes(m[1])) return e
  const b = base3(m[1])
  if (b) return toPast(b) + m[2]
  // a bare verb ("look", "think"): only when the dictionary has it as "to look"
  const hit = (dm ?? []).find(x => x.startsWith(`to ${m[1]}`))
  return hit ? toPast(m[1]) + m[2] : null
}
// basic "he did" glosses the rules above can't make from the corpus's in-context glosses (checked against Wiktionary)
const VERB_EN = {
  'آتَى': 'he gave', 'أَرادَ': 'he wanted', 'عَبَدَ': 'he worshipped', 'لَيْسَ': 'he is not, it is not',
  'أَشْرَكَ': 'he associated partners (with Allah)', 'أَنفَقَ': 'he spent', 'أَضَلَّ': 'he led astray', 'صَبَرَ': 'he was patient',
  'حَسِبَ': 'he thought', 'بِئْسَ': 'how wretched', 'كَفَى': 'he was enough', 'لَبِثَ': 'he stayed',
  'ساءَ': 'it was evil', 'أَفْلَحَ': 'he succeeded', 'جاهَدَ': 'he strove', 'خَلا': 'he was alone; it passed',
  'كادَ': 'he almost (did)', 'اشْتَرَى': 'he bought', 'نِعْمَ': 'how excellent', 'فَرِحَ': 'he rejoiced',
  'غَرَّ': 'he deluded', 'مَدَّ': 'he spread', 'اصْطَفَى': 'he chose', 'قَطَّعَ': 'he cut',
  'طَغَى': 'he transgressed', 'سَخَّرَ': 'he mocked', 'سَخِرَ': 'he mocked', 'أَذْهَبَ': 'he took away',
  'وَلَدَ': 'he begot', 'أَقْبَلَ': 'he came forward', 'قَذَفَ': 'he hurled', 'هَوَى': 'he fell',
  'كَبُرَ': 'it was great; it was hard', 'نَفَرَ': 'he went forth', 'كَفَّ': 'he held back', 'طافَ': 'he went around',
  'أَفاضَ': 'he poured forth', 'حَفِظَ': 'he guarded', 'حَىَّ': 'he lived', 'ضاقَ': 'it was tight',
  'غَضِبَ': 'he was angry', 'نَزَّلَ': 'he came down', 'نَزَلَ': 'he came down', 'تَبَرَّأَ': 'he disowned',
  'أَلَّفَ': 'he brought together', 'وَهَنَ': 'he weakened', 'عَقَرَ': 'he hamstrung', 'اقْتَرَبَ': 'it came near',
  'انشَقَّ': 'it split', 'تَشابَهَ': 'it was alike', 'اقْتَتَلَ': 'they fought each other', 'بَيَّتَ': 'he plotted by night',
  'اخْتارَ': 'he chose', 'عَسَى': 'it may be (that)', 'رَحِمَ': 'he had mercy',
}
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

// ---- a form in pieces, for the word card: وَ "and" + ٱلْ "the" + يَوْم "day" + ـهُ "his"
// [arabic, kind, english]; kinds: and, the, prep, more (sa- will, la- surely, a- question, yā O), word, end (pronoun), subj
const PRON_EN = { '1S': 'my, me', '1P': 'our, us', '2MS': 'your, you', '2FS': 'your, you', '2MP': 'your, you (all)', '2FP': 'your, you (all)', '2D': 'your, you (two)', '3MS': 'his, him, it', '3FS': 'her, it', '3MP': 'their, them', '3FP': 'their, them', '3D': 'their, them (two)', '3MD': 'their, them (two)', '3FD': 'their, them (two)' }
const PREP_EN = { 'ب': 'with, by, in', 'ل': 'for, to', 'ك': 'like' }
/** the bare meaning of a word, for its piece in a form: no subject, object, owner or article
 *  ("he provided you" → "provided", "his book" → "book", "the truth" → "truth") */
const SUBJ_RE = /^(?:he|she\/it|she|it|they|we|I|you all|you)\s+/
const OBJ = /(?<!\b(?:to|for|with|on|at|from|in|of|upon|against|over|about|by|after|before))\s+(?:it|them|you all|you|him|her|us|me)$/
const OWNER = /^(?:his|her|its|their|your|my|our)\s+/i
const wordEn = w => [...new Set(w.en.replace(/\([^)]*\)|\[[^\]]*\]/g, '').split(',').map(x => {
  x = x.replace(/\s+/g, ' ').trim()
  if (w.pos === 'V') return core(x).replace(SUBJ_RE, '').replace(/^all\s+/, '').replace(OBJ, '')
  return x.replace(OWNER, '').replace(/^(?:a|an|the)\s+/i, '')
}).filter(Boolean))].join(', ')
function partsOf(segs, w) {
  const stem = segs.find(s => !s.f.includes('PREF') && !s.f.includes('SUFF')) ?? segs[0]
  const out = []
  let subj = false
  const glue = t => { if (out.length) out[out.length - 1][0] += t; else out.push([t, 'word', wordEn(w)]) }
  for (const s of segs) {
    const t = s.form, f = s.f
    if (f.includes('PREF')) {
      if (f.includes('DET')) out.push([t, 'the', 'the'])
      else if (f.includes('FUT')) out.push([t, 'more', 'will'])
      else if (f.includes('EMPH')) out.push([t, 'more', 'surely'])
      else if (f.includes('INTG')) out.push([t, 'more', 'is it…?'])
      else if (f.includes('VOC')) out.push([t, 'more', 'O'])
      else if (f.includes('PRP')) out.push([t, 'prep', 'so that'])
      else if (s.tag === 'P' && f.includes('P') && PREP_EN[t[0]]) out.push([t, 'prep', PREP_EN[t[0]]])
      else if (/^[وف]/.test(t)) out.push([t, 'and', t[0] === 'و' ? 'and' : 'so'])
      else out.push([t, 'more', ''])
    } else if (f.includes('SUFF')) {
      if (!f.includes('PRON')) { glue(t); continue }
      const pg = pgnOf(f)
      if (stem.tag === 'V' && !subj && pgnOf(stem.f) !== '3MS' && pg === pgnOf(stem.f)) { subj = true; out.push([t, 'subj', SUBJ[pg] ?? '']); continue }
      out.push([t, 'end', PRON_EN[pg] ?? ''])
    } else if (s === stem) out.push([t, 'word', wordEn(w)])
    else glue(t)
  }
  // a prefix-only piece glued before the word (هَٰ in هَٰذَا) or a silent one: fold empties into the next piece
  for (let i = out.length - 2; i >= 0; i--) if (!out[i][2] && out[i][1] === 'more') { out[i + 1][0] = out[i][0] + out[i + 1][0]; out.splice(i, 1) }
  return out
}

// ---- one word, several meanings: hand-picked, each meaning matched to the verses where quran.com's gloss says so
// [lemma, [meaning, gloss regex, note?]…]
const SENSES = [
  ['آيَة', ['a sign', /sign/], ['a verse', /verse/, 'a verse of the Quran']],
  ['أَمْر', ['a command', /command|order/], ['a matter, an affair', /matter|affair/]],
  ['دِين', ['religion, way of life', /religion/], ['judgment, recompense', /judg/, 'يَوْمِ ٱلدِّينِ: the Day of Judgment']],
  ['أَهْل', ['people (of a place or a book)', /people/], ['family', /family|household/]],
  ['يَد', ['a hand', /hand/], ['before, in front of', /before/, 'with بَيْنَ: بَيْنَ يَدَيْهِ “before him”']],
  ['كِتاب', ['a book, scripture', /book|scripture/], ['a record of deeds', /record/]],
  ['حَقّ', ['the truth', /truth/], ['a right, a duty', /\bright\b|duty|due/]],
  ['أَرْض', ['the earth', /earth/], ['a land, a country', /land/]],
  ['سَماء', ['the heavens', /heaven/], ['the sky', /sky/]],
  ['نَفْس', ['a soul, a life', /soul|life|lives/], ['oneself', /self|selves/, 'with an ending: أَنفُسَهُمْ “themselves”']],
  ['ذِكْر', ['remembrance', /remembrance/], ['a reminder, a message', /reminder|message/]],
  ['عَيْن', ['an eye', /eye/], ['a spring of water', /spring/]],
  ['ضَرَبَ', ['he struck', /strik|struck/], ['he set forth (an example)', /set(s)? forth/], ['he travelled', /travel/, 'ضَرَبَ فِي ٱلْأَرْضِ “struck in the land”: travelled']],
  ['كانَ', ['he was', /^(?:and )?(?:he |it )?was$/], ['he used to', /used/], ['he is (always)', /^(?:and )?is$/, 'كَانَ ٱللَّهُ غَفُورًا: Allah is ever Forgiving']],
  ['قَضَى', ['he decreed', /decree/], ['he judged', /judge/], ['he completed', /complet|finish|fulfil/]],
  ['صَلاة', ['the prayer', /prayer/], ['blessings', /blessing/, 'from Allah on His servants']],
  ['سَبِيل', ['a way, a path', /\bway\b|path/], ['the traveller', /wayfarer/, 'ٱبْنَ ٱلسَّبِيلِ “son of the road”']],
  ['رُوح', ['the spirit', /spirit|soul/], ['inspiration', /inspiration/]],
  // found with the dictionary (scripts/build-dict.mjs): two of its meanings each match many verse glosses
  ['جَنَّة', ['a garden', /garden/], ['Paradise', /paradise/, 'ٱلْجَنَّة “the Garden”']],
  ['يَمِين', ['the right (hand, side)', /right/], ['an oath', /oath/]],
  ['أَخَذَ', ['he took', /\btook|\btake|\btaken/], ['he seized (to punish)', /seiz|caught/]],
  ['بَعَثَ', ['he raised (to life)', /rais|resurrect/], ['he sent', /\bsent|\bsend/]],
  ['لِسان', ['a tongue', /tongue/], ['a language', /language/]],
  ['جِنَّة', ['madness', /madness|insan/], ['the jinn', /jinn/]],
  ['ذَكَرَ', ['he remembered', /remember/], ['he mentioned', /mention/]],
]
const sensesFor = new Map(SENSES.map(([l, ...ss]) => [l.normalize('NFD'), ss])) // NFD: shadda and vowel order differ between sources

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
    // a basic "he did" form glossed another way ("does", "has taken", "is guided"): put it in the past too
    else if (!w.need && !/^\(?(?:i|we|you|she|it|they|those who|who)\)?\s/i.test(w.en) && skel0(w.form) === skel0(w.lemma)) { const p = pastGloss(w.en, dict[w.id]?.m); if (p) w.en = 'he ' + p }
    if (!w.need && VERB_EN[w.lemma]) w.en = VERB_EN[w.lemma]
  }
  if (dict[w.id]?.m?.length) w.dict = dict[w.id].m; else delete w.dict

  if (w.form !== before) changed++

  // several meanings: one short verse for each
  delete w.senses
  const ss = sensesFor.get(w.lemma?.normalize('NFD'))
  if (ss) {
    const got = []
    for (const [en, re, note] of ss) {
      const hit = os.filter(o => re.test(o.en.toLowerCase()) && !o.cats.includes('x')).sort((a, b) => (Math.min(a.cats.length, 1) - Math.min(b.cats.length, 1)) || (a.len - b.len))[0]
      if (hit) got.push({ en, ...(note ? { note } : {}), ref: hit.ref, f: hit.f, gl: hit.en })
    }
    if (got.length >= 2) { w.senses = got; w.en = got[0].en } // the word's main meaning first
    else console.warn('senses: fewer than 2 found for', w.lemma)
  }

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
    forms.push({ id: nextId++, of: w.id, parts: partsOf(b.segs, w), form: f, tr: mostCommon(g.os.map(o => o.tr)) || b.tr, en: formEn(w, g), cats: g.cats, n: g.os.length, au: b.au, ex: [...new Set(g.os.sort((x, y) => x.len - y.len).map(o => o.ref))].slice(0, 3) })
  }
}

// ---- little words with the same English meaning (three words for "when", several for "not"): a gloss that tells them
// apart, a note on when each is used (with a short Quran example), and `same` linking each group, so the learner meets
// them side by side. Keyed by word id; checked against the corpus glosses.
const LITTLE = [
  [[2, 'from, of', 'Where something starts, or what it is part of: مِنَ ٱلنَّاسِ “of the people”'],
   [22, 'away from, about', 'Moving away from something, or talking about it: عَنِ ٱلسَّاعَةِ “about the Hour”'],
   [535, 'from near', 'From the very presence of: مِن لَّدُنكَ “from You”']],
  [[5, 'no, does not', 'Says no to the present, or forbids: لَا رَيْبَ “no doubt”'],
   [15, 'not, was not', 'Says no, often to the past: مَا كَانَ “it was not”'],
   [31, 'did not', 'With a present-form verb it means the past: لَمْ يَلِدْ “He did not beget”'],
   [105, 'will never', 'Says no to the future: لَن تَرَىٰنِى “you will never see Me”'],
   [114, 'he is not, it is not', 'A verb for “is not”: لَيْسَ كَمِثْلِهِۦ شَىْءٌ “there is nothing like Him”'],
   [73, 'other than', 'A noun meaning “other than, not”: غَيْرِ ٱلْمَغْضُوبِ “not of those who earned anger”'],
   [764, 'not yet', 'لَمَّا يَدْخُلِ ٱلْإِيمَـٰنُ “faith has not yet entered”']],
  [[25, 'when, whenever', 'For what will happen: إِذَا جَآءَ نَصْرُ ٱللَّهِ “when the help of Allah comes”'],
   [51, 'back when', 'For the past, often “remember when”: وَإِذْ قَالَ رَبُّكَ “and when your Lord said”'],
   [72, 'once, when', 'When one thing happened, the next followed: فَلَمَّا جَآءَهُم “then once it came to them”'],
   [883, 'when?', 'Asks when: مَتَىٰ هَـٰذَا ٱلْوَعْدُ “when is this promise?”']],
  [[17, 'if', 'A real possibility: إِن كُنتُمْ “if you are”'],
   [55, 'if only, had', 'Something that did not or will not happen: لَوْ شَآءَ ٱللَّهُ “had Allah willed”']],
  [[19, 'to, that', 'Before a verb: أَن تَقُولُوا۟ “that you say”'],
   [29, 'that, that indeed', 'Before a noun or an ending: أَنَّ ٱللَّهَ “that Allah”'],
   [829, 'so that', 'A purpose: لِّكَيْلَا تَحْزَنُوا۟ “so that you would not grieve”']],
  [[33, 'then, after that', 'Next in order, often after a while'],
   [347, 'then, in that case', 'A result: إِنَّآ إِذًا لَّمِنَ ٱلظَّـٰلِمِينَ “then we would be of the wrongdoers”']],
  [[40, 'or', 'One or the other'],
   [81, 'or else?', 'In questions: أَمْ لَمْ تُنذِرْهُمْ “or did you not warn them?”']],
  [[90, 'nay, rather', 'Corrects what came before: بَلْ أَحْيَآءٌ “rather, they are alive”'],
   [335, 'no indeed, never', 'A strong “no!”']],
  [[127, 'how', 'Asks how: كَيْفَ تَكْفُرُونَ “how can you disbelieve?”'],
   [378, 'how, from where', 'How, or from where: أَنَّىٰ لَكِ هَـٰذَا “from where is this for you?”']],
  [[10, 'what', 'What, that which: مَا فِى ٱلسَّمَـٰوَٰتِ “what is in the heavens”'],
   [53, 'which, any', 'Picks one: أَيُّكُمْ أَحْسَنُ عَمَلًا “which of you is best in deed”'],
   [397, 'what is it that', 'A question: مَاذَآ أَرَادَ ٱللَّهُ “what did Allah intend?”']],
]
for (const w of words) { delete w.note; delete w.same; delete w.own }
for (const grp of LITTLE) for (const [id, en, note] of grp) {
  const w = byId.get(id)
  if (!w) throw new Error(`LITTLE: no word ${id}`)
  w.en = en; w.note = note; w.same = grp.map(g => g[0]).filter(x => x !== id)
}

// ---- words the corpus files under one lemma that a learner meets as separate words: every pointing word is under ذا
// (هَٰذَا this, ذَٰلِكَ that, أُولَٰئِكَ those …) and ٱلَّذِينَ / ٱلَّتِى are under ٱلَّذِى. The word becomes one of them
// (its base) with its own count (`own`) and verses; the others become its forms, appended so no existing id moves.
// Spellings are matched on their letters, with وَ / فَ / بِ / كَ / لِ / أَ allowed in front (وَأُولَٰٓئِكَ, كَذَٰلِكَ).
// (the small alif counts as an alif: ٱلَّتِى "who (f)" and ٱلَّـٰتِى "who (f, pl)" are different words)
const letters = f => f.normalize('NFC').replace(/\u0670/g, 'ا').replace(/[\u064B-\u065F\u06D6-\u06ED\u0640]/g, '').replace(/[ٱأإآ]/g, 'ا').replace(/ى/g, 'ي')
const spelled = (o, key) => new RegExp(`^(?:[وف]?[بكل]?|ا)?${key}$`).test(letters(o.f))
const FAMILIES = [
  { id: 12, base: ['هاذا', 'this', 'Points to something near. For far: ذَٰلِكَ “that”.'], cats: [],
    forms: [['ذالك', 'that'], ['هاذه', 'this, feminine'], ['تلك', 'that, feminine'], ['هاؤلاء', 'these'], ['اولائك', 'those']] },
  { id: 8, base: ['الذي', 'the one who, which', 'Points to someone by what they did: ٱلَّذِى خَلَقَ “the One who created”'], cats: ['fem'],
    forms: [['التي', 'she who, which']] },
]
for (const fam of FAMILIES) {
  const w = byId.get(fam.id), os = occ.get(fam.id) ?? []
  const [key, en, note] = fam.base
  const mine = os.filter(o => spelled(o, key)), plainMine = mine.filter(o => letters(o.f) === key)
  if (plainMine.length < 5) throw new Error(`family ${fam.id}: too few ${key}`)
  const f = mostCommon(plainMine.map(o => o.f)), b = bestOcc(plainMine.filter(o => o.f === f))
  w.form = f; w.tr = mostCommon(plainMine.map(o => o.tr)) || b.tr; w.au = b.au; w.hasAudio = true; delete w.need
  w.en = en; w.note = note; w.own = mine.length
  // verses with this word and no other word of the family (so the card highlights only it)
  const onlyMine = new Set(os.filter(o => !spelled(o, key)).map(o => o.ref))
  w.ex = [...new Set(mine.filter(o => !onlyMine.has(o.ref) && o.len <= 10).sort((x, y) => x.len - y.len).map(o => o.ref))].slice(0, 5)
  for (const [k, fen] of fam.forms) {
    if (forms.some(x => x.of === fam.id && letters(x.form) === k)) continue
    const fo = os.filter(o => spelled(o, k)), fp = fo.filter(o => letters(o.f) === k)
    if (fp.length < 3) throw new Error(`family ${fam.id}: too few ${k}`)
    const ff = mostCommon(fp.map(o => o.f)), fb = bestOcc(fp.filter(o => o.f === ff))
    const cats = k === 'التي' ? ['fem'] : []
    forms.push({ id: nextId++, of: fam.id, parts: [[ff, 'word', fen]], form: ff, tr: mostCommon(fp.map(o => o.tr)) || fb.tr, en: fen, cats, n: fo.length, au: fb.au,
      ex: [...new Set(fp.sort((x, y) => x.len - y.len).map(o => o.ref))].slice(0, 3) })
  }
  console.log(`family ${w.form} ${w.own}/${w.freq}:`, forms.filter(x => x.of === fam.id).map(x => `${x.form} ${x.en} ${x.n} [${x.id}]`).join(' · '))
}

// ---- dictionary-style meanings, reviewed word by word (scripts/glosses-en.json, id → meaning): the corpus's
// word-by-word glosses follow one verse's wording ("any protector", "all praises", "of Eden"); these give the word's
// own meaning in the shape of the Arabic shown. Little words (LITTLE), several-meaning words and names keep theirs.
const GL = fs.existsSync('scripts/glosses-en.json') ? JSON.parse(fs.readFileSync('scripts/glosses-en.json', 'utf8')) : {}
const littleIds = new Set(LITTLE.flat().map(x => x[0]))
let nGl = 0
for (const w of words) {
  const g = GL[w.id]
  if (!g || w.senses || littleIds.has(w.id) || w.own != null || w.pos === 'PN' || g === w.en) continue
  w.en = g; nGl++
}
for (const f of forms) {
  const b = byId.get(f.of), g = GL[f.id]
  if (g && g !== f.en && b.own == null) { f.en = g; nGl++ }
  // the word's own piece reads the base's meaning
  if (b.own == null) f.parts = f.parts.map(p => p[1] === 'word' ? [p[0], 'word', wordEn(b)] : p)
}
// dictionary headwords carry no "a/an": ءَايَةً is "sign", not "a sign"
const noArticle = s => s.split(', ').map(x => x.replace(/^((?:and|then|with|for|like|so) )?(?:a|an) /i, '$1')).join(', ')
let nArt = 0
for (const w of words) {
  if (littleIds.has(w.id)) continue
  const e = noArticle(w.en); if (e !== w.en) { w.en = e; nArt++ }
  for (const s of w.senses ?? []) s.en = noArticle(s.en)
}
for (const f of forms) {
  const b = byId.get(f.of), e = noArticle(f.en); if (e !== f.en) { f.en = e; nArt++ }
  if (b.own == null) f.parts = f.parts.map(p => p[1] === 'word' ? [p[0], 'word', wordEn(b)] : p)
}
console.log('dictionary meanings applied:', nGl, '· articles dropped:', nArt)

// ---- tags for the grammar steps that explain but don't block a word (`gram`; placed by build-curriculum.mjs):
// vf = derived verb pattern (II–X, `vf` = its number), neg = a "not" word, idafa = a noun mostly heard as "the X of …"
const NEG = new Set([5, 15, 31, 105, 114])
const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII']
for (const w of words) {
  delete w.gram; delete w.vf
  const os = occ.get(w.id) ?? [], gram = []
  if (w.pos === 'V' && os.length) {
    const n = new Map(); for (const o of os) if (o.vf) n.set(o.vf, (n.get(o.vf) ?? 0) + 1)
    const vf = [...n].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 1
    if (vf > 1 && ROMAN[vf]) { w.vf = vf; gram.push('vf') }
  }
  if (NEG.has(w.id)) gram.push('neg')
  if (w.id === 12) gram.push('dem') // هَٰذَا: this / that, near and far (its forms are the other pointing words)
  if (w.pos === 'N' && os.length) { const k = os.filter(o => o.idf).length; if (k >= 5 && k >= 0.3 * os.length) gram.push('idafa') }
  if (gram.length) w.gram = gram
}
console.log('grammar tags', ['vf', 'neg', 'idafa'].map(g => `${g} ${words.filter(w => w.gram?.includes(g)).length}`).join(', '))

// ---- look-alikes: course words written with the same letters (مَا what / مَا not, مِن from / مَن who, عَلِمَ / عِلْم):
// taught side by side, so the difference is learned at the same time
const skel = f => f.normalize('NFC').replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '').replace(/ٱ/g, 'ا')
const groupsA = new Map()
for (const w of words.slice(0, 1600)) {
  delete w.alike
  if (w.femOf || !w.form || w.need) continue
  const k = skel(w.form)
  if (k.length < 2) continue
  ;(groupsA.get(k) ?? groupsA.set(k, []).get(k)).push(w)
}
let nAlike = 0
for (const g of groupsA.values()) {
  const gs = g.filter((w, i) => g.findIndex(x => x.en.toLowerCase() === w.en.toLowerCase()) === i).sort((a, b) => b.freq - a.freq).slice(0, 3)
  if (gs.length < 2) continue
  for (const w of gs) w.alike = gs.filter(x => x !== w).map(x => x.id)
  nAlike++
}
console.log('look-alike groups:', nAlike, '· words with several meanings:', words.filter(w => w.senses).length)

fs.writeFileSync('public/data/words.json', JSON.stringify(words))
fs.writeFileSync('public/data/forms.json', JSON.stringify(forms))
// ---- every verse word in pieces (tap a word in a verse): token[4] = parts, when it has more than one piece
let nParts = 0
for (let c = 1; c <= 114; c++) {
  const file = `public/data/verses/${c}.json`, vs = JSON.parse(fs.readFileSync(file, 'utf8'))
  for (const v of vs) v.w.forEach((t, i) => {
    t.length = Math.min(t.length, 4)
    const segs = morph.get(`${c}:${v.n}:${i + 1}`), w = byId.get(t[1])
    if (!segs || !w || segs.length < 2) return
    const ps = partsOf(segs, w)
    // the app fills in "the" and the word's own gloss (smaller files)
    if (ps.length > 1) { while (t.length < 4) t.push(''); t.push(ps.map(([ar, k, en]) => k === 'word' || k === 'the' ? [ar, k] : [ar, k, en])); nParts++ }
  })
  fs.writeFileSync(file, JSON.stringify(vs))
}
console.log('verse words in pieces:', nParts)
console.log(`base forms changed for ${changed} words; ${noPlain} words never recited in their basic form (they need grammar first); ${forms.length} forms`)
console.log('feminine words paired:', [...femsOf.values()].flat().length)
console.log('forms per grammar:', JSON.stringify(catCount))
const show = id => { const w = byId.get(id); return `${w.form} ${w.tr} "${w.en}"${w.need ? ` [needs ${w.need}]` : ''} → ${forms.filter(f => f.of === id).map(f => `${f.form} "${f.en}" [${f.cats}]`).join(', ')}` }
for (const id of words.slice(0, 30).map(w => w.id)) console.log(show(id))
const top1200 = words.slice(0, 1200)
const needs = top1200.filter(w => w.need)
console.log('top 1200 that need grammar first:', needs.length, JSON.stringify(Object.fromEntries(Object.entries(Object.groupBy(needs, w => w.need.join('+'))).map(([k, v]) => [k, v.length]))))
console.log(needs.slice(0, 30).map(w => `${w.form} "${w.en}" [${w.need}]`).join(' · '))
