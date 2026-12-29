// Malayalam verse translation (Cheriyamundam Abdul Hameed & Kunhi Mohammed Parappoor, Quran.com resource 37)
// for all 114 chapters → scripts/raw/ml/{c}.json (raw) and public/data/verses-ml/{c}.json ([{n, t}]).
// Loaded by the app only when meanings are set to Malayalam.
import fs from 'node:fs'
const raw = 'scripts/raw/ml', out = 'public/data/verses-ml'
fs.mkdirSync(raw, { recursive: true }); fs.mkdirSync(out, { recursive: true })
const strip = s => s.replace(/<sup[^>]*>.*?<\/sup>/g, '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim()
for (let c = 1; c <= 114; c++) {
  const file = `${raw}/${c}.json`
  if (!fs.existsSync(file)) {
    const verses = []
    let page = 1
    while (true) {
      const url = `https://api.quran.com/api/v4/verses/by_chapter/${c}?translations=37&fields=verse_key&per_page=50&page=${page}`
      let r
      for (let t = 0; t < 4; t++) { try { r = await fetch(url); if (r.ok) break } catch {} await new Promise(s => setTimeout(s, 1000 * (t + 1))) }
      if (!r?.ok) throw new Error(`chapter ${c}: download failed`)
      const j = await r.json()
      verses.push(...j.verses.map(v => ({ n: v.verse_number, t: v.translations?.[0]?.text ?? '' })))
      if (!j.pagination.next_page) break
      page = j.pagination.next_page
    }
    fs.writeFileSync(file, JSON.stringify(verses))
  }
  const vs = JSON.parse(fs.readFileSync(file, 'utf8'))
  const rows = vs.map(v => ({ n: v.n, t: strip(String(v.t)) }))
  const bad = rows.filter(v => !v.t || !/[\u0D00-\u0D7F]/.test(v.t))
  if (bad.length) throw new Error(`chapter ${c}: ${bad.length} verses without Malayalam`)
  fs.writeFileSync(`${out}/${c}.json`, JSON.stringify(rows))
}
console.log('verses-ml written', fs.readdirSync(out).length, 'chapters')
