// Spelling key shared by the duas build and its tests.
const MARKS = /[\u0640\u06D6-\u06ED\u0652\u06E1\u0653-\u0655]/g
/** Spelling key that matches the Quran's script with standard spelling: long ā (fatḥa + alif / dagger alif) and alif seats dropped. */
export const skel = s => s.normalize('NFD')
  .replace(MARKS, '')
  .replace(/َ?[ٰ]/g, 'ا').replace(/َ(?=ا)/g, '')
  .replace(/[ٱأإآ]/g, 'ا').replace(/ا/g, '').replace(/ى/g, 'ي')
  .replace(/\s+/g, '')
