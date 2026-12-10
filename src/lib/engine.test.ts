import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import type { DuaData, Root, Unit, Word } from './data'
import { buildData, type Data } from './DataContext'
import { BACKLOG, buildSet, levelOf, nextSteps, newStepsFor, spread } from './engine'
import { isGraded, isReview, itemWords, type Item } from './exercises'
import { DAY, fresh } from './game'

const json = <T,>(p: string): T => JSON.parse(readFileSync(new URL('../../public/data/' + p, import.meta.url), 'utf8'))
let d: Data
beforeAll(() => {
  vi.stubGlobal('fetch', async (u: string) => ({ ok: true, json: async () => json(String(u).replace(/^.*data\//, '')) }))
  d = buildData(json<Word[]>('words.json'), json<Root[]>('roots.json'), json<Unit[]>('curriculum.json'), json<DuaData>('duas.json'))
})
const card = (box: number, due: number) => ({ box, due, seen: 1, wrong: 0, last: 0 })

describe('learning stream', () => {
  it('starts with the first course words, then the first prayer lesson in course order', () => {
    const s = fresh(); s.settings.readsArabic = true
    const first = d.units[0].lessons[0]
    const steps = nextSteps(d, s, 8)
    expect(steps[0]).toEqual({ kind: 'words', lesson: first.id, ids: first.words.slice(0, 2) })
    const di = steps.findIndex(x => x.kind === 'dua')
    expect(di).toBeGreaterThan(0)
    // the dua comes where the curriculum puts it: after the word lessons before it
    const order = d.units.flatMap(u => u.lessons).map(l => l.id)
    const dl = steps[di].kind === 'dua' ? steps[di].lesson.id : ''
    for (const st of steps.slice(0, di)) if (st.kind === 'words') expect(order.indexOf(st.lesson)).toBeLessThan(order.indexOf(dl))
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
