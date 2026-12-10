// Sets the illustration of every word in public/data/words.json from a hand-checked list (scripts/svg-more.mjs PICTURES)
// and writes the SVG files to public/img/words. Only nouns get a picture, and only when the picture shows what the word means.
// Run after build-data.mjs: node scripts/illustrate.mjs
import fs from 'node:fs'
import { SVGS } from './svg-map.mjs'
import { MORE, PICTURES } from './svg-more.mjs'

const markup = { ...Object.fromEntries(Object.values(SVGS).filter(([, m]) => m)), ...MORE }
const words = JSON.parse(fs.readFileSync('public/data/words.json', 'utf8'))
// compare in NFD: the order of shadda and a vowel mark differs between sources
const nfd = x => x.normalize('NFD')
const pictures = new Map(Object.entries(PICTURES).map(([k, v]) => [nfd(k), v]))
const used = new Set()
for (const w of words) {
  w.img = null
  if (w.pos !== 'N' && w.pos !== 'PN') continue
  const p = pictures.get(nfd(w.lemma))
  if (!p) continue
  const [name, test] = Array.isArray(p) ? p : [p, null]
  if (test && !test.test(w.en)) continue
  if (!markup[name]) throw new Error(`no svg named ${name}`)
  w.img = 'svg:' + name; used.add(name)
}
fs.mkdirSync('public/img/words', { recursive: true })
for (const f of fs.readdirSync('public/img/words')) if (!used.has(f.replace(/\.svg$/, ''))) fs.unlinkSync('public/img/words/' + f)
for (const n of used) fs.writeFileSync(`public/img/words/${n}.svg`, markup[n])
fs.writeFileSync('public/data/words.json', JSON.stringify(words))
const top = words.slice(0, 1300)
console.log(`${used.size} pictures, ${words.filter(w => w.img).length} illustrated words (${top.filter(w => w.img).length} in the top 1,300)`)
