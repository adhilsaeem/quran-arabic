// Layout check of the main screens on phones: node scripts/ui-check.cjs [folder for screenshots]
// In three parts of about a minute, all of them unless UI_ONLY=walks, prayers or course.
// Needs the dev server (npx vite --port 5199, or UI_URL) and Playwright. Small, normal and large phone × English and
// Malayalam lessons × dark and light. Also walks a set switching EN / മല on every card: the card, place, progress and
// answers must stay. Reports: sideways scroll, text or buttons cut off at the edge, buttons covering
// each other or the card, tap targets under 40px, page errors. Look at the screenshots too: it can't judge looks.
const { chromium } = require('playwright')
const path = require('path'), fs = require('fs')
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
    if (b.height < 40 && !e.closest('.lang-chip, .verse, .verse-box, .vod, .examples, figcaption, p')) r.push(`small tap target ${Math.round(b.height)}px: ${name(e)}`)
    if (e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflow !== 'visible') r.push(`text cut off: ${name(e)}`)
  }
  // the result sheet slides over the card on purpose, and practice scrolls under its bars
  const sheet = e => e.closest('.feed-verdict, .session-foot, .session-top')
  const hit = (a, b) => { const x = box(a), y = box(b); return Math.min(x.right, y.right) - Math.max(x.left, y.left) > 1 && Math.min(x.bottom, y.bottom) - Math.max(x.top, y.top) > 1 }
  // nothing may sit on top of the card: what floats over it (the arrow) may only reach into its bottom padding
  const card = root.querySelector('.word-card, .card'), arrow = root.querySelector('.swipe-hint')
  if (card && arrow && box(card).bottom - box(arrow).top > 28) r.push(`the arrow covers the card by ${Math.round(box(card).bottom - box(arrow).top)}px`)
  for (let i = 0; i < btns.length; i++) for (const e of btns.slice(i + 1)) if (!btns[i].contains(e) && !e.contains(btns[i]) && !sheet(e) && !sheet(btns[i]) && !e.closest('.verse, .vod, .ex-track, .play-dock') && !btns[i].closest('.verse, .vod, .ex-track, .play-dock') && hit(btns[i], e)) r.push(`${name(btns[i])} overlaps ${name(e)}`)
  if (document.documentElement.dataset.lang === 'ml') for (const o of root.querySelectorAll('.opt > span')) if (/[A-Za-z]{3}/.test(o.textContent)) r.push(`English answer in Malayalam: ${o.textContent}`)
  // outside lessons the app is in English only
  if (!/^#\/(play|practice|placement)/.test(location.hash) && /[\u0D00-\u0D7F]/.test(document.body.innerText)) r.push('Malayalam outside a lesson')
  const top = document.querySelector('.feed-top'), body = root.querySelector('.feed-body, .ex, .onboard')
  if (top && body && hit(top, body)) r.push('content under the top bar')
  for (const o of root.querySelectorAll('.opt')) for (const s of o.querySelectorAll('span, .ar')) if (box(s).right > box(o).right + 1) r.push(`answer wider than its tile: ${name(o)}`)
  const last = [...root.querySelectorAll('.onboard > *')].pop()
  if (last && box(last).bottom > innerHeight + 1) r.push(`needs a ${Math.round(box(last).bottom - innerHeight)}px scroll`)
  return r
}

