// Layout check of the main screens on phones: node scripts/ui-check.cjs [folder for screenshots]
// Needs the dev server (npx vite --port 5199, or UI_URL) and Playwright. Small, normal and large phone × English and
// Malayalam × dark and light. Reports: sideways scroll, text or buttons cut off at the edge, buttons covering
// each other or the card, tap targets under 40px, page errors. Look at the screenshots too: it can't judge looks.
const { chromium } = require('playwright')
const path = require('path')
const URL_ = process.env.UI_URL || 'http://localhost:5199/', out = process.argv[2]
const SIZES = { se: [320, 568], iphone: [390, 844], max: [430, 932] }
const KEY = 'quran-arabic-state-v2'
let bad = 0

/** runs in the page */
function audit() {
  const r = [], W = innerWidth
  const active = document.querySelector('.feed-card[aria-hidden=false]')
  const root = active || document.querySelector('main')
  const box = e => e.getBoundingClientRect()
  const name = e => `${e.tagName.toLowerCase()}.${String(e.className?.baseVal ?? e.className).split(' ')[0]} "${(e.innerText || e.getAttribute('aria-label') || '').slice(0, 24).replace(/\n/g, ' ')}"`
  if (document.documentElement.scrollWidth > W) r.push('page scrolls sideways')
  const btns = [...root.querySelectorAll('button, a')].filter(e => box(e).width && getComputedStyle(e).visibility !== 'hidden')
  for (const e of btns) {
    const b = box(e)
    if (b.left < -1 || b.right > W + 1) { if (!e.closest('.ex-track')) r.push(`off the edge: ${name(e)}`) }
    if (b.height < 40 && !e.closest('.verse, .verse-box, .vod, .examples, figcaption, p')) r.push(`small tap target ${Math.round(b.height)}px: ${name(e)}`)
    if (e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflow !== 'visible') r.push(`text cut off: ${name(e)}`)
  }
  const hit = (a, b) => { const x = box(a), y = box(b); return Math.min(x.right, y.right) - Math.max(x.left, y.left) > 1 && Math.min(x.bottom, y.bottom) - Math.max(x.top, y.top) > 1 }
  // nothing may sit on top of the card: what floats over it (the arrow) may only reach into its bottom padding
  const card = root.querySelector('.word-card, .card'), arrow = root.querySelector('.swipe-hint')
  if (card && arrow && box(card).bottom - box(arrow).top > 28) r.push(`the arrow covers the card by ${Math.round(box(card).bottom - box(arrow).top)}px`)
  for (let i = 0; i < btns.length; i++) for (const e of btns.slice(i + 1)) if (!btns[i].contains(e) && !e.contains(btns[i]) && !e.closest('.verse, .vod, .ex-track, .play-dock') && !btns[i].closest('.verse, .vod, .ex-track, .play-dock') && hit(btns[i], e)) r.push(`${name(btns[i])} overlaps ${name(e)}`)
  if (document.documentElement.dataset.lang === 'ml') for (const o of root.querySelectorAll('.opt > span')) if (/[A-Za-z]{3}/.test(o.textContent)) r.push(`English answer in Malayalam: ${o.textContent}`)
  const top = document.querySelector('.feed-top'), body = root.querySelector('.feed-body, .ex, .onboard')
  if (top && body && hit(top, body)) r.push('content under the top bar')
  for (const o of root.querySelectorAll('.opt')) for (const s of o.querySelectorAll('span, .ar')) if (box(s).right > box(o).right + 1) r.push(`answer wider than its tile: ${name(o)}`)
  const last = [...root.querySelectorAll('.onboard > *')].pop()
  if (last && box(last).bottom > innerHeight + 1) r.push(`needs a ${Math.round(box(last).bottom - innerHeight)}px scroll`)
  return r
}

