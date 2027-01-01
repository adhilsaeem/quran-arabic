// Finds every English key of the app's own text: t('…') and tk('…') calls, and `// t-keys: ['…', '…']` comments (for
// constants that can't call tk). Used by build-ml.mjs (every key needs Malayalam) and by `node scripts/ui-keys.mjs`,
// which prints the keys that scripts/ml-ui.json doesn't have yet.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const files = []
const walk = d => { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); if (f.isDirectory()) walk(p); else if (/\.tsx?$/.test(f.name) && !/\.test\.tsx?$/.test(f.name)) files.push(p) } }
walk(path.join(root, 'src'))

// a JS string literal: '…' "…" or `…` without ${}
const LIT = String.raw`'((?:[^'\\\n]|\\.)*)'|"((?:[^"\\\n]|\\.)*)"|\`((?:[^\`\\$]|\\.)*)\``
const unescape = s => s.replace(/\\(.)/g, (_, c) => (c === 'n' ? '\n' : c))

export function uiKeys() {
  const keys = new Map() // key -> first file
  const dynamic = []
  for (const f of files) {
    const src = fs.readFileSync(f, 'utf8')
    const rel = path.relative(root, f)
    for (const m of src.matchAll(new RegExp(String.raw`\bt[k]?\(\s*(?:${LIT})`, 'g'))) {
      const k = unescape(m[1] ?? m[2] ?? m[3])
      if (!keys.has(k)) keys.set(k, rel)
    }
    // t(someVariable): fine when the value is a tk()/t-keys key; listed so they can be checked by eye
    for (const m of src.matchAll(/\bt\(\s*([A-Za-z_$][\w$.?!\[\]]*)\s*[,)]/g)) dynamic.push(`${rel}: t(${m[1]})`)
    for (const m of src.matchAll(/\/\/\s*t-keys:\s*\[(.*)\]/g)) for (const x of m[1].matchAll(new RegExp(LIT, 'g'))) { const k = unescape(x[1] ?? x[2] ?? x[3]); if (!keys.has(k)) keys.set(k, rel) }
  }
  return { keys, dynamic }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { keys, dynamic } = uiKeys()
  const have = fs.existsSync(path.join(root, 'scripts/ml-ui.json')) ? JSON.parse(fs.readFileSync(path.join(root, 'scripts/ml-ui.json'), 'utf8')) : {}
  const missing = [...keys.keys()].filter(k => !(k in have))
  const unused = Object.keys(have).filter(k => !keys.has(k))
  if (process.argv.includes('--json')) console.log(JSON.stringify(Object.fromEntries(missing.map(k => [k, keys.get(k)])), null, 1))
  else {
    console.log(`${keys.size} keys, ${missing.length} without Malayalam, ${unused.length} unused`)
    for (const k of missing) console.log(`  missing: ${JSON.stringify(k)}  (${keys.get(k)})`)
    for (const k of unused) console.log(`  unused: ${JSON.stringify(k)}`)
    if (process.argv.includes('--dynamic')) for (const d of dynamic) console.log('  ' + d)
  }
}
