import type { Unit } from './data'

export interface Letter { ch: string; name: string; tr: string; hint: string; joins: boolean }
const L = (ch: string, name: string, tr: string, hint: string, joins = true): Letter => ({ ch, name, tr, hint, joins })

export const LETTERS: Letter[] = [
  L('ا', 'alif', 'a', 'long ā, or a seat for a vowel', false), L('ب', 'bā’', 'b', 'b as in "bed" · one dot below'),
  L('ت', 'tā’', 't', 't as in "tea" · two dots above'), L('ث', 'thā’', 'th', 'th as in "think" · three dots above'),
  L('ج', 'jīm', 'j', 'j as in "jam"'), L('ح', 'ḥā’', 'ḥ', 'a breathy h from the throat'),
  L('خ', 'khā’', 'kh', 'kh as in Scottish "loch"'), L('د', 'dāl', 'd', 'd as in "door"', false),
  L('ذ', 'dhāl', 'dh', 'th as in "this"', false), L('ر', 'rā’', 'r', 'a rolled r', false),
  L('ز', 'zāy', 'z', 'z as in "zoo"', false), L('س', 'sīn', 's', 's as in "sun"'),
  L('ش', 'shīn', 'sh', 'sh as in "shoe"'), L('ص', 'ṣād', 'ṣ', 'a heavy s'),
  L('ض', 'ḍād', 'ḍ', 'a heavy d'), L('ط', 'ṭā’', 'ṭ', 'a heavy t'),
  L('ظ', 'ẓā’', 'ẓ', 'a heavy th as in "this"'), L('ع', 'ʿayn', 'ʿ', 'a squeeze deep in the throat'),
  L('غ', 'ghayn', 'gh', 'a gargled r, like French "r"'), L('ف', 'fā’', 'f', 'f as in "fish"'),
  L('ق', 'qāf', 'q', 'a k from the back of the throat'), L('ك', 'kāf', 'k', 'k as in "kite"'),
  L('ل', 'lām', 'l', 'l as in "lamp"'), L('م', 'mīm', 'm', 'm as in "moon"'),
  L('ن', 'nūn', 'n', 'n as in "noon" · one dot above'), L('ه', 'hā’', 'h', 'h as in "house"'),
  L('و', 'wāw', 'w', 'w as in "water", or long ū', false), L('ي', 'yā’', 'y', 'y as in "yes", or long ī · two dots below'),
]
export const letterOf = new Map(LETTERS.map(l => [l.ch, l]))

/** Letters that are easy to confuse: the same shape, told apart by dots. */
export const LOOKALIKES = ['بتثني', 'جحخ', 'دذ', 'رز', 'سش', 'صض', 'طظ', 'عغ', 'فق', 'كل', 'هم', 'او']
export const lookalikesOf = (ch: string) => [...(LOOKALIKES.find(g => g.includes(ch)) ?? ch)].filter(c => c !== ch)

const ZWJ = '‍'
/** The four shapes of a letter. Letters that do not join to the left keep their isolated/final shape at the start and in the middle. */
export function forms(l: Letter) {
  return { isolated: l.ch, initial: l.joins ? l.ch + ZWJ : l.ch, medial: l.joins ? ZWJ + l.ch + ZWJ : ZWJ + l.ch, final: ZWJ + l.ch }
}

export const MARKS = [
  { mark: 'َ', name: 'fatḥa', v: 'a', hint: 'a small stroke above: short "a"' },
  { mark: 'ِ', name: 'kasra', v: 'i', hint: 'a small stroke below: short "i"' },
  { mark: 'ُ', name: 'ḍamma', v: 'u', hint: 'a small wāw above: short "u"' },
  { mark: 'ْ', name: 'sukūn', v: '', hint: 'a small circle: no vowel' },
  { mark: 'ً', name: 'tanwīn', v: 'an', hint: 'a doubled vowel adds -n: "an", "in", "un"' },
  { mark: 'ّ', name: 'shadda', v: '', hint: 'a small w: the letter is doubled' },
]
export const LONG = [
  { after: 'َ', ch: 'ا', v: 'ā' }, { after: 'ِ', ch: 'ي', v: 'ī' }, { after: 'ُ', ch: 'و', v: 'ū' },
]

export interface LetterLesson { id: string; title: string; kind: 'letters' | 'forms' | 'vowels' | 'long' | 'read'; letters: string }
export const LETTER_LESSONS: LetterLesson[] = [
  { id: 'a1', title: 'Dots make the difference', kind: 'letters', letters: 'ابتثني' },
  { id: 'a2', title: 'The j-h-kh family', kind: 'letters', letters: 'جحخدذ' },
  { id: 'a3', title: 'R, z, s and sh', kind: 'letters', letters: 'رزسشصض' },
  { id: 'a4', title: 'Heavy letters', kind: 'letters', letters: 'طظعغفق' },
  { id: 'a5', title: 'The last letters', kind: 'letters', letters: 'كلمهو' },
  { id: 'a6', title: 'Letters change shape', kind: 'forms', letters: 'بجسعفكلمنهي' },
  { id: 'a7', title: 'Short vowels', kind: 'vowels', letters: 'بتدرسكلمن' },
  { id: 'a8', title: 'Long vowels', kind: 'long', letters: 'بتدرسكلمن' },
  { id: 'a9', title: 'Read real words', kind: 'read', letters: '' },
]
export const letterLesson = new Map(LETTER_LESSONS.map(l => [l.id, l]))

export const LETTERS_UNIT: Unit = {
  id: 0, title: 'Read the Arabic letters',
  lessons: LETTER_LESSONS.map(l => ({ id: l.id, kind: 'letters', title: l.title, words: [], review: [] })),
}