async function run(b, size, lang, theme) {
  const [width, height] = SIZES[size]
  const c = await b.newContext({ viewport: { width, height }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 })
  const p = await c.newPage(), tag = `${size}-${lang}-${theme}`
  const say = (k, m) => { bad++; console.log(`${tag} ${k}: ${m}`) }
  let at = 'load'
  p.on('pageerror', e => say(at, 'page error ' + e.message))
  const look = async k => { at = k; await p.waitForTimeout(700); for (const m of new Set(await p.evaluate(audit))) say(k, m); if (out) await p.screenshot({ path: path.join(out, `${tag}-${k}.png`) }) }
  const active = s => p.locator(`.feed-card[aria-hidden=false] ${s}`)
  const go = async h => { await p.goto(URL_ + '#' + h); await p.waitForTimeout(300) }
  // first start: language and theme set before the app reads them
  await p.goto(URL_); await p.locator('.onboard').waitFor()
  await p.evaluate(([k, lang, theme]) => localStorage.setItem(k, JSON.stringify({ v: 2, onboarded: false, xp: 0, goal: 50, days: {}, lessons: {}, cards: {}, achievements: {}, course: 2, settings: { lang, theme, sound: false } })) || localStorage.setItem('quran-arabic-install-asked', '1'), [KEY, lang, theme])
  await p.reload(); await p.locator('.onboard').waitFor(); await look('1-welcome')
  await p.locator('.onboard .primary').click(); await look('2-account')
  await p.locator('.onboard > .btn.plain').click(); await look('2-reads')
  await p.locator('.choice-card').first().click(); await look('3-knows')
  await p.locator('.choice-card').nth(1).click(); await look('4-goal')
  await p.locator('.choice-card').nth(1).click(); await p.locator('.placement .opt').first().waitFor(); await look('5-placement')
  // answer until a round is not passed; the app's own data gives the first rounds' right answers
  for (let q = 0; q < 45 && await p.locator('.placement').count(); q++) {
    const i = q < 5 ? await p.evaluate(async () => {
      const [w, ml] = await Promise.all(['words', 'ml'].map(f => fetch(`data/${f}.json`).then(r => r.json())))
      const ar = document.querySelector('.placement .headword .ar').textContent.trim(), isMl = document.documentElement.dataset.lang === 'ml'
      const ms = w.filter(x => x.form.replace(/[\u06E2\u06ED]/g, '') === ar)
      return [...document.querySelectorAll('.placement .opt > span')].findIndex(o => ms.some(x => isMl ? ml.w[x.id] === o.textContent : x.en === o.textContent || x.en.includes(o.textContent)))
    }) : -1
    await (i >= 0 ? p.locator('.placement .opt').nth(i) : p.locator('.placement > .btn')).click()
    await p.waitForTimeout(1550)
  }
  await look('6-result')
  await p.locator('.onboard .primary').click(); await active('.word-card').waitFor(); await look('7-word')
  await active('.know-btn').click(); await active('.opt').first().waitFor(); await look('8-i-know')
  await active('.opt').first().click(); await look('9-answer')
  await go('/'); await look('10-home')
  await go('/me'); await p.locator('a[href="#/placement"]').evaluate(e => e.scrollIntoView({ block: 'center' })); await look('11-profile')
  await c.close()
}
;(async () => {
  const b = await chromium.launch()
  const jobs = Object.keys(SIZES).flatMap(s => [['en', 'dark'], ['ml', 'light']].map(([l, t]) => [s, l, t]))
  const res = []
  for (let i = 0; i < jobs.length; i += 6) res.push(...await Promise.allSettled(jobs.slice(i, i + 6).map(j => run(b, ...j))))
  res.forEach((r, i) => { if (r.status === 'rejected') { bad++; console.log(jobs[i].join('-'), 'stopped:', r.reason.message.split('\n')[0]) } })
  await b.close()
  console.log(bad ? `${bad} to look at` : 'No layout problems found')
  process.exit(bad ? 1 : 0)
})()
