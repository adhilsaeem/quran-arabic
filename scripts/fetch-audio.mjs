// Downloads word-by-word recitation clips (quran.com CDN) for every lesson word -> scratchpad raw-audio dir
import fs from 'node:fs'
const words = JSON.parse(fs.readFileSync('public/data/words.json', 'utf8')).filter(w => w.hasAudio)
fs.mkdirSync('/tmp/claude-0/s/698594112334/scratchpad/raw-audio', { recursive: true })
// alternative clips for the same word form, derived from verse data: wbw/CCC_AAA_WWW.mp3
const alts = new Map()
for (let c = 1; c <= 114; c++) for (const v of JSON.parse(fs.readFileSync(`public/data/verses/${c}.json`, 'utf8')))
  v.w.forEach((t, i) => { const a = alts.get(t[1]) ?? []; if (a.length < 12) { a.push(`wbw/${String(c).padStart(3, '0')}_${String(v.n).padStart(3, '0')}_${String(i + 1).padStart(3, '0')}.mp3`); alts.set(t[1], a) } })
const get = async path => { const r = await fetch('https://audio.qurancdn.com/' + path); return r.ok ? Buffer.from(await r.arrayBuffer()) : null }
let ok = 0, fail = []
const queue = [...words]
await Promise.all(Array.from({ length: 6 }, async () => {
  for (let w; (w = queue.pop());) {
    const f = `/tmp/claude-0/s/698594112334/scratchpad/raw-audio/${w.id}.mp3`
    if (fs.existsSync(f)) { ok++; continue }
    let buf = null
    for (const path of [w.au, ...(alts.get(w.id) ?? [])]) { try { buf = await get(path) } catch {} if (buf) break }
    if (buf) { fs.writeFileSync(f, buf); ok++ } else fail.push(w.id)
  }
}))
console.log('downloaded', ok, 'failed', fail.length, fail.slice(0, 10))