const walked = []
async function run(b, size, lang, theme, practice) {
  const [width, height] = SIZES[size]
  const c = await b.newContext({ viewport: { width, height }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 })
  const p = await c.newPage(), tag = `${size}-${lang}-${theme}${practice ? '-practice' : ''}`
  const say = (k, m) => { bad++; console.log(`${tag} ${k}: ${m}`) }
  let at = 'load'
  p.on('pageerror', e => say(at, 'page error ' + e.message))
  const look = async k => { at = k; await p.waitForTimeout(700); for (const m of new Set(await p.evaluate(audit))) say(k, m); if (out) await p.screenshot({ path: path.join(out, `${tag}-${k}.png`) }) }
  const active = s => p.locator(`.feed-card[aria-hidden=false] ${s}`)
  // tap EN / മല and back: the card, place, progress and answers must stay; returns whether the text changed
  const snap = () => p.evaluate(() => {
    const c = document.querySelector('.feed-card[aria-hidden=false], .session, .placement'), f = document.querySelector('.feed')
    return { at: f ? Math.round(f.scrollTop / f.clientHeight) : 0, cards: document.querySelectorAll('.feed-card').length, done: document.querySelector('.feed-progress, .session-meter').getAttribute('aria-valuenow'),
      ar: [...c.querySelectorAll('.opt .ar, .headword .ar, .hero-ar, .order-w')].map(x => x.textContent).join('|'), marks: [...c.querySelectorAll('.opt, .match-opt, .order-w, .tiles button, .order-slot, .build-slot')].map(x => x.className.replace(' long', '') + x.disabled).join('|'), typed: c.querySelector('input')?.value ?? '', text: c.innerText }
  })
  const flip = async k => {
    const a = await snap(), was = await p.evaluate(() => document.documentElement.dataset.lang)
    const tap = async l => { await p.locator('.lang-toggle').click(); await p.waitForFunction(x => document.documentElement.dataset.lang === x, l); await p.waitForTimeout(60) }
    await tap(was === 'ml' ? 'en' : 'ml')
    const b = await snap()
    const ms = new Set(await p.evaluate(audit)); for (const m of ms) say(`${k} switched`, m)
    if (ms.size && out) await p.screenshot({ path: path.join(out, `${tag}-x-${k.replace(/ /g, '-')}.png`) })
    await tap(was)
    for (const [n, x] of [['switched', b], ['switched back', await snap()]]) for (const f of ['at', 'cards', 'done', 'ar', 'marks', 'typed']) if (x[f] !== a[f]) say(k, `${n}: ${f} changed (${String(a[f]).slice(0, 60)} → ${String(x[f]).slice(0, 60)})`)
    return b.text !== a.text
  }
  const go = async h => { await p.goto(URL_ + '#' + h); await p.waitForTimeout(300) }
  const pairs = async q => { const ids = await q('.match-opt').count() / 2; for (let l = 0; l < ids; l++) for (let k = 0; k < ids; k++) { const L = q('.match-opt').nth(l * 2), R = q('.match-opt').nth(k * 2 + 1); if (await L.isDisabled() || await R.isDisabled()) continue; if (await L.getAttribute('aria-pressed') !== 'true') await L.click(); await R.click(); await p.waitForTimeout(450) } }
  // practice: the same, with words known well enough to be typed and built
  if (practice) {
  await p.goto(URL_); await p.locator('.onboard').waitFor()
  await p.evaluate(async ([k, settings]) => {
    const ws = (await fetch('data/words.json').then(r => r.json())).filter(w => w.ex?.length && !w.of).slice(0, 10), cards = {}
    ws.forEach((w, i) => { cards[w.id] = { box: 2 + i % 4, due: 1, seen: 5, right: 4 } })
    localStorage.setItem(k, JSON.stringify({ v: 2, onboarded: true, xp: 0, goal: 50, days: {}, lessons: {}, cards, achievements: {}, course: 2, settings }))
  }, [KEY, { theme, sound: false, readsArabic: true, accountAsked: true, lessonLang: lang }])
  await p.reload(); await p.evaluate(() => { location.hash = '/practice/due' }); await p.locator('.session').waitFor()
  const pk = new Set(); let pn = 0, pc = 0
  for (; pn < 8 && await p.locator('.session').count(); pn++) {
    const S = s => p.locator(`.session ${s}`)
    const kind = await S('.type-form').count() ? 'type' : await S('.tiles').count() ? 'tiles' : await S('.match').count() ? 'match' : await S('.opt').count() ? 'choice' : 'other'
    pk.add(kind)
    if (kind === 'type') await S('.type-form input').fill('abc')
    if (kind === 'tiles') await S('.tiles button').first().click()
    if (kind === 'match') await S('.match-opt').first().click() // one tile picked
    if (await flip(`practice ${pn} ${kind}`)) pc++
    if (kind === 'choice') await S('.opt').first().click()
    if (kind === 'type') await S('.type-form button').click()
    if (kind === 'tiles') { for (let g = 0; g < 9 && await S('.tiles button:enabled').count(); g++) await S('.tiles button:enabled').first().click(); await S('.ex .btn.primary').click() }
    if (kind === 'match') await pairs(S)
    await p.waitForTimeout(300); await flip(`practice ${pn} answered`)
    if (pn === 1) await look('9c-practice')
    await S('.session-foot .btn').click(); await p.waitForTimeout(250)
  }
  if (!pc) say('practice', 'no card changed language')
  walked.push(`${size} ${lang}: practice ${pn} cards (${[...pk].join(', ')})`)
  await c.close(); return
  }
  // first start: language and theme set before the app reads them
  await p.goto(URL_); await p.locator('.onboard').waitFor()
  await p.evaluate(([k, theme]) => localStorage.setItem(k, JSON.stringify({ v: 2, onboarded: false, xp: 0, goal: 50, days: {}, lessons: {}, cards: {}, achievements: {}, course: 2, settings: { theme, sound: false } })) || localStorage.setItem('quran-arabic-install-asked', '1'), [KEY, theme])
  await p.reload(); await p.locator('.onboard').waitFor(); await look('1-welcome')
  await p.locator('.onboard .primary').click(); await look('2-account')
  await p.locator('.onboard > .btn.plain').click(); await look('2-reads')
  await p.locator('.choice-card').first().click(); await look('3-knows')
  await p.locator('.choice-card').nth(1).click(); await look('4-goal')
  await p.locator('.choice-card').nth(1).click(); await p.locator('.placement .opt').first().waitFor()
  if (lang === 'ml') { await p.locator('.lang-toggle').click(); await p.waitForFunction(() => document.documentElement.dataset.lang === 'ml') }
  await look('5-placement')
  if (!await flip('placement')) say('placement', 'no text changed language')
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
  await p.waitForTimeout(600)
  // the rest of the set: every card read in the other language and back
  let changed = 0, n = 0; const kinds = new Set()
  for (; n < (size === 'se' ? 34 : 14) && !await active('.set-end').count(); n++) {
    const kind = await p.evaluate(() => { const c = document.querySelector('.feed-card[aria-hidden=false]'); return c.querySelector('.match') ? 'match' : c.querySelector('.type-form') ? 'type' : c.querySelector('.order-slot, .build-slot') ? 'tiles' : c.querySelector('.feed-verdict') ? 'done' : c.querySelector('.opt') ? 'choice' : 'teach' })
    if (kind === 'match') { await active('.match-opt').first().click() } // one tile picked
    if (kind === 'type') await active('input').fill('abc')
    if (kind === 'tiles') await active('.tiles button').first().click()
    if (await flip(`card ${n} ${kind}`)) changed++
    if (kind === 'choice') { await active('.opt').last().click(); await p.waitForTimeout(300); if (await active('.feed-verdict.wrong').count()) await flip(`card ${n} answered`) }
    if (kind === 'match') await pairs(active)
    if (kind === 'type') await active('.type-form button').click()
    if (kind === 'tiles') { for (let g = 0; g < 9 && await active('.tiles button:enabled').count(); g++) await active('.tiles button:enabled').first().click(); await active('.ex .btn.primary').click() }
    await p.waitForTimeout(350)
    const at = (await snap()).at, nx = active(':is(.feed-verdict .btn, .swipe-hint)').first()
    await nx.evaluate(e => e.click(), null, { timeout: 3000 }).catch(() => {}) // (the arrow never stands still)
    await p.waitForFunction(a => { const f = document.querySelector('.feed'); return f.scrollTop / f.clientHeight >= a + 0.99 }, at, { timeout: 3000 }).catch(() => {}); await p.waitForTimeout(60)
    kinds.add(kind)
    if ((await snap()).at === at) { say(`card ${n} ${kind}`, 'the walk could not go on to the next card'); break }
  }
  if (changed < 3) say('switch', `only ${changed} of ${n} cards changed language`)
  walked.push(`${size} ${lang}: ${n} cards (${[...kinds].join(', ')})`)
  await look('9b-later')
  await go('/'); await look('10-home')
  await go('/me'); await p.locator('a[href="#/placement"]').evaluate(e => e.scrollIntoView({ block: 'center' })); await look('11-profile')
  await c.close()
}
/** every prayer card of the course, one at a time as the first card of a set: it must fit between the top bar and the
 *  arrow in both languages, be centred, and its last line must be reachable */
