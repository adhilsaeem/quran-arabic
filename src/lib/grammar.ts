// The short grammar steps of the course (lesson kind 'grammar' in curriculum.json, placed by scripts/build-curriculum.mjs).
// Each one explains a single change to a word in two or three cards, then checks it on forms of words the learner knows.
// Until a step is done, the forms it explains don't appear: every word is first taught in its basic form.
import { bare, gloss, mlData, type Lesson, type Word } from './data'
import type { Data } from './DataContext'
import type { Item, Opt } from './exercises'
import type { State } from './game'
import { t } from './i18n'

/** one worked example: basic form → changed form */
export interface RuleEx { from: string; fromEn: string; to: string; toEn: string; tr: string }
export interface Rule { title: string; body: string; ex: RuleEx[] }
export interface Grammar { id: string; cat: string; title: string; short: string; rules: Rule[] }

const ex = (from: string, fromEn: string, to: string, toEn: string, tr: string): RuleEx => ({ from, fromEn, to, toEn, tr })

export const GRAMMAR: Grammar[] = [
  { id: 'g-the', cat: 'def', title: '“The”: al-', short: 'al- = the', rules: [
    { title: 'al- means “the”', body: 'Arabic has no separate word for “the”. It is joined to the front of the word as ٱلْ (al-).', ex: [
      ex('أَرْض', 'earth', 'ٱلْأَرْض', 'the earth', 'al-arḍ'), ex('كِتَاب', 'a book', 'ٱلْكِتَاب', 'the Book', 'al-kitāb')] },
    { title: 'Sometimes the l is silent', body: 'Before letters like s, sh, n, r and t, the l is not said: the next letter is doubled instead (shadda ّ).', ex: [
      ex('سَمَاء', 'sky', 'ٱلسَّمَاء', 'the sky', 'as-samāʾ'), ex('نَار', 'fire', 'ٱلنَّار', 'the fire', 'an-nār')] },
  ] },
  { id: 'g-and', cat: 'and', title: '“And”: wa-, fa-', short: 'wa- = and', rules: [
    { title: 'wa- means “and”', body: 'وَ (wa) is written joined to the next word. فَ (fa) is “and so, then”.', ex: [
      ex('لَا', 'not', 'وَلَا', 'and not', 'wa-lā'), ex('ٱللَّه', 'Allah', 'وَٱللَّه', 'and Allah', 'wa-llāh')] },
    { title: 'The word itself stays the same', body: 'Take wa- or fa- off the front and the word you know is underneath.', ex: [
      ex('إِذَا', 'when', 'فَإِذَا', 'then when', 'fa-idhā')] },
  ] },
  { id: 'g-prep', cat: 'prep', title: 'With, for, like: bi-, li-, ka-', short: 'bi- li- ka-', rules: [
    { title: 'Three little words join on', body: 'بِ (bi) “with, by, in”, لِ (li) “for, to” and كَ (ka) “like” are written joined to the next word.', ex: [
      ex('مَاء', 'water', 'بِمَاء', 'with water', 'bi-māʾ'), ex('مُؤْمِن', 'a believer', 'لِمُؤْمِن', 'for a believer', 'li-muʾmin')] },
    { title: 'li- + al- = lil-', body: 'With “the”, li- and al- merge: لِلْ (lil-).', ex: [
      ex('ٱلنَّاس', 'the people', 'لِلنَّاس', 'for the people', 'lin-nās')] },
  ] },
  { id: 'g-plural', cat: 'pl', title: 'More than one: plurals', short: 'plurals', rules: [
    { title: 'Add -ūn / -īn', body: 'Many words for people add ـُونَ (-ūna) or ـِينَ (-īna).', ex: [
      ex('مُؤْمِن', 'a believer', 'مُؤْمِنِينَ', 'believers', 'muʾminīna'), ex('كَافِر', 'a disbeliever', 'كَافِرُونَ', 'disbelievers', 'kāfirūna')] },
    { title: 'Add -āt', body: 'Many other words, often those ending in ة (-a), end in ـَات (-āt).', ex: [
      ex('ءَايَة', 'a sign', 'ءَايَات', 'signs, verses', 'āyāt'), ex('جَنَّة', 'a garden', 'جَنَّات', 'gardens', 'jannāt')] },
    { title: 'Or change inside', body: 'Many plurals reshape the word around its root letters (“broken plurals”). Learn them as you meet them.', ex: [
      ex('يَوْم', 'a day', 'أَيَّام', 'days', 'ayyām'), ex('رَسُول', 'a messenger', 'رُسُل', 'messengers', 'rusul')] },
  ] },
  { id: 'g-pron', cat: 'pron', title: 'My, your, his: endings', short: '-ī -ka -hu', rules: [
    { title: 'Owners are endings', body: '“My”, “your”, “his” are endings on the word: ـِي (-ī) my, ـكَ (-ka) your, ـهُ (-hu) his, ـهَا (-hā) her.', ex: [
      ex('رَبّ', 'Lord', 'رَبِّي', 'my Lord', 'rabbī'), ex('رَبّ', 'Lord', 'رَبُّكَ', 'your Lord', 'rabbuka')] },
    { title: 'Plural owners', body: 'ـنَا (-nā) our, ـكُمْ (-kum) your (all), ـهُمْ (-hum) their. On little words they mean “me, you, them”.', ex: [
      ex('رَبّ', 'Lord', 'رَبَّنَا', 'our Lord', 'rabbanā'), ex('عَلَى', 'on', 'عَلَيْهِمْ', 'on them', 'ʿalayhim')] },
  ] },
  { id: 'g-past', cat: 'past', title: 'I did, they did', short: 'past endings', rules: [
    { title: 'The basic verb is “he did”', body: 'قَالَ is “he said”. Other people are endings on the same verb.', ex: [
      ex('قَالَ', 'he said', 'قَالُوا', 'they said', 'qālū'), ex('قَالَ', 'he said', 'قُلْنَا', 'we said', 'qulnā')] },
    { title: 'I, you, we', body: 'ـتُ (-tu) I, ـتَ (-ta) you, ـتُمْ (-tum) you all, ـنَا (-nā) we.', ex: [
      ex('خَلَقَ', 'he created', 'خَلَقْنَا', 'we created', 'khalaqnā'), ex('كَانَ', 'he was', 'كُنْتُمْ', 'you all were', 'kuntum')] },
  ] },
  { id: 'g-fem', cat: 'fem', title: 'She, her: feminine forms', short: 'feminine -a, -at', rules: [
    { title: 'ـَة makes it feminine', body: 'A word that describes someone adds ة (-a) for a woman.', ex: [
      ex('مُؤْمِن', 'a believer', 'مُؤْمِنَة', 'a believing woman', 'muʾmina'), ex('مُشْرِك', 'a polytheistic man', 'مُشْرِكَة', 'a polytheistic woman', 'mushrika')] },
    { title: 'Women, more than one: -āt', body: 'For a group of women, ة becomes ـَات (-āt).', ex: [
      ex('مُؤْمِن', 'a believer', 'مُؤْمِنَات', 'believing women', 'muʾmināt')] },
    { title: 'She did: -at', body: 'A verb adds ـَتْ (-at) for “she”. Arabic also says “she” for things and for groups of things: تَجْرِي “it flows” (rivers).', ex: [
      ex('قَالَ', 'he said', 'قَالَتْ', 'she said', 'qālat'), ex('كَانَ', 'he was', 'كَانَتْ', 'she/it was', 'kānat')] },
  ] },
  { id: 'g-dual', cat: 'du', title: 'Two of them', short: '-ān / -ayn', rules: [
    { title: 'Exactly two', body: 'Arabic has a form for two: ـَانِ (-āni) or ـَيْنِ (-ayni).', ex: [
      ex('جَنَّة', 'a garden', 'جَنَّتَانِ', 'two gardens', 'jannatāni'), ex('زَوْج', 'one of a pair', 'زَوْجَيْنِ', 'a pair', 'zawjayni')] },
  ] },
  { id: 'g-pres', cat: 'pres', title: 'He does: the present', short: 'ya-…', rules: [
    { title: 'Letters in front', body: 'The present tense adds a letter in front: يَـ (ya-) he, تَـ (ta-) you or she, أَ (a-) I, نَـ (na-) we.', ex: [
      ex('عَلِمَ', 'he knew', 'يَعْلَمُ', 'he knows', 'yaʿlamu'), ex('عَلِمَ', 'he knew', 'نَعْلَمُ', 'we know', 'naʿlamu')] },
    { title: 'They do, you all do', body: 'For “they” and “you all” it also ends in ـُونَ (-ūna).', ex: [
      ex('عَلِمَ', 'he knew', 'يَعْلَمُونَ', 'they know', 'yaʿlamūna'), ex('قَالَ', 'he said', 'يَقُولُونَ', 'they say', 'yaqūlūna')] },
    { title: 'sa- = will', body: 'سَـ (sa-) or سَوْفَ in front of a present verb means “will”.', ex: [
      ex('عَلِمَ', 'he knew', 'سَيَعْلَمُونَ', 'they will know', 'sa-yaʿlamūna')] },
  ] },
  { id: 'g-cmd', cat: 'cmd', title: 'Do! Commands', short: 'commands', rules: [
    { title: 'Drop the front letter', body: 'A command is the present verb without its front letter (an ٱ is added when needed to start the word).', ex: [
      ex('قَالَ', 'he said', 'قُلْ', 'say!', 'qul'), ex('عَبَدَ', 'he worshipped', 'ٱعْبُدُوا', 'worship! (all of you)', 'uʿbudū')] },
  ] },
  { id: 'g-pass', cat: 'pass', title: 'It was done: the passive', short: 'u-…-i', rules: [
    { title: 'Was done', body: 'Change the vowels to u…i and “he did” becomes “it was done”. You will hear it often: قِيلَ “it was said”.', ex: [
      ex('أَنزَلَ', 'he sent down', 'أُنزِلَ', 'it was sent down', 'unzila'), ex('ءَاتَى', 'he gave', 'أُوتِيَ', 'he was given', 'ūtiya')] },
  ] },
  // explained just in time but blocking nothing (curriculum `soft`): no lesson of their own, no forms behind them
  { id: 'g-dem', cat: 'dem', title: 'This and that', short: 'hādhā · dhālika', rules: [
    { title: 'Near and far', body: 'هَٰذَا points to something near: “this”. ذَٰلِكَ points further away: “that”. Each has its own feminine.', ex: [
      ex('هَٰذَا', 'this', 'ذَٰلِكَ', 'that', 'dhālika'), ex('هَٰذِهِ', 'this (f)', 'تِلْكَ', 'that (f)', 'tilka')] },
    { title: 'More than one', body: 'For people (and groups) there is one word for many, whatever the gender: هَٰؤُلَاءِ near, أُولَٰئِكَ far.', ex: [
      ex('هَٰذَا', 'this', 'هَٰؤُلَاءِ', 'these', 'hāʾulāʾi'), ex('ذَٰلِكَ', 'that', 'أُولَٰئِكَ', 'those', 'ulāʾika')] },
    { title: 'This book, this is a book', body: 'Before a noun with ٱلْ it means “this …”; before a noun without ٱلْ it makes a sentence: “this is …”.', ex: [
      ex('ٱلْكِتَاب', 'the Book', 'ذَٰلِكَ ٱلْكِتَابُ', 'that Book', 'dhālika l-kitāb'), ex('بَلَاغ', 'a message', 'هَٰذَا بَلَاغٌ', 'this is a message', 'hādhā balāgh')] },
  ] },
  { id: 'g-idafa', cat: 'idafa', title: 'Of: two nouns together', short: 'X of Y', rules: [
    { title: 'No word for “of”', body: 'Put a noun right before another and it means “the X of Y”: the iḍāfa.', ex: [
      ex('رَسُول', 'a messenger', 'رَسُولُ ٱللَّهِ', 'the Messenger of Allah', 'rasūlu llāh'), ex('رَبّ', 'Lord', 'رَبُّ ٱلْعَالَمِينَ', 'Lord of the worlds', 'rabbu l-ʿālamīn')] },
    { title: 'The first noun drops al- and -n', body: 'The first noun never takes ٱلْ or the -n ending: the second noun makes it “the”. The second ends in -i.', ex: [
      ex('ٱلْكِتَاب', 'the Book', 'أَهْلُ ٱلْكِتَابِ', 'People of the Book', 'ahlu l-kitāb'), ex('يَوْم', 'a day', 'يَوْمِ ٱلدِّينِ', 'Day of Judgment', 'yawmi d-dīn')] },
    { title: 'Endings work the same way', body: 'رَبِّي “my Lord” is the same idea: the ending takes the place of the second noun.', ex: [
      ex('رَبّ', 'Lord', 'رَبِّي', 'my Lord', 'rabbī'), ex('كِتَاب', 'a book', 'كِتَابَهُ', 'his book', 'kitābahu')] },
  ] },
  { id: 'g-neg', cat: 'neg', title: 'Saying no', short: 'lā mā lam lan', rules: [
    { title: 'Does not: lā', body: 'لَا before a present verb: “does not”. Before a noun: “no …”. Before a command: “don’t!”', ex: [
      ex('يَعْلَمُونَ', 'they know', 'لَا يَعْلَمُونَ', 'they do not know', 'lā yaʿlamūna'), ex('رَيْب', 'doubt', 'لَا رَيْبَ', 'no doubt', 'lā rayba')] },
    { title: 'Did not: mā, lam', body: 'مَا before a past verb: “did not”. لَمْ also means “did not”, but takes the present form.', ex: [
      ex('كَانَ', 'he was', 'مَا كَانَ', 'he was not', 'mā kāna'), ex('يَلِدُ', 'he begets', 'لَمْ يَلِدْ', 'He did not beget', 'lam yalid')] },
    { title: 'Never, is not: lan, laysa', body: 'لَنْ before a present verb: “will never”. لَيْسَ is a verb of its own: “is not”.', ex: [
      ex('تَرَىٰ', 'you see', 'لَن تَرَىٰنِي', 'you’ll never see Me', 'lan tarānī'), ex('كَانَ', 'he was', 'لَيْسَ', 'he is not', 'laysa')] },
  ] },
  { id: 'g-vf', cat: 'vf', title: 'Verb patterns', short: 'forms II–X', rules: [
    { title: 'One root, many verbs', body: 'Most verbs so far are the basic pattern فَعَلَ (form I). Others add a shadda or letters to the root, and change the meaning in regular ways.', ex: [
      ex('عَلِمَ', 'he knew', 'عَلَّمَ', 'he taught', 'ʿallama · II'), ex('نَزَلَ', 'it came down', 'أَنزَلَ', 'he sent down', 'anzala · IV')] },
    { title: 'II and IV: making it happen', body: 'II فَعَّلَ (middle letter doubled) and IV أَفْعَلَ (a- in front) often mean making it happen, or doing it a lot.', ex: [
      ex('خَرَجَ', 'he went out', 'أَخْرَجَ', 'he brought out', 'akhraja · IV'), ex('كَذَبَ', 'he lied', 'كَذَّبَ', 'he denied', 'kadhdhaba · II')] },
    { title: 'V, VIII, X: for yourself', body: 'V تَفَعَّلَ and VIII ٱفْتَعَلَ: doing it to or for yourself. X ٱسْتَفْعَلَ: asking for it.', ex: [
      ex('ذَكَرَ', 'he remembered', 'تَذَكَّرَ', 'he took heed', 'tadhakkara · V'), ex('غَفَرَ', 'he forgave', 'ٱسْتَغْفَرَ', 'he asked forgiveness', 'istaghfara · X')] },
  ] },
]
export const grammarById = new Map(GRAMMAR.map(g => [g.id, g]))
/** A grammar step in the current language: the Malayalam version (scripts/ml-grammar.json, written for Malayalam
 *  readers rather than translated word for word) when Malayalam is on; the examples' Arabic stays. */
