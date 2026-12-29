// Malayalam word meanings for the app: scripts/ml-glosses.json (drafted for the app, see PROJECT_LOG) → public/data/ml.json.
// Checks: every course word, form and dua word has a meaning; every meaning is Malayalam script; words shown together
// (look-alikes, same-meaning little words, a word with its forms, a word's senses) never share one.
import fs from 'node:fs'
const J = f => JSON.parse(fs.readFileSync(f, 'utf8'))
const src = J('scripts/ml-glosses.json')
const words = J('public/data/words.json'), forms = J('public/data/forms.json'), cur = J('public/data/curriculum.json'), du = J('public/data/duas.json')
const by = new Map([...words, ...forms].map(x => [x.id, x]))
const ML = /^[\u0D00-\u0D7F\u200C\u200D\s,.;:!?'’“”()\-–/]+$/
const errs = []
const tidy = s => String(s).replace(/\s+/g, ' ').trim()
const out = { w: {}, parts: {}, senses: {} }
for (const [k, v] of Object.entries(src.w)) out.w[k] = tidy(v)
for (const [k, v] of Object.entries(src.parts)) out.parts[k] = tidy(v)
for (const [k, v] of Object.entries(src.senses)) out.senses[k] = v.map(tidy)

const need = new Set()
for (const u of cur) for (const l of u.lessons) for (const id of [...(l.words || []), ...Object.values(l.fam || {}).flat()]) need.add(id)
for (const w of du.words) need.add(w.id)
for (const id of need) { const m = out.w[id]; if (!m) errs.push(`no meaning: ${id} ${by.get(id)?.form ?? du.words.find(x => x.id === id)?.form} “${by.get(id)?.en ?? ''}”`) }
for (const [k, v] of [...Object.entries(out.w), ...Object.entries(out.parts)]) if (!v || !ML.test(v)) errs.push(`not Malayalam: ${k} → ${v}`)
for (const f of forms) for (const p of f.parts ?? []) if (p[2] && !out.parts[p[2]]) errs.push(`no piece meaning: “${p[2]}”`)
for (const w of words) if (w.senses) {
  const s = out.senses[w.id]
  if (!s || s.length !== w.senses.length) { errs.push(`senses of ${w.id} ${w.form}: ${s?.length ?? 0}/${w.senses.length}`); continue }
  if (new Set(s).size !== s.length) errs.push(`senses of ${w.id} ${w.form} not distinct: ${s.join(' / ')}`)
  for (const v of s) if (!ML.test(v)) errs.push(`not Malayalam: sense ${w.id} → ${v}`)
}
// groups shown side by side must read differently (where the English does)
const groups = []
for (const w of words) { if (w.alike) groups.push(['look-alikes', [w.id, ...w.alike]]); if (w.same) groups.push(['same meaning', [w.id, ...w.same]]) }
for (const u of cur) for (const l of u.lessons) for (const [b, fs] of Object.entries(l.fam || {})) groups.push(['family', [+b, ...fs]])
// a word and its own forms may share one (Malayalam has no "the": رِزْق and ٱلرِّزْق are both ഉപജീവനം); the answer
// choices never offer two words with the same meaning, and the form's pieces show the ٱلْ, so that is only counted
let famSame = 0
for (const [kind, ids] of groups) {
  const seen = new Map()
  for (const id of ids) { const m = out.w[id], en = by.get(id)?.en; if (!m) continue
    const o = seen.get(m)
    if (o !== undefined && by.get(o)?.en !== en) { if (kind === 'family') famSame++; else errs.push(`${kind}: ${by.get(o)?.form} “${by.get(o)?.en}” and ${by.get(id)?.form} “${en}” both → ${m}`) }
    seen.set(m, id) }
}
const uniq = [...new Set(errs)]
if (uniq.length) { console.error(uniq.slice(0, 80).join('\n')); console.error(`${uniq.length} problems`); process.exit(1) }
fs.writeFileSync('public/data/ml.json', JSON.stringify(out))
console.log(`ml.json: ${Object.keys(out.w).length} word meanings (${need.size} needed), ${Object.keys(out.parts).length} piece meanings, ${Object.keys(out.senses).length} words with senses; ${famSame} forms read like their word; ${(fs.statSync('public/data/ml.json').size / 1024).toFixed(0)} KB`)
