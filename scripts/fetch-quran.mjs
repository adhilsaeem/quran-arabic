// Downloads word-by-word data + English translation for all 114 chapters from the quran.com API.
import fs from 'node:fs'
const out = 'scripts/raw/chapters'
fs.mkdirSync(out, { recursive: true })
for (let c = 1; c <= 114; c++) {
  const file = `${out}/${c}.json`
  if (fs.existsSync(file)) continue
  let verses = [], page = 1
  while (true) {
    const url = `https://api.quran.com/api/v4/verses/by_chapter/${c}?words=true&word_fields=text_uthmani,transliteration&translations=20&per_page=50&page=${page}&language=en`
    let r
    for (let t = 0; t < 4; t++) { try { r = await fetch(url); if (r.ok) break } catch {} await new Promise(s => setTimeout(s, 1000 * (t + 1))) }
    const j = await r.json()
    verses.push(...j.verses)
    if (!j.pagination.next_page) break
    page = j.pagination.next_page
  }
  fs.writeFileSync(file, JSON.stringify(verses))
  console.log('chapter', c, verses.length)
}
