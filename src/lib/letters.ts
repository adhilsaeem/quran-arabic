import type { Unit } from './data'
import { lk } from './i18n'

export interface Letter { ch: string; name: string; tr: string; hint: string; joins: boolean }
const L = (ch: string, name: string, tr: string, hint: string, joins = true): Letter => ({ ch, name, tr, hint, joins })

export const LETTERS: Letter[] = [
  L('ا', 'alif', 'a', lk('long ā, or a seat for a vowel'), false), L('ب', 'bā’', 'b', lk('b as in "bed" · one dot below')),
  L('ت', 'tā’', 't', lk('t as in "tea" · two dots above')), L('ث', 'thā’', 'th', lk('th as in "think" · three dots above')),
  L('ج', 'jīm', 'j', lk('j as in "jam"')), L('ح', 'ḥā’', 'ḥ', lk('a breathy h from the throat')),
  L('خ', 'khā’', 'kh', lk('kh as in Scottish "loch"')), L('د', 'dāl', 'd', lk('d as in "door"'), false),
  L('ذ', 'dhāl', 'dh', lk('th as in "this"'), false), L('ر', 'rā’', 'r', lk('a rolled r'), false),
  L('ز', 'zāy', 'z', lk('z as in "zoo"'), false), L('س', 'sīn', 's', lk('s as in "sun"')),
  L('ش', 'shīn', 'sh', lk('sh as in "shoe"')), L('ص', 'ṣād', 'ṣ', lk('a heavy s')),
  L('ض', 'ḍād', 'ḍ', lk('a heavy d')), L('ط', 'ṭā’', 'ṭ', lk('a heavy t')),
  L('ظ', 'ẓā’', 'ẓ', lk('a heavy th as in "this"')), L('ع', 'ʿayn', 'ʿ', lk('a squeeze deep in the throat')),
  L('غ', 'ghayn', 'gh', lk('a gargled r, like French "r"')), L('ف', 'fā’', 'f', lk('f as in "fish"')),
  L('ق', 'qāf', 'q', lk('a k from the back of the throat')), L('ك', 'kāf', 'k', lk('k as in "kite"')),
  L('ل', 'lām', 'l', lk('l as in "lamp"')), L('م', 'mīm', 'm', lk('m as in "moon"')),
  L('ن', 'nūn', 'n', lk('n as in "noon" · one dot above')), L('ه', 'hā’', 'h', lk('h as in "house"')),
  L('و', 'wāw', 'w', lk('w as in "water", or long ū'), false), L('ي', 'yā’', 'y', lk('y as in "yes", or long ī · two dots below')),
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
  { mark: 'َ', name: 'fatḥa', v: 'a', hint: lk('a small stroke above: short "a"') },
  { mark: 'ِ', name: 'kasra', v: 'i', hint: lk('a small stroke below: short "i"') },
  { mark: 'ُ', name: 'ḍamma', v: 'u', hint: lk('a small wāw above: short "u"') },
  { mark: 'ْ', name: 'sukūn', v: '', hint: lk('a small circle: no vowel') },
  { mark: 'ً', name: 'tanwīn', v: 'an', hint: lk('a doubled vowel adds -n: "an", "in", "un"') },
  { mark: 'ّ', name: 'shadda', v: '', hint: lk('a small w: the letter is doubled') },
]
export const LONG = [
  { after: 'َ', ch: 'ا', v: 'ā' }, { after: 'ِ', ch: 'ي', v: 'ī' }, { after: 'ُ', ch: 'و', v: 'ū' },
]

export interface LetterLesson { id: string; title: string; kind: 'letters' | 'forms' | 'vowels' | 'long' | 'read'; letters: string }
export const LETTER_LESSONS: LetterLesson[] = [
  { id: 'a1', title: lk('Dots make the difference'), kind: 'letters', letters: 'ابتثني' },
  { id: 'a2', title: lk('The j-h-kh family'), kind: 'letters', letters: 'جحخدذ' },
  { id: 'a3', title: lk('R, z, s and sh'), kind: 'letters', letters: 'رزسشصض' },
  { id: 'a4', title: lk('Heavy letters'), kind: 'letters', letters: 'طظعغفق' },
  { id: 'a5', title: lk('The last letters'), kind: 'letters', letters: 'كلمهو' },
  { id: 'a6', title: lk('Letters change shape'), kind: 'forms', letters: 'بجسعفكلمنهي' },
  { id: 'a7', title: lk('Short vowels'), kind: 'vowels', letters: 'بتدرسكلمن' },
  { id: 'a8', title: lk('Long vowels'), kind: 'long', letters: 'بتدرسكلمن' },
  { id: 'a9', title: lk('Read real words'), kind: 'read', letters: '' },
]
export const letterLesson = new Map(LETTER_LESSONS.map(l => [l.id, l]))

export const LETTERS_UNIT: Unit = {
  id: 0, title: lk('Read the Arabic letters'),
  lessons: LETTER_LESSONS.map(l => ({ id: l.id, kind: 'letters', title: l.title, words: [], review: [] })),
}
