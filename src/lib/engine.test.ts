import { readFileSync } from 'node:fs'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { gloss, loadVerse, loadVerseMl, noteOf, posLabel, setLang, type DuaData, type Form, type Hadith, type Root, type Unit, type Word } from './data'
import { buildData, type Data } from './DataContext'
import { buildSet, levelOf, nextSteps, planSteps, spread, verseOfDay } from './engine'
import { exercise, glossSpan, isGraded, isReview, itemWords, senseCheck, setSession, type Item } from './exercises'
import { applySession, DAY, dueIds, fresh, knownIds, PACE } from './game'
import { GRAMMAR, grammarById, grammarText } from './grammar'
import { lt, t } from './i18n'
import { quranInfo } from '../components/WordCard'

const json = <T,>(p: string): T => JSON.parse(readFileSync(new URL('../../public/data/' + p, import.meta.url), 'utf8'))
let d: Data
beforeAll(() => {
  vi.stubGlobal('fetch', async (u: string) => ({ ok: true, json: async () => json(String(u).replace(/^.*data\//, '')) }))
  d = buildData(json<Word[]>('words.json'), json<Root[]>('roots.json'), json<Unit[]>('curriculum.json'), json<DuaData>('duas.json'), json<Form[]>('forms.json'))
})
const card = (box: number, due: number) => ({ box, due, seen: 1, wrong: 0, last: 0 })
// one fixed "due yesterday" time: calling Date.now() per card spreads a big loop over several milliseconds, which
// changes the order reviews come in (most overdue first) and so which words a set holds (a flaky hadith test)
const YESTERDAY = Date.now() - DAY

describe('learning stream', () => {
  it('starts with the first course words, in course order, with a prayer lesson soon', () => {
    const s = fresh(); s.settings.readsArabic = true
    const first = d.units[0].lessons[0]
    const steps = nextSteps(d, s, 14)
    expect(steps[0]).toMatchObject({ kind: 'words', lesson: first.id })
    expect(steps[0].kind === 'words' && steps[0].ids[0]).toBe(first.words[0])
    const order = d.units.flatMap(u => u.lessons).map(l => l.id)
    const at = (st: (typeof steps)[number]) => order.indexOf(st.kind === 'words' ? st.lesson : st.lesson.id)
    for (let i = 1; i < steps.length; i++) expect(at(steps[i])).toBeGreaterThanOrEqual(at(steps[i - 1]))
    expect(steps.some(x => x.kind === 'dua')).toBe(true)
    expect(steps.some(x => x.kind === 'grammar')).toBe(false) // grammar comes inside word steps now
  })
  it('skips words already learned and duas already done', () => {
    const s = fresh(); s.settings.readsArabic = true
    const first = d.units[0].lessons[0]
    for (const id of first.words) s.cards[id] = card(1, Date.now() + DAY)
    const steps = nextSteps(d, s, 3)
    expect(steps.every(x => x.kind !== 'words' || x.lesson !== first.id)).toBe(true)
  })
  it('starts with the letters for someone who cannot read Arabic yet', () => {
    const s = fresh(); s.settings.readsArabic = false
    expect(nextSteps(d, s, 1)[0].kind).toBe('letters')
  })
})

describe('basic forms first', () => {
  const path = () => d.units.flatMap(u => u.lessons)
  it('teaches the first words in their basic form, with their own recitation', () => {
    for (const id of d.units[0].lessons.filter(l => l.kind === 'lesson').flatMap(l => l.words)) {
      const w = d.byId.get(id)!
      expect(w.need ?? []).toEqual([])
      expect(w.hasAudio).toBe(true)
    }
    // a plain day, not "the day" / "days"
    const yawm = d.words.find(w => w.lemma === 'يَوْم')!
    expect(yawm.need).toBeUndefined()
    expect(d.formsOf.get(yawm.id)!.map(f => f.cats!.join())).toContain('pl')
  })
  /** lesson contents in path order: words with their families, forms lessons, and where each rule is introduced */
  const flat = () => path().flatMap(l => [...(l.intro ? ['@' + l.intro] : []),
    ...(l.kind === 'lesson' ? l.words.flatMap(id => [id, ...(l.fam?.[id] ?? [])]) : l.kind === 'forms' ? l.words : []).map(String)])
  it('never shows a word or a form before the grammar it needs', () => {
    const taught = new Set<string>(), known = new Set<number>()
    for (const x of flat()) {
      if (x.startsWith('@')) { taught.add(grammarById.get(x.slice(1))!.cat); continue }
      const w = d.byId.get(+x)!
      for (const c of w.cats ?? w.need ?? []) expect(taught.has(c), `${w.form} needs ${c}`).toBe(true)
      if (w.of) expect(known.has(w.of), `${w.form} before its word`).toBe(true)
      known.add(w.id)
    }
    expect(taught.size).toBe(11)
  })
  it('teaches a word with its family: forms right after it, and look-alikes in the same lesson', () => {
    const l = path().find(l => l.kind === 'lesson' && l.fam && Object.keys(l.fam).length)!
    const [wid, fids] = Object.entries(l.fam!)[0]
    for (const f of fids) expect(d.byId.get(f)!.of).toBe(+wid)
    // مَا "what" and مَا "not" are written the same: same lesson
    const ma = d.words.filter(w => w.form === 'مَا').map(w => w.id)
    expect(ma).toHaveLength(2)
    const lessonOf = (id: number) => path().find(l => l.kind === 'lesson' && l.words.includes(id))!.id
    expect(lessonOf(ma[0])).toBe(lessonOf(ma[1]))
  })
  it('teaches feminine words as forms of their masculine word, after the feminine rule', () => {
    const order = flat()
    const fem = order.indexOf('@g-fem')
    expect(fem).toBeGreaterThan(order.indexOf('@g-past'))
    const muMin = d.words.find(w => w.lemma === 'مُؤْمِن')!, muMina = d.words.find(w => w.lemma === 'مُؤْمِنَة')!
    expect(muMina.femOf).toBe(muMin.id)
    const f = d.formsOf.get(muMin.id)!.find(f => f.cats!.includes('fem'))!
    if (order.includes(String(f.id))) expect(order.indexOf(String(f.id))).toBeGreaterThan(fem)
    expect(order).not.toContain(String(muMina.id))
    const qala = d.words.find(w => w.lemma === 'قالَ')!
    expect(d.formsOf.get(qala.id)!.some(f => f.cats!.join() === 'fem,past')).toBe(true)
  })
  it('explains a rule right before the first form that needs it, in the same set', async () => {
    const s = fresh(); s.settings.readsArabic = true
    const li = path().findIndex(l => l.intro === 'g-the')
    for (const l of path().slice(0, li)) for (const id of [...l.words, ...Object.values(l.fam ?? {}).flat()]) s.cards[id] = card(1, Date.now() + DAY)
    for (const l of path().slice(0, li)) if (l.kind === 'dua') s.lessons[l.id] = { crowns: 1, best: 100 }
    let set = await buildSet(d, s)
    for (let k = 0; k < 4 && !set.lessons.includes('g-the'); k++) { for (const id of set.fresh) s.cards[id] = card(1, Date.now() + DAY); set = await buildSet(d, s) }
    expect(set.lessons).toContain('g-the')
    const rule = set.items.findIndex(i => i.t === 'rule')
    const form = set.items.findIndex(i => i.t === 'word' && i.word.cats?.includes('def'))
    expect(rule).toBeGreaterThanOrEqual(0)
    expect(rule).toBeLessThan(form)
    const f = (set.items[form] as { word: { parts?: unknown[] } }).word
    expect(f.parts?.length).toBeGreaterThan(1) // ٱلْ "the" + the word
  })
  it('explains iḍāfa, negation and verb patterns once each, right before a word they explain', async () => {
    const softs = path().filter(l => l.soft)
    expect(softs.map(l => l.soft).sort()).toEqual(['g-dem', 'g-idafa', 'g-neg', 'g-vf'])
    expect(d.words.filter(w => w.gram?.includes('vf')).every(w => w.pos === 'V' && w.vf! > 1)).toBe(true)
    for (const l of softs) {
      const g = grammarById.get(l.soft!)!
      expect(l.words.some(id => d.byId.get(id)!.gram?.includes(g.cat))).toBe(true)
      const s = fresh(); s.settings.readsArabic = true
      const li = path().indexOf(l)
      for (const x of path().slice(0, li)) { for (const id of [...x.words, ...Object.values(x.fam ?? {}).flat()]) s.cards[id] = card(1, Date.now() + DAY); if (x.kind === 'dua' || x.intro || x.soft) s.lessons[x.kind === 'dua' ? x.id : (x.intro ?? x.soft)!] = { crowns: 1, best: 100 } }
      let set = await buildSet(d, s)
      for (let k = 0; k < 8 && !set.lessons.includes(g.id); k++) { for (const id of set.fresh) s.cards[id] = card(1, Date.now() + DAY); set = await buildSet(d, s) }
      expect(set.lessons, g.id).toContain(g.id)
      const rule = set.items.findIndex(i => i.t === 'rule' && i.grammar.id === g.id)
      const word = set.items.findIndex(i => i.t === 'word' && !!i.word.gram?.includes(g.cat))
      expect(rule).toBeGreaterThanOrEqual(0)
      expect(rule).toBeLessThan(word)
    }
  })
  it('compares look-alikes side by side and checks them in a verse', async () => {
    const s = fresh(); s.settings.readsArabic = true
    const ma = d.words.filter(w => w.form === 'مَا')
    const l = path().find(l => l.kind === 'lesson' && l.words.includes(ma[0].id))!
    const li = path().indexOf(l)
    for (const x of path().slice(0, li)) { for (const id of [...x.words, ...Object.values(x.fam ?? {}).flat()]) s.cards[id] = card(1, Date.now() + DAY); if (x.kind === 'dua' || x.intro) s.lessons[x.kind === 'dua' ? x.id : x.intro!] = { crowns: 1, best: 100 } }
    for (const id of l.words) if (!ma.some(m => m.id === id)) s.cards[id] = card(1, Date.now() + DAY)
    const set = await buildSet(d, s)
    const cmp = set.items.find(i => i.t === 'compare')
    expect(cmp && cmp.t === 'compare' && cmp.rows.map(r => r.wid).sort()).toEqual(ma.map(m => m.id).sort())
    const chk = set.items.find(i => i.t === 'choice' && i.kind === 'sense')
    expect(chk && chk.t === 'choice' && chk.verse).toBeDefined()
  })
  it('puts little words with the same meaning side by side, each with its use (لَا / لَمْ "not")', async () => {
    const lam = d.byId.get(31)!, la = d.byId.get(5)!
    expect(lam.same).toContain(5)
    for (const w of d.words.filter(w => w.same)) for (const id of w.same!) expect(gloss(d.byId.get(id)!)).not.toBe(gloss(w))
    const s = fresh(); s.settings.readsArabic = true
    const l = path().find(l => l.kind === 'lesson' && l.words.includes(lam.id))!
    const li = path().indexOf(l)
    for (const x of path().slice(0, li)) { for (const id of [...x.words, ...Object.values(x.fam ?? {}).flat()]) s.cards[id] = card(1, Date.now() + DAY); if (x.kind === 'dua' || x.intro) s.lessons[x.kind === 'dua' ? x.id : x.intro!] = { crowns: 1, best: 100 } }
    for (const id of l.words) if (id !== lam.id) s.cards[id] = card(1, Date.now() + DAY)
    const set = await buildSet(d, s)
    const cmp = set.items.find(i => i.t === 'compare' && i.title().startsWith('Same meaning'))
    expect(cmp && cmp.t === 'compare' && cmp.rows.map(r => r.wid)).toEqual(expect.arrayContaining([lam.id, la.id]))
    expect(cmp && cmp.t === 'compare' && cmp.rows.every(r => r.note?.())).toBe(true)
  })
  it('gives a word with several meanings one verse for each', () => {
    const aya = d.words.find(w => w.lemma === 'آيَة')!
    expect(aya.senses!.map(x => x.en)).toEqual(['sign', 'verse'])
    for (const x of aya.senses!) expect(x.ref).toMatch(/^\d+:\d+$/)
  })
})

describe('sets', () => {
  it('a first set teaches new words with a card before their check, and has no reviews yet', async () => {
    const s = fresh(); s.settings.readsArabic = true
    const set = await buildSet(d, s)
    expect(set.fresh.length).toBeGreaterThanOrEqual(2)
    const firstCard = set.items.findIndex(i => i.t === 'word')
    const firstCheck = set.items.findIndex(i => isGraded(i) && itemWords(i).includes(set.fresh[0]))
    expect(firstCard).toBeGreaterThanOrEqual(0)
    expect(firstCard).toBeLessThan(firstCheck)
    expect(set.items.some(isReview)).toBe(false)
  })
  it('brings due words back, most overdue first, and keeps the set short', async () => {
    const s = fresh(); s.settings.readsArabic = true
    const ids = d.units[0].lessons[0].words.slice(0, 3)
    ids.forEach((id, k) => { s.cards[id] = card(2, Date.now() - (k + 1) * DAY) })
    const set = await buildSet(d, s)
    const rev = set.items.filter(isReview).flatMap(itemWords)
    expect(new Set(rev)).toEqual(new Set(ids))
    expect(set.items.filter(isGraded).length).toBeLessThanOrEqual(22)
  })
  it('switches to catch-up with a big review backlog', async () => {
    const s = fresh(); s.settings.readsArabic = true
    const { backlog } = PACE[1]
    expect(planSteps(d, s, backlog + 1)).toHaveLength(1)
    expect(planSteps(d, s, 3)).toHaveLength(2)
    for (const w of d.words.slice(0, backlog + 10)) s.cards[w.id] = card(1, YESTERDAY)
    const set = await buildSet(d, s)
    expect(set.mode).toBe('catch-up')
    expect(set.items.filter(isReview).length).toBeGreaterThanOrEqual(8)
  })
  it('does not keep asking about one word and its forms, in a set or from set to set', async () => {
    const s = fresh(); s.settings.readsArabic = true
    const fam = (id: number) => d.canon(d.byId.get(id)!.of ?? id)
    vi.useFakeTimers({ toFake: ['Date'] })
    try {
      const t0 = Date.parse('2027-01-03T10:00')
      let prev = new Set<number>(), early = 0, same = 0
      for (let k = 0; k < 40; k++) { // five sets a day, everything right but every ninth question
        vi.setSystemTime(t0 + Math.floor(k / 5) * DAY + (k % 5) * 6e5)
        const set = await buildSet(d, s), asked: Record<number, number> = {}, words: Record<number, boolean> = {}
        set.items.filter(isGraded).forEach((i, n) => {
          for (const f of new Set(itemWords(i).map(fam))) asked[f] = (asked[f] ?? 0) + 1
          for (const id of itemWords(i).map(d.canon)) words[id] = (words[id] ?? true) && n % 9 !== 4
        })
        if (!set.lessons.some(l => d.lessonById.get(l)?.lesson.kind === 'dua')) expect(Math.max(0, ...Object.values(asked)), `set ${k}`).toBeLessThanOrEqual(4)
        const now = new Set(set.items.filter(isReview).flatMap(itemWords).map(d.canon).filter(id => s.cards[id].due > Date.now()))
        for (const id of now) { early++; if (prev.has(id)) same++ }
        prev = now
        applySession(s, { answered: 10, correct: 9, bestCombo: 3, ms: 1, words, passLessons: set.lessons } as Parameters<typeof applySession>[1], d.cov)
      }
      expect(same, `${early} early reviews`).toBe(0)
    } finally { vi.useRealTimers() }
  })
  it('never asks about a new word before its card', async () => {
    for (let k = 0; k < 30; k++) {
      const s = fresh(); s.settings.readsArabic = true
      for (const w of d.words.slice(0, k * 8)) s.cards[w.id] = card(1 + k % 3, k % 2 ? YESTERDAY : Date.now() + DAY)
      const { items, fresh: ids } = await buildSet(d, s)
      for (const id of ids) { const c = items.findIndex(i => i.t === 'word' && i.word.id === id), q = items.findIndex(i => isGraded(i) && itemWords(i).includes(id)); if (c >= 0 && q >= 0) expect(c).toBeLessThan(q) }
    }
  })
  it('does not ask about the same word twice in a row when it can avoid it', () => {
    const w = (id: number) => ({ t: 'type', wid: id, word: { id } as Word } as Item)
    const out = spread([w(1), w(1), w(2), w(3)])
    for (let i = 1; i < out.length; i++) expect(itemWords(out[i])[0]).not.toBe(itemWords(out[i - 1])[0])
  })
})

describe('levels', () => {
  it('rise with words learned and keep going past the table', () => {
    expect(levelOf(0)).toMatchObject({ level: 1, name: 'Beginner', into: 0, need: 10 })
    expect(levelOf(10).level).toBe(2)
    expect(levelOf(99).level).toBe(5)
    expect(levelOf(100)).toMatchObject({ level: 6, name: 'Elementary' })
    expect(levelOf(1100).level).toBe(16)
    expect(levelOf(1300).level).toBe(17)
    expect(levelOf(1300).name).toBe('Advanced')
  })
})

describe('"Complete the verse" hint', () => {
  it('finds a word\'s meaning in the verse translation', () => {
    const t = 'This is the Book about which there is no doubt'
    expect(t.slice(...glossSpan(t, '(is) the book')!)).toBe('Book')
    const u = 'Who believe in the unseen, establish prayer, and spend out of what We have provided for them,'
    expect(u.slice(...glossSpan(u, 'We have provided them')!)).toBe('provided')
    expect(glossSpan('And enter among My [righteous] servants', 'My slaves')).toBeNull() // a pronoun alone is no match
    expect(glossSpan('ʿAad denied the messengers', 'Aad')).not.toBeNull()
  })
  it('highlights it while the verse has unknown words, not once all the others are known', async () => {
    // a word with a short verse that has this very form and other Quran words
    const verses: Record<number, { n: number; w: [string, number, string][]; t: string }[]> = {}
    let w: Word | undefined
    for (const x of d.words.slice(0, 300)) for (const ref of x.ex) {
      const [c, a] = ref.split(':').map(Number)
      const v = (verses[c] ??= json(`verses/${c}.json`)).find(y => y.n === a)
      const tok = v?.w.find(y => y[1] === x.id)
      if (!w && v && tok && v.w.length <= 14 && v.w.some(y => y[1] > 0 && y[1] !== x.id) && glossSpan(v.t, tok[2])) w = { ...x, ex: [ref], form: tok[0] }
    }
    const s = fresh(); setSession(s)
    const a = await exercise('gap', w!, [], d.pool)
    expect(a.t === 'choice' && a.kind === 'gap' && a.verse?.hl).toBeTruthy()
    const [c, n] = w!.ex[0].split(':').map(Number)
    for (const x of verses[c].find(v => v.n === n)!.w) if (x[1] > 0) s.cards[x[1]] = card(3, Date.now() + DAY)
    setSession(s)
    const b = await exercise('gap', w!, [], d.pool)
    expect(b.t === 'choice' && b.kind === 'gap' && b.verse?.hl).toBeFalsy()
  })
  it('highlights it in the "what does it mean here?" check too, until the other words are known', async () => {
    let k = -1, it: Item | null = null, w = d.words[0], rows: { ar: string; en: string; ref: string }[] = [], n = 0, hit = 0
    const s = fresh(); setSession(s)
    for (const x of d.words.filter(x => x.senses)) {
      const rs = x.senses!.map(y => ({ ar: y.f, en: y.en, ref: y.ref }))
      for (let i = 0; i < rs.length; i++) {
        const got = await senseCheck(x, rs, i)
        if (!got) continue
        n++
        if (got.t === 'choice' && got.verse?.hl) { hit++; if (!it) { it = got; k = i; w = x; rows = rs } }
      }
    }
    expect(hit / n).toBeGreaterThan(0.5)
    expect(it?.t === 'choice' && it.kind === 'sense' && it.verse?.hl).toBeTruthy()
    const [c, a] = rows[k].ref.split(':').map(Number)
    for (const x of json<{ n: number; w: [string, number][] }[]>(`verses/${c}.json`).find(v => v.n === a)!.w) if (x[1] > 0) s.cards[x[1]] = card(3, Date.now() + DAY)
    setSession(s)
    const again = await senseCheck(w, rows, k)
    expect(again?.t === 'choice' && again.verse?.hl).toBeFalsy()
  })
})

describe('hadith', () => {
  const hs = json<Hadith[]>('hadith.json')
  const path = () => d.units.flatMap(u => u.lessons)
  it('has a short key line from each of the 42 hadiths, most words linked to a course word', () => {
    expect(hs.map(h => h.n)).toEqual(Array.from({ length: 42 }, (_, i) => i + 1))
    for (const h of hs) {
      expect(h.w.length, `hadith ${h.n}`).toBeGreaterThanOrEqual(2)
      expect(h.w.length).toBeLessThanOrEqual(16)
      expect(h.w.map(x => x[0]).join(' ')).toBe(h.ar.replace(/[،؟!.:]+(?=\s|$)/g, ''))
      for (const x of h.w) if (x[1] > 0) expect(d.byId.has(x[1]), `${x[0]} → ${x[1]}`).toBe(true)
      expect(h.w.every(x => x[2])).toBe(true) // every word has its meaning here
    }
    const all = hs.flatMap(h => h.w)
    expect(all.filter(x => x[1] > 0).length / all.length).toBeGreaterThan(0.75)
  })
  it('shows a hadith once most of its words are known, and never to a beginner', async () => {
    const s = fresh(); s.settings.readsArabic = true; s.stats.sessions = 1
    expect((await buildSet(d, s)).items.some(i => i.t === 'ayah' && i.hadith)).toBe(false)
    for (const l of path().slice(0, 160)) { for (const id of [...l.words, ...Object.values(l.fam ?? {}).flat()]) s.cards[id] = card(1, YESTERDAY); if (l.kind === 'dua' || l.intro || l.soft) s.lessons[l.kind === 'dua' ? l.id : (l.intro ?? l.soft)!] = { crowns: 1, best: 100 } }
    let card_: Item | undefined, gap: Item | undefined
    for (let k = 0; k < 12 && !(card_ && gap); k++) {
      s.stats.sessions = k
      const set = await buildSet(d, s)
      card_ ??= set.items.find(i => i.t === 'ayah' && i.hadith)
      gap ??= set.items.find(i => i.t === 'choice' && i.prompt() === 'Complete the hadith')
    }
    expect(card_ && card_.t === 'ayah' && card_.ref).toMatch(/^h:\d+$/)
    expect(gap).toBeDefined()
    if (gap?.t === 'choice') {
      const v = gap.verse!
      expect(v.toks![v.blank][1]).toBe(+gap.answer) // the left-out word is the answer
      expect(v.ref).toMatch(/^an-Nawawī \d+$/)
    }
  })
})

describe('home', () => {
  const path = () => d.units.flatMap(u => u.lessons)
  it('starts new learners in the Night theme', () => {
    expect(fresh().settings.theme).toBe('dark')
  })
  it('shows al-Fātiḥa 1:2 to a beginner, then a short verse of known words that stays the same all day', async () => {
    const s = fresh()
    const first = await verseOfDay(d, s, '2026-12-23')
    expect(first?.ref).toBe('1:2')
    for (const l of path().slice(0, 120)) for (const id of l.words) s.cards[id] = card(1, YESTERDAY)
    const a = await verseOfDay(d, s, '2026-12-23'), b = await verseOfDay(d, s, '2026-12-23')
    expect(a?.ref).toBe(b?.ref)
    expect(a!.words.length).toBeGreaterThanOrEqual(3)
    expect(a!.words.length).toBeLessThanOrEqual(10)
    expect(a!.known / a!.words.length).toBeGreaterThanOrEqual(0.5)
    expect(a!.known).toBe(a!.words.filter(w => a!.isKnown(w[1])).length)
    const days = await Promise.all(['2026-12-24', '2026-12-25', '2026-12-26'].map(k => verseOfDay(d, s, k)))
    expect(new Set([a!.ref, ...days.map(v => v?.ref)]).size).toBeGreaterThan(1) // it changes from day to day
  })
})

describe('dua word cards', () => {
  it("show the linked Quran word's details", () => {
    const w = d.byId.get(100020)!
    expect(w.pos).toBe('D')
    const { q, same } = quranInfo(d, w)!
    expect(same).toBe(true)
    expect(q.root).toBe('رحم')
    expect(q.freq).toBe(57)
    expect(q.ex.length).toBeGreaterThan(0)
  })
  it('show the Quran word a dua form comes from', () => {
    const pick = (f: string) => quranInfo(d, d.duaPool.find(x => x.form === f)!)
    expect(pick('وَبِحَمْدِكَ')).toMatchObject({ same: false, q: { root: 'حمد' } })
    expect(pick('اسْمُكَ')!.q.freq).toBeGreaterThan(30)
    expect(pick('مُحَمَّدًا')!.q.freq).toBe(4)
  })
  it('say "not in the Quran" only for words that really are not', () => {
    const none = d.duaPool.filter(w => !quranInfo(d, w)).map(w => w.form)
    expect(none.sort()).toEqual(['آمِين', 'الْفَلَاحِ', 'يَا'].sort())
    expect(d.duaPool.find(w => w.form === 'الْفَلَاحِ')!.root).toBe('فلح')
  })
  it('leave course words as they are, and name little words plainly', () => {
    const w = d.byId.get(195)!
    expect(quranInfo(d, w)).toEqual({ q: w, same: true })
    expect(posLabel(d.byId.get(25)!)).toBe('time word')
    expect(posLabel(d.byId.get(66)!)).toBe('place word')
    expect(posLabel(d.byId.get(477)!)).toBe('question word')
    expect(posLabel(d.byId.get(508)!)).toBe('question word')
  })
})

describe('malayalam', () => {
  const ML = /[\u0D00-\u0D7F]/
  afterAll(async () => { await setLang('en') })
  it('gives every course word, form and dua word a Malayalam meaning, and Malayalam verse translations', async () => {
    await setLang('ml')
    const ids = d.units.flatMap(u => u.lessons).flatMap(l => [...l.words, ...Object.values(l.fam ?? {}).flat()])
    for (const id of ids) { const w = d.byId.get(id); if (w) expect(gloss(w), `${id} ${w.form}`).toMatch(ML) }
    for (const w of d.duaPool) expect(gloss(w), `${w.id} ${w.form}`).toMatch(ML)
    expect(await loadVerseMl('1:2')).toMatch(ML)
    expect(await loadVerseMl('2:255')).toMatch(ML)
  })
  it('keeps the answers of a Malayalam set distinct, and English untouched once switched back', async () => {
    await setLang('ml')
    const s = fresh(); s.settings.readsArabic = true; s.settings.lessonLang = 'ml'
    for (const l of d.units.flatMap(u => u.lessons).slice(0, 60)) for (const id of l.words) s.cards[id] = card(1, YESTERDAY)
    for (let k = 0; k < 4; k++) {
      s.stats.sessions = k
      for (const it of (await buildSet(d, s)).items) if (it.t === 'choice') {
        const texts = it.options.map(o => o.text?.() ?? o.ar)
        expect(new Set(texts).size, it.prompt() + ': ' + texts.join(' / ')).toBe(texts.length)
      }
    }
    await setLang('en')
    expect(gloss(d.byId.get(3)!)).toBe('Allah')
    expect(fresh().settings.lang).toBe('en')
  })
  it('a set made in one language can be read in both: same cards and answers, and no two alike', async () => {
    await setLang('en')
    const s = fresh(); s.settings.readsArabic = true
    for (const l of d.units.flatMap(u => u.lessons).slice(0, 60)) for (const id of l.words) s.cards[id] = card(1, YESTERDAY)
    const texts = (items: Item[]) => items.map(i => i.t === 'choice' ? [i.prompt(), ...i.options.map(o => o.text?.() ?? o.ar!)] : i.t === 'match' ? i.pairs.map(p => p.right.text!()) : i.t === 'compare' ? [i.title(), ...i.rows.map(r => r.en())] : [])
    let meanings = 0
    for (let k = 0; k < 6; k++) {
      s.stats.sessions = k
      const { items } = await buildSet(d, s), en = texts(items)
      await setLang('ml')
      const ml = texts(items)
      await setLang('en')
      expect(texts(items)).toEqual(en)
      items.forEach((i, n) => {
        if (i.t !== 'choice' && i.t !== 'match') return
        for (const x of [en[n], ml[n]]) expect(new Set(x).size, x.join(' / ')).toBe(x.length)
        if (i.t === 'choice') { expect(ml[n][0]).toMatch(ML); expect(ml[n][0]).not.toBe(en[n][0]) }
        if (i.t === 'match' || i.kind === 'meaning') { meanings++; for (const x of i.t === 'match' ? ml[n] : ml[n].slice(1)) expect(x).toMatch(ML) }
      })
    }
    expect(meanings).toBeGreaterThan(3)
  })
  it('never offers an English answer in a Malayalam question', async () => {
    await setLang('ml')
    for (const w of d.words.slice(0, 150)) { const i = await exercise('meaning', w, [], d.pool); if (i.t === 'choice') for (const o of i.options) expect(o.text?.(), w.form).not.toMatch(/[A-Za-z]{3}/) }
    await setLang('en')
  })
  it('keeps the app’s text in English, and shows questions, grammar cards and notes in Malayalam, and English again after', async () => {
    await setLang('ml')
    expect(t('Continue')).toBe('Continue')
    expect(t('{n} new words', { n: 3 })).toBe('3 new words')
    expect(lt('What does this mean?')()).toMatch(ML)
    expect(lt('Which one is {name}?', { name: 'alif' })()).toMatch(/alif/)
    for (const g of GRAMMAR) {
      const L = grammarText(g)
      expect(L.title, g.id).toMatch(ML)
      expect(L.rules.length, g.id).toBe(g.rules.length)
      L.rules.forEach((r, i) => {
        expect(r.body, `${g.id} ${i}`).toMatch(ML)
        expect(r.ex.map(e => e.to), `${g.id} ${i}`).toEqual(g.rules[i].ex.map(e => e.to))
        for (const e of r.ex) expect(e.toEn, `${g.id} ${e.to}`).toMatch(ML)
      })
    }
    expect(noteOf(d.byId.get(5)!)).toMatch(ML)
    const set = await buildSet(d, fresh())
    const ch = set.items.find(i => i.t === 'choice')
    if (ch) expect(ch.prompt()).toMatch(ML)
    await setLang('en')
    expect(lt('What does this mean?')()).toBe('What does this mean?')
    expect(grammarText(GRAMMAR[0]).title).toBe(GRAMMAR[0].title)
    expect(noteOf(d.byId.get(5)!)).toMatch(/^Says no/)
  })
})

describe('lesson language', () => {
  it('lessons can be in Malayalam, other screens are in English', async () => {
    const { langFor } = await import('./data')
    expect(langFor('/play', { lang: 'en', lessonLang: 'ml' })).toBe('ml')
    expect(langFor('/practice/3', { lang: 'en', lessonLang: 'ml' })).toBe('ml')
    expect(langFor('/', { lang: 'en', lessonLang: 'ml' })).toBe('en')
    expect(langFor('/placement', { lessonLang: 'ml' })).toBe('ml')
    // Malayalam chosen for the whole app in an older version: lessons keep it, until switched
    expect(langFor('/me', { lang: 'ml' })).toBe('en')
    expect(langFor('/play', { lang: 'ml', lessonLang: 'en' })).toBe('en')
    expect(langFor('/play', { lang: 'ml' })).toBe('ml')
    expect(langFor('/playground', { lessonLang: 'ml' })).toBe('en')
    expect(langFor('/me', {})).toBe('en')
  })
})

describe('words a lemma groups together', () => {
  it('هَٰذَا is its own word; the other pointing words are its forms', async () => {
    const { isBaseToken, ofWord } = await import('./data')
    const w = d.byId.get(12)!
    expect(w.form).toMatch(/^هَ/); expect(w.en).toBe('this')
    expect(w.own).toBeGreaterThan(150); expect(w.own).toBeLessThan(w.freq)
    const fs = d.formsOf.get(12)!.map(f => f.en)
    for (const en of ['that', 'this, feminine', 'that, feminine', 'these', 'those']) expect(fs).toContain(en)
    for (const f of d.formsOf.get(12)!) expect(f.own).toBeGreaterThan(20)
    // its verses have هَٰذَا, highlighted alone
    for (const ref of w.ex) {
      const v = (await loadVerse(ref))!
      expect(v.w.some(tok => isBaseToken(w, tok))).toBe(true)
    }
    const v56 = (await loadVerse('56:11'))!
    expect(v56.w[0][1]).toBe(12)
    expect(ofWord(w, v56.w[0])).toBe(false) // أُولَٰئِكَ is not هَٰذَا
    expect(isBaseToken(w, ['وَهَـٰذَا', 12, ''])).toBe(true)
  })
  it('ٱلَّذِى counts and shows only itself; ٱلَّتِى is a form', async () => {
    const { isBaseToken } = await import('./data')
    const w = d.byId.get(8)!
    expect(w.own).toBeGreaterThan(200); expect(w.own).toBeLessThan(w.freq)
    for (const ref of w.ex) expect((await loadVerse(ref))!.w.some(tok => isBaseToken(w, tok))).toBe(true)
    expect(isBaseToken(w, ['ٱلَّذِينَ', 8, ''])).toBe(false)
    expect(d.formsOf.get(8)!.some(f => f.en === 'she who, which' && f.cats!.includes('fem'))).toBe(true)
  })
  it('teaches "This and that" with هَٰذَا', () => {
    const l = d.units.flatMap(u => u.lessons).find(x => x.soft === 'g-dem')!
    expect(l.words).toContain(12)
    expect(grammarById.get('g-dem')).toBeDefined()
  })
})

// ---- pace: whole learners, played through the real engine (seeded, so the numbers don't wobble)
const seeded = (seed: number) => () => { seed = (seed + 0x6D2B79F5) | 0; let x = Math.imul(seed ^ (seed >>> 15), 1 | seed); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 2 ** 32 }
/** `days` days of `perDay` sets by someone who remembers a due word with chance p (and gets new ones right a bit more often) */
async function learner(p: number, { days = 30, perDay = 4, level = 0, start = fresh(), seed = 7 } = {}) {
  const rnd = seeded(seed), spy = vi.spyOn(Math, 'random').mockImplementation(rnd)
  const s = start; s.settings.readsArabic = true
  const t0 = Date.now(), queue: number[] = [], levels: number[] = []
  vi.useFakeTimers({ toFake: ['Date'] })
  try {
    for (let day = 0; day < days; day++) {
      vi.setSystemTime(t0 + day * DAY)
      for (let k = 0; k < perDay; k++) {
        if (level) s.pace = { level, recall: 0, recallN: 0, fresh: 0, freshN: 0, hold: 9 } // a fixed pace, to compare with
        const set = await buildSet(d, s)
        const words: Record<number, boolean> = {}, first: Record<number, boolean> = {}
        let answered = 0, correct = 0
        for (const it of set.items.filter(isGraded)) {
          const ids = itemWords(it).map(d.canon)
          const ok = it.t === 'match' || it.t === 'order' ? rnd() < 0.5 + p / 2 : rnd() < (ids.some(i => first[i] === undefined && s.cards[i]) ? p : 0.3 + 0.7 * p)
          answered++; if (ok) correct++
          for (const i of ids) { words[i] = (words[i] ?? true) && ok; if (it.t !== 'match' && it.t !== 'order') first[i] ??= ok }
        }
        applySession(s, { words, first, answered, correct, bestCombo: 0, ms: 1, passLessons: set.lessons }, d.cov)
        levels.push(s.pace!.level)
      }
      queue.push(dueIds(s).length)
    }
  } finally { vi.useRealTimers(); spy.mockRestore() }
  return { words: knownIds(s).length, cards: Object.keys(s.cards).length, queue, levels, s }
}

describe('pace in the feed', () => {
  it('gives about as many new words as the level says, families whole, and one step in catch-up', () => {
    const s = fresh(); s.settings.readsArabic = true
    const size = (level: number, due = 0) => { s.pace = { level, recall: 0, recallN: 0, fresh: 0, freshN: 0, hold: 0 }; return planSteps(d, s, due).reduce((n, x) => n + (x.kind === 'words' ? x.ids.length : 0), 0) }
    const ns = [1, 2, 3, 4].map(l => size(l))
    for (const [i, n] of ns.entries()) { expect(n).toBeLessThanOrEqual(PACE[i].words + 1); if (i) expect(n).toBeGreaterThan(ns[i - 1]) }
    s.pace!.level = 4
    expect(planSteps(d, s, PACE[3].backlog + 1)).toHaveLength(1)
    // a very big pile: every other set is reviews only
    s.stats.sessions = 1; expect(planSteps(d, s, 2 * PACE[3].backlog + 1)).toHaveLength(0)
    s.stats.sessions = 2; expect(planSteps(d, s, 2 * PACE[3].backlog + 1)).toHaveLength(1)
  })
  it('Normal never makes a set of one new word when more words follow', () => {
    const s = fresh(); s.settings.readsArabic = true
    for (const u of d.units) for (const l of u.lessons.filter(l => l.kind === 'lesson')) {
      const steps = planSteps(d, s, 0), n = steps.reduce((a, x) => a + (x.kind === 'words' ? x.ids.length : 0), 0)
      if (n === 1) { const next = nextSteps(d, s, 2)[1]; expect(next?.kind, l.id).not.toBe('words') }
      for (const id of [...l.words, ...Object.values(l.fam ?? {}).flat()]) s.cards[d.canon(id)] = card(1, Date.now() + DAY)
      for (const x of u.lessons) if (x.kind === 'dua' || x.kind === 'grammar') s.lessons[x.id] = { crowns: 1, best: 100 }
    }
  })
  it('a big set asks half its new words again and matches the others', async () => {
    const s = fresh(); s.settings.readsArabic = true
    s.pace = { level: 4, recall: 1, recallN: 30, fresh: 1, freshN: 30, hold: 0 }
    const set = await buildSet(d, s)
    expect(set.fresh.length).toBeGreaterThanOrEqual(7)
    const asked = new Set(set.items.slice(set.items.findLastIndex(i => i.t === 'word') + 1).filter(i => isGraded(i) && i.t !== 'match').flatMap(itemWords))
    expect(asked.size).toBeGreaterThan(0)
    expect(set.items.some(i => i.t === 'match')).toBe(true)
  })
  it('over 30 days: good memory learns clearly more than a fixed pace, weak memory is not flooded', async () => {
    const good = await learner(0.95), goodFixed = await learner(0.95, { level: 2 })
    expect(good.levels.at(-1)).toBe(4)
    expect(good.words).toBeGreaterThan(goodFixed.words * 1.3)
    expect(Math.max(...good.queue.slice(-10))).toBeLessThan(2 * PACE[3].backlog)
    // one learner's numbers swing by 10–20 with luck, so the weak ones are averaged
    let cards = 0, queue = 0
    const seeds = [7, 8, 9, 10]
    for (const seed of seeds) {
      const weak = await learner(0.6, { seed }), fixed = await learner(0.6, { level: 2, seed })
      expect(weak.levels.at(-1)).toBe(1)
      cards += (weak.cards - fixed.cards) / seeds.length; queue += (weak.queue.at(-1)! - fixed.queue.at(-1)!) / seeds.length
    }
    expect(cards).toBeLessThanOrEqual(3) // no more words started
    expect(queue).toBeLessThanOrEqual(8)
  }, 60000)
  it('never shows a form before its grammar, at the fastest pace', async () => {
    const s = fresh(); s.settings.readsArabic = true
    const good = await learner(1, { days: 12, perDay: 8, start: s })
    for (const id of Object.keys(good.s.cards).map(Number)) for (const c of d.byId.get(id)?.cats ?? []) {
      const g = GRAMMAR.find(x => x.cat === c)
      if (g) expect(good.s.lessons[g.id]?.crowns, `${d.byId.get(id)!.form} needs ${g.id}`).toBeGreaterThan(0)
    }
  }, 60000)
})
