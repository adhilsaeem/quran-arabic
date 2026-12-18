// Superseded by build-forms.mjs, which picks each word's base form and its clip together. Do not run this after it.
// Re-points every word's recitation clip (words.json "au") at the right word.
// The quran.com API's audio_url counted pause marks (ۖ ۗ ۚ …) as words, so after a pause mark the clip
// belonged to a later word. Clips on the CDN are numbered by word position, which is what verses/*.json uses.
// Picks, per word, an occurrence with exactly the displayed spelling; for words starting with hamzat al-wasl (ٱ)
// a verse-initial one, so the clip starts cleanly ("Allāhu", not "-llāhu").
import fs from 'node:fs'

const words = JSON.parse(fs.readFileSync('public/data/words.json', 'utf8'))
const occ = new Map()
for (let c = 1; c <= 114; c++) for (const v of JSON.parse(fs.readFileSync(`public/data/verses/${c}.json`, 'utf8')))
  v.w.forEach((t, i) => { if (t[1] > 0) (occ.get(t[1]) ?? occ.set(t[1], []).get(t[1])).push({ c, v: v.n, p: i + 1, f: t[0], en: t[2], tr: t[3] ?? '' }) })

const pad = n => String(n).padStart(3, '0')
let changedForm = 0, missing = 0
for (const w of words) {
  const os = occ.get(w.id)
  if (!os?.length) { w.hasAudio = false; missing++; continue }
  const wasl = w.form.startsWith('ٱ')
  const score = o => (o.f.replace(/\s*[ۖۗۚۛۙۘ]\s*$/, '') === w.form ? 100 : 0) + (o.p === 1 ? (wasl ? 50 : 5) : 0) - o.f.length * 0.1
  const best = os.reduce((a, b) => (score(b) > score(a) ? b : a))
  w.au = `wbw/${pad(best.c)}_${pad(best.v)}_${pad(best.p)}.mp3`
  w.hasAudio = true
  const f = best.f.replace(/\s*[ۖۗۚۛۙۘ]\s*$/, '')
  if (f !== w.form) { w.form = f; w.tr = best.tr || w.tr; changedForm++ }
}
fs.writeFileSync('public/data/words.json', JSON.stringify(words))
console.log(`clips re-pointed for ${words.length - missing} words; ${changedForm} spellings updated to match their clip; ${missing} without a clip`)