async function prayers(b, size) {
  const [width, height] = SIZES[size], dir = path.join(__dirname, '../public/data/')
  const read = f => JSON.parse(fs.readFileSync(dir + f, 'utf8'))
  const cur = read('curriculum.json'), lesson = cur.flatMap(u => u.lessons).find(l => l.kind === 'dua')
  const todo = cur.flatMap(u => u.lessons).filter(l => l.kind === 'dua').flatMap(l => l.items)
  // Play only on prayers read whole by one reciter
  const whole = new Set(read('duas.json').duas.filter(d => d.lines.every(l => l.verse) || d.lines.every(l => l.rec)).map(d => d.id))
  const work = async () => {
    const c = await b.newContext({ viewport: { width, height }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 }), p = await c.newPage()
    let item = ''
    await p.route('**/data/curriculum.json', r => r.fulfill({ json: [{ ...cur[0], lessons: [{ ...lesson, items: [item] }] }] }))
    await p.addInitScript(([k]) => localStorage.setItem(k, JSON.stringify({ v: 2, onboarded: true, xp: 0, goal: 50, days: {}, lessons: {}, cards: {}, achievements: {}, course: 2, settings: { theme: 'dark', sound: false, readsArabic: true, accountAsked: true, lessonLang: 'en' } })), [KEY])
    for (; (item = todo.shift());) {
      const say = m => { bad++; console.log(`${size} prayer ${item}: ${m}`) }
      await p.goto('about:blank'); await p.goto(URL_ + '#/play')
      const card = p.locator('.feed-card[aria-hidden=false] .dua-card'); await card.waitFor()
      for (const l of ['en', 'ml']) {
        if (l === 'ml') { await p.locator('.lang-toggle').click(); await p.waitForFunction(() => document.documentElement.dataset.lang === 'ml') }
        for (const m of await p.evaluate(async ([l, play]) => {
          // until the text has stopped changing size (fonts)
          for (let last = 0, same = 0; same < 4;) { await new Promise(f => setTimeout(f, 50)); const h = document.querySelector('.feed-card[aria-hidden=false] .dua-scroll').scrollHeight; same = h === last ? same + 1 : 0; last = h }
          const r = [], q = s => document.querySelector('.feed-card[aria-hidden=false] ' + s), B = e => e.getBoundingClientRect()
          const card = B(q('.dua-card')), top = B(document.querySelector('.feed-top')).bottom, arrow = q('.swipe-hint'), sc = q('.dua-scroll')
          if (card.top < top - 1) r.push('under the top bar')
          if (arrow && card.bottom > B(arrow).top + 2) r.push(`the arrow covers the card by ${Math.round(card.bottom - B(arrow).top)}px`)
          for (const e of play ? [q('h2'), q('.dua-head .speak')] : [q('h2')]) if (!e || B(e).top < top || B(e).height < 20) r.push('title or play button not in view')
          if (!play && q('.dua-head .speak')) r.push('a play button, but not read whole')
          const mid = innerWidth / 2
          for (const e of [...document.querySelectorAll('.feed-card[aria-hidden=false] .dua-ar')]) { const ws = [...e.children].map(B), y = ws[0].top, row = ws.filter(w => w.top < y + 30), c = (Math.min(...row.map(w => w.left)) + Math.max(...row.map(w => w.right))) / 2; if (Math.abs(c - mid) > 3) r.push('a line is off centre') }
          for (const e of document.querySelectorAll('.feed-card[aria-hidden=false] .dua-w')) if (B(e).height < 40) { r.push(`small tap target ${Math.round(B(e).height)}px`); break }
          if (sc.scrollWidth > sc.clientWidth + 1) r.push('wider than the card')
          if (sc.scrollHeight > sc.clientHeight + 1) { if (sc.scrollHeight - sc.clientHeight > 4 && !/down/.test(sc.className)) r.push('no fade to show there is more'); if (sc.clientHeight < 150) r.push('hardly any room for the lines'); sc.scrollTop = 1e5; await new Promise(f => setTimeout(f, 60)); sc.scrollTop = 1e5; const L = [...sc.querySelectorAll('.dua-line')].pop(); if (B(L).bottom > B(sc).bottom + 1) r.push(`last line out of reach by ${Math.round(B(L).bottom - B(sc).bottom)}px (${sc.scrollTop} of ${sc.scrollHeight - sc.clientHeight})`); sc.scrollTop = 0 }
          if (l === 'ml') for (const e of document.querySelectorAll('.feed-card[aria-hidden=false] :is(h2, .dua-head p, .dua-en, .dua-note)')) if (/[A-Za-z]{2}/.test(e.textContent)) r.push(`English in Malayalam: ${e.textContent.slice(0, 40)}`)
          return [...new Set(r)]
        }, [l, whole.has(item.split(':')[0])])) say(`${l}: ${m}`)
        if (out && /^(salawat:0|istiftah|kursi|sneeze)/.test(item)) await p.screenshot({ path: path.join(out, `prayer-${size}-${item.replace(/:.*/, '')}-${l}.png`) })
      }
      prayed++
    }
    await c.close()
  }
  await Promise.all([work(), work()])
}
/** cards from all over the course (the first lessons are short), on the small phone and a normal one with Safari's bars
 *  showing: nothing may reach under the top bar or the arrow, and only the part meant to scroll may scroll */
