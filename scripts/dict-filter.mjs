// stdin: kaikki Arabic JSONL; argv[2]: words.json; stdout: kept entries (small)
import fs from 'node:fs'
import readline from 'node:readline'
const words = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'))
const strip = s => (s ?? '').normalize('NFC').replace(/[\u064B-\u065F\u0670\u0640\u06D6-\u06ED]/g, '').replace(/[ٱأإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
const want = new Set()
for (const w of words) { if (w.lemma) want.add(strip(w.lemma)); want.add(strip(w.form)) }
const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity })
let n = 0, kept = 0
for await (const line of rl) {
  n++
  if (!line) continue
  let e; try { e = JSON.parse(line) } catch { continue }
  if (e.lang_code !== 'ar' || !want.has(strip(e.word))) continue
  const canon = (e.forms ?? []).filter(f => (f.tags ?? []).includes('canonical')).map(f => f.form)
  const root = (e.etymology_templates ?? []).find(t => t.name === 'ar-root')?.args
  const senses = (e.senses ?? []).map(s => ({ g: s.glosses ?? s.raw_glosses ?? [], tags: s.tags ?? [] })).filter(s => s.g.length).slice(0, 12)
  const forms = (e.forms ?? []).filter(f => (f.tags ?? []).some(t => /plural|feminine|verbal noun|active participle|passive participle|non-past/.test(t))).slice(0, 12).map(f => ({ f: f.form, t: f.tags }))
  process.stdout.write(JSON.stringify({ w: e.word, pos: e.pos, canon, root: root ? Object.values(root).join('') : null, senses, forms }) + '\n'); kept++
}
console.error('lines', n, 'kept', kept)
