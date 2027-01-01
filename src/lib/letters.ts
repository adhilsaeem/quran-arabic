import type { Unit } from './data'
import { tk } from './i18n'

export interface Letter { ch: string; name: string; tr: string; hint: string; joins: boolean }
const L = (ch: string, name: string, tr: string, hint: string, joins = true): Letter => ({ ch, name, tr, hint, joins })

export const LETTERS: Letter[] = [
  L('ا', 'alif', 'a', tk('long ā, or a seat for a vowel'), false), L('ب', 'bā’', 'b', tk('b as in "bed" · one dot below')),
  L('ت', 'tā’', 't', tk('t as in "tea" · two dots above')), L('ث', 'thā’', 'th', tk('th as in "think" · three dots above')),
  L('ج', 'jīm', 'j', tk('j as in "jam"')), L('ح', 'ḥā’', 'ḥ', tk('a breathy h from the throat')),
  L('خ', 'khā’', 'kh', tk('kh as in Scottish "loch"')), L('د', 'dāl', 'd', tk('d as in "door"'), false),
  L('ذ', 'dhāl', 'dh', tk('th as in "this"'), false), L('ر', 'rā’', 'r', tk('a rolled r'), false),
  L('ز', 'zāy', 'z', tk('z as in "zoo"'), false), L('س', 'sīn', 's', tk('s as in "sun"')),
  L('ش', 'shīn', 'sh', tk('sh as in "shoe"')), L('ص', 'ṣād', 'ṣ', tk('a heavy s')),
  L('ض', 'ḍād', 'ḍ', tk('a heavy d')), L('ط', 'ṭā’', 'ṭ', tk('a heavy t')),
  L('ظ', 'ẓā’', 'ẓ', tk('a heavy th as in "this"')), L('ع', 'ʿayn', 'ʿ', tk('a squeeze deep in the throat')),
  L('غ', 'ghayn', 'gh', tk('a gargled r, like French "r"')), L('ف', 'fā’', 'f', tk('f as in "fish"')),
  L('ق', 'qāf', 'q', tk('a k from the back of the throat')), L('ك', 'kāf', 'k', tk('k as in "kite"')),
  L('ل', 'lām', 'l', tk('l as in "lamp"')), L('م', 'mīm', 'm', tk('m as in "moon"')),
  L('ن', 'nūn', 'n', tk('n as in "noon" · one dot above')), L('ه', 'hā’', 'h', tk('h as in "house"')),
  L('و', 'wāw', 'w', tk('w as in "water", or long ū'), false), L('ي', 'yā’', 'y', tk('y as in "yes", or long ī · two dots below')),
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
  { mark: 'َ', name: 'fatḥa', v: 'a', hint: tk('a small stroke above: short "a"') },
  { mark: 'ِ', name: 'kasra', v: 'i', hint: tk('a small stroke below: short "i"') },
  { mark: 'ُ', name: 'ḍamma', v: 'u', hint: tk('a small wāw above: short "u"') },
  { mark: 'ْ', name: 'sukūn', v: '', hint: tk('a small circle: no vowel') },
  { mark: 'ً', name: 'tanwīn', v: 'an', hint: tk('a doubled vowel adds -n: "an", "in", "un"') },
  { mark: 'ّ', name: 'shadda', v: '', hint: tk('a small w: the letter is doubled') },
]
export const LONG = [
  { after: 'َ', ch: 'ا', v: 'ā' }, { after: 'ِ', ch: 'ي', v: 'ī' }, { after: 'ُ', ch: 'و', v: 'ū' },
]

export interface LetterLesson { id: string; title: string; kind: 'letters' | 'forms' | 'vowels' | 'long' | 'read'; letters: string }
export const LETTER_LESSONS: LetterLesson[] = [
  { id: 'a1', title: tk('Dots make the difference'), kind: 'letters', letters: 'ابتثني' },
  { id: 'a2', title: tk('The j-h-kh family'), kind: 'letters', letters: 'جحخدذ' },
  { id: 'a3', title: tk('R, z, s and sh'), kind: 'letters', letters: 'رزسشصض' },
  { id: 'a4', title: tk('Heavy letters'), kind: 'letters', letters: 'طظعغفق' },
  { id: 'a5', title: tk('The last letters'), kind: 'letters', letters: 'كلمهو' },
  { id: 'a6', title: tk('Letters change shape'), kind: 'forms', letters: 'بجسعفكلمنهي' },
  { id: 'a7', title: tk('Short vowels'), kind: 'vowels', letters: 'بتدرسكلمن' },
  { id: 'a8', title: tk('Long vowels'), kind: 'long', letters: 'بتدرسكلمن' },
  { id: 'a9', title: tk('Read real words'), kind: 'read', letters: '' },
]
export const letterLesson = new Map(LETTER_LESSONS.map(l => [l.id, l]))

export const LETTERS_UNIT: Unit = {
  id: 0, title: tk('Read the Arabic letters'),
  lessons: LETTER_LESSONS.map(l => ({ id: l.id, kind: 'letters', title: l.title, words: [], review: [] })),
}
