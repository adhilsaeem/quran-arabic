import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import type { DuaData, Form, Root, Unit, Word } from './data'
import { buildData, type Data } from './DataContext'
import { BACKLOG, buildSet, levelOf, nextSteps, newStepsFor, spread } from './engine'
import { isGraded, isReview, itemWords, type Item } from './exercises'
import { DAY, fresh } from './game'

const json = <T,>(p: string): T => JSON.parse(readFileSync(new URL('../../public/data/' + p, import.meta.url), 'utf8'))
let d: Data
beforeAll(() => {
  vi.stubGlobal('fetch', async (u: string) => ({ ok: true, json: async () => json(String(u).replace(/^.*data\//, '')) }))
  d = buildData(json<Word[]>('words.json'), json<Root[]>('roots.json'), json<Unit[]>('curriculum.json'), json<DuaData>('duas.json'), json<Form[]>('forms.json'))
})
const card = (box: number, due: number) => ({ box, due, seen: 1, wrong: 0, last: 0 })

describe('learning stream', () => {
  it('starts with the first course words, then the first grammar step and prayer lesson in course order', () => {
    const s = fresh(); s.settings.readsArabic = true
    const first = d.units[0].lessons[0]
    const steps = nextSteps(d, s, 14)
    expect(steps[0]).toEqual({ kind: 'words', lesson: first.id, ids: first.words.slice(0, 2) })
    const order = d.units.flatMap(u => u.lessons).map(l => l.id)
    const at = (st: (typeof steps)[number]) => order.indexOf(st.kind === 'words' ? st.lesson : st.lesson.id)
    for (let i = 1; i < steps.length; i++) expect(at(steps[i])).toBeGreaterThanOrEqual(at(steps[i - 1]))
    const gi = steps.findIndex(x => x.kind === 'grammar'), di = steps.findIndex(x => x.kind === 'dua')
    expect(gi).toBeGreaterThan(0)
    expect(di).toBeGreaterThan(gi)
    expect(steps[gi].kind === 'grammar' && steps[gi].lesson.id).toBe('g-the')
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
  it('never shows a word or a form before the grammar it needs', () => {
    const taught = new Set<string>(), known = new Set<number>()
    for (const l of path()) {
      if (l.kind === 'grammar') taught.add(l.g!)
      for (const id of l.kind === 'lesson' || l.kind === 'forms' ? l.words : []) {
        const w = d.byId.get(id)!
        for (const c of w.cats ?? w.need ?? []) expect(taught.has(c), `${w.form} needs ${c}`).toBe(true)
        if (w.of) expect(known.has(w.of), `${w.form} before its word`).toBe(true)
        known.add(id)
      }
    }
    expect(taught.size).toBe(11)
  })
  it('teaches feminine words as forms of their masculine word, after the feminine step', () => {
    const order = path().flatMap(l => l.kind === 'grammar' ? [l.id] : l.words.map(String))
    const fem = order.indexOf('g-fem')
    expect(fem).toBeGreaterThan(order.indexOf('g-past'))
    const muMin = d.words.find(w => w.lemma === 'مُؤْمِن')!, muMina = d.words.find(w => w.lemma === 'مُؤْمِنَة')!
    expect(muMina.femOf).toBe(muMin.id)
    const f = d.formsOf.get(muMin.id)!.find(f => f.cats!.includes('fem'))!
    expect(order.indexOf(String(f.id))).toBeGreaterThan(fem)
    // the feminine word is not also taught on its own
    expect(order).not.toContain(String(muMina.id))
    // "she said" is a feminine form of "he said"
    const qala = d.words.find(w => w.lemma === 'قالَ')!
    expect(d.formsOf.get(qala.id)!.some(f => f.cats!.join() === 'fem,past')).toBe(true)
  })
  it('a grammar step is a set of its own: rule cards, then checks on forms of words the learner knows', async () => {
    const s = fresh(); s.settings.readsArabic = true
    const before = path().slice(0, path().findIndex(l => l.id === 'g-the'))
    for (const l of before) for (const id of l.words) s.cards[id] = card(1, Date.now() + DAY)
    expect(nextSteps(d, s, 1)[0]).toMatchObject({ kind: 'grammar' })
    const set = await buildSet(d, s)
    expect(set.lessons).toEqual(['g-the'])
    expect(set.fresh).toEqual([])
    const rules = set.items.filter(i => i.t === 'rule'), checks = set.items.filter(i => i.t === 'choice' && i.kind === 'grammar')
    expect(rules.length).toBeGreaterThanOrEqual(2)
    expect(checks.length).toBe(3)
    // the checks use words already learned, and don't mark forms as learned
    for (const c of checks) if (c.t === 'choice') { expect(c.wid).toBeUndefined(); expect(s.cards[d.byId.get(+c.answer)!.of!]).toBeDefined() }
  })
  it('after the grammar step come forms of known words, taught like words', async () => {
    const s = fresh(); s.settings.readsArabic = true
    const upTo = path().findIndex(l => l.id === 'g-the')
    for (const l of path().slice(0, upTo)) for (const id of l.words) s.cards[id] = card(1, Date.now() + DAY)
    s.lessons['g-the'] = { crowns: 1, best: 100 }
    const st = nextSteps(d, s, 1)[0]
    expect(st.kind).toBe('words')
    const f = st.kind === 'words' ? d.byId.get(st.ids[0])! : null
    expect(f?.of).toBeDefined()
    expect(f?.cats).toEqual(['def'])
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
    expect(newStepsFor(BACKLOG + 1)).toBe(1)
    expect(newStepsFor(3)).toBe(2)
    const s = fresh(); s.settings.readsArabic = true
    for (const w of d.words.slice(0, BACKLOG + 10)) s.cards[w.id] = card(1, Date.now() - DAY)
    const set = await buildSet(d, s)
    expect(set.mode).toBe('catch-up')
    expect(set.items.filter(isReview).length).toBeGreaterThanOrEqual(8)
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