export function grammarText(g: Grammar): Grammar {
  const m = mlData()?.grammar?.[g.id]
  if (!m) return g
  return { ...g, title: m.title, short: m.short, rules: g.rules.map((r, i) => {
    const mr = m.rules[i]; if (!mr) return r
    return { title: mr.title, body: mr.body, ex: r.ex.map((e, k) => ({ ...e, fromEn: mr.ex[k]?.fromMl ?? e.fromEn, toEn: mr.ex[k]?.toMl ?? e.toEn })) }
  }) }
}
export const grammarOfCat = new Map(GRAMMAR.map(g => [g.cat, g]))

const shuffle = <T,>(a: readonly T[]) => { const r = [...a]; for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]] } return r }

/**
 * A grammar step: its rule cards, then three checks on forms that show it, of words the learner knows where possible:
 * "Which one means 'the earth'?" with the form, its basic word and other forms as options. The checks are scored but
 * don't count as learning those forms (they come later in a forms lesson, with their own card).
 */
export function buildGrammar(d: Data, s: State, lesson: Lesson): Item[] {
  const g0 = grammarById.get(lesson.id)
  if (!g0) return []
  const g = grammarText(g0)
  const items: Item[] = g.rules.map(r => ({ t: 'rule', grammar: g.title, rule: r }))
  const known = (id: number) => !!s.cards[id]
  const cands = [...d.formsOf.values()].flat().filter(f => f.cats!.length === 1 && f.cats![0] === g.cat && bare(f.form) !== bare(d.byId.get(f.of!)!.form))
  const pickd = [...shuffle(cands.filter(f => known(f.of!))), ...cands.filter(f => !known(f.of!))].slice(0, 3)
  for (const f of pickd) {
    const base = d.byId.get(f.of!)!
    const others = shuffle(cands.filter(x => x.of !== f.of && gloss(x) !== gloss(f))).slice(0, 2)
    const opts: Word[] = [f, base, ...others]
    const options: Opt[] = shuffle(opts).map(w => ({ id: String(w.id), ar: w.form }))
    items.push({ t: 'choice', kind: 'grammar', prompt: t('Which one means…'), text: gloss(f), options, answer: String(f.id) })
  }
  return items
}