const met = {}
async function course(b, todo, end) {
  const dir = path.join(__dirname, '../public/data/'), cur = JSON.parse(fs.readFileSync(dir + 'curriculum.json', 'utf8')), all = cur.flatMap(u => u.lessons)
  const c = await b.newContext({ viewport: { width: 390, height: 664 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 })
  for (let j; (j = todo.shift());) {
    if (Date.now() > end) { todo.unshift(j); break }
    const [i, size, lang] = j, [width, height] = { se: [320, 568], safari: [390, 664] }[size], p = await c.newPage(), cards = {}, lessons = {}
    await p.setViewportSize({ width, height })
    all.slice(0, i).forEach(l => { lessons[l.id] = { crowns: 1, best: 100 }; l.words.forEach((id, n) => { cards[id] = { box: 2 + n % 4, due: n % 9 ? Date.now() + 9e9 : 1, seen: 6, right: 5 } }) })
    await p.route('**/data/curriculum.json', r => r.fulfill({ json: [{ ...cur[0], lessons: all.slice(i) }] }))
    await p.addInitScript(([k, s]) => localStorage.setItem(k, s), [KEY, JSON.stringify({ v: 2, onboarded: true, xp: 500, goal: 50, days: {}, lessons, cards, achievements: {}, course: 2, stats: { answered: 9, correct: 9, sessions: i % 2, perfect: 0, ms: 0, bestCombo: 0 }, settings: { theme: i % 3 ? 'dark' : 'light', sound: false, muted: true, readsArabic: true, accountAsked: true, lessonLang: lang } })])
    await p.goto(URL_ + '#/play'); await p.locator('.feed-card[aria-hidden=false] .feed-body').waitFor()
    for (let n = 0; n < 17; n++) {
      await p.waitForTimeout(250)
      const r = await p.evaluate(() => {
        const f = document.querySelector('.feed-card[aria-hidden=false]'), b = f && f.querySelector('.feed-body'); if (!b) return null
        const B = e => e.getBoundingClientRect(), x = b.firstElementChild, top = B(document.querySelector('.feed-top')).bottom, a = f.querySelector('.swipe-hint'), m = []
        if (B(b).top < top - 1) m.push(`${Math.round(top - B(b).top)}px under the top bar`)
        if (a && B(b).bottom > B(a).top + 8) m.push(`${Math.round(B(b).bottom - B(a).top)}px under the arrow`)
        if (B(b).bottom > innerHeight) m.push('below the screen')
        if (x.scrollHeight > x.clientHeight + 2) m.push(`the whole card scrolls by ${x.scrollHeight - x.clientHeight}px`)
        for (const e of x.querySelectorAll('*')) if (!e.closest('.ex-track, .forms-line') && B(e).width && (B(e).right > innerWidth + 1 || B(e).left < -1)) { m.push('wider than the screen'); break }
        const pr = x.querySelector('.prompt'), st = pr && pr.nextElementSibling; if (st && B(st).top < B(pr).bottom - 1) m.push('the question text is covered from below')
        const dots = x.querySelector('.ex-dots'); if (dots && B(dots).top < B(x.querySelector('.ex-track')).bottom - 1) m.push('the dots cover the verse')
        const ki = x.querySelector('.kicker'), ha = x.querySelector('.hero-ar'); if (ki && ha && B(ha).top < B(ki).bottom - 1) m.push('the word touches the label above it')
        for (const e of x.querySelectorAll('.fit, .ex-track')) if (e.scrollHeight > e.clientHeight + 4 && e.clientHeight < 76) m.push(`only ${e.clientHeight}px left for the part that scrolls`)
        const rb = f.querySelector('.retry-badge'); if (rb && B(rb).bottom > B(b).top + 1) m.push('the "Once more" badge covers the card')
        for (const e of x.querySelectorAll('button')) if (B(e).height < 40 && B(e).height && !e.closest('.lang-chip, .verse, .examples, figcaption')) { m.push(`small tap target ${Math.round(B(e).height)}px ${e.className}`); break }
        const kind = (x.className.match(/(\w+)-card/) || [0, x.querySelector('.match-opt') ? 'match' : x.querySelector('.build-slot') ? 'spell' : x.querySelector('input') ? 'type' : x.querySelector('.order-w') ? 'order' : x.querySelector('.gap') ? 'verse gap' : 'choice'])[1]
        return { kind, m, text: x.innerText.slice(0, 50).replace(/\s+/g, ' ') }
      })
      if (!r) break
      const k = `${size} ${r.kind}`; met[k] = (met[k] ?? 0) + 1
      for (const m of r.m) { bad++; console.log(`${size} ${lang} lesson ${i} ${r.kind}: ${m} | ${r.text}`) }
      if (out && (r.m.length || met[k] <= 2)) await p.screenshot({ path: path.join(out, `course-${size}-${lang}-${r.kind.replace(' ', '-')}-${i}-${n}${r.m.length ? '-BAD' : ''}.png`) })
      // any answer will do; then straight to the next card
      const on = await p.evaluate(async () => {
        const f = document.querySelector('.feed-card[aria-hidden=false]'), feed = document.querySelector('.feed'), i = Math.round(feed.scrollTop / feed.clientHeight), wait = ms => new Promise(r => setTimeout(r, ms))
        for (let q = 0; q < 60; q++) {
          if (f.querySelector('.feed-verdict .btn, .swipe-hint')) { feed.scrollTo({ top: (i + 1) * feed.clientHeight, behavior: 'instant' }); await wait(120); return feed.scrollTop / feed.clientHeight > i + 0.9 }
          if (f.querySelector('.match-opt')) { const a = [...f.querySelectorAll('.match-opt')], l = a.find((e, k) => k % 2 === 0 && !e.disabled), r = a.filter((e, k) => k % 2 && !e.disabled); l?.click(); await wait(20); r.length && r[q % r.length].click(); await wait(330); continue }
          const inp = f.querySelector('input'); if (inp) { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(inp, 'zz'); inp.dispatchEvent(new Event('input', { bubbles: true })) }
          f.querySelector('.opt:enabled, .tiles button:enabled, .order-w:enabled')?.click(); await wait(40); f.querySelector('.ex .btn.primary:enabled')?.click(); await wait(60)
        }
        return false
      })
      if (!on) break
    }
    await p.close()
  }
  await c.close()
}
let prayed = 0
;(async () => {
  const b = await chromium.launch()
  const only = process.env.UI_ONLY
  const jobs = only && only !== 'walks' ? [] : Object.keys(SIZES).flatMap(s => [['en', 'dark'], ['ml', 'light']].map(([l, t]) => [s, l, t])).concat([['se', 'ml', 'light', true], ['iphone', 'en', 'dark', true]])
  const res = []
  for (let i = 0; i < jobs.length; i += 8) res.push(...await Promise.allSettled(jobs.slice(i, i + 8).map(j => run(b, ...j))))
  const pr = only && only !== 'prayers' ? [] : await Promise.allSettled(Object.keys(SIZES).map(x => prayers(b, x)))
  pr.forEach(r => { if (r.status === 'rejected') { bad++; console.log('prayers stopped:', r.reason.message.split('\n')[0]) } })
  if (pr.length) walked.push(`${prayed} prayer cards in both languages`)
  res.forEach((r, i) => { if (r.status === 'rejected') { bad++; console.log(jobs[i].join('-'), 'stopped:', r.reason.message.split('\n')[0]) } })
  if (!only || only === 'course') {
    const n = Object.values(JSON.parse(fs.readFileSync(path.join(__dirname, '../public/data/curriculum.json'), 'utf8'))).flatMap(u => u.lessons).length, N = 36
    const todo = Array.from({ length: N }, (_, k) => [Math.floor((k * 17 % N) * n / N), k % 2 ? 'safari' : 'se', k % 4 < 2 ? 'ml' : 'en']), end = Date.now() + 75000
    for (const r of await Promise.allSettled([1, 2, 3, 4].map(() => course(b, todo, end)))) if (r.status === 'rejected') { bad++; console.log('course stopped:', r.reason.message.split('\n')[0]) }
    walked.push(`${N - todo.length} of ${N} places in the course: ${Object.entries(met).map(([k, v]) => `${k} ${v}`).join(', ')}`)
  }
  await b.close()
  console.log(walked.join('\n'))
  console.log(bad ? `${bad} to look at` : 'No layout problems found')
  process.exit(bad ? 1 : 0)
})()
