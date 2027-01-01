import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import type { DuaData, Form, Root, Unit, Word } from './data'
import { buildData, type Data } from './DataContext'
import { nextSteps, planSteps } from './engine'
import { DAY, dueIds, fresh, gradeCard } from './game'
import { applyPlacement, buildRound, ROUND, RUNGS, startAfter } from './placement'

const json = <T,>(p: string): T => JSON.parse(readFileSync(new URL('../../public/data/' + p, import.meta.url), 'utf8'))
let d: Data
beforeAll(() => { d = buildData(json<Word[]>('words.json'), json<Root[]>('roots.json'), json<Unit[]>('curriculum.json'), json<DuaData>('duas.json'), json<Form[]>('forms.json')) })
const reader = () => { const s = fresh(); s.settings.readsArabic = true; return s }
const wordsOf = (us: Unit[]) => us.flatMap(u => u.lessons).filter(l => l.kind === 'lesson').flatMap(l => l.words).map(id => d.canon(id))

describe('placement check', () => {
  it('asks five meanings a round, from units in the course', async () => {
    for (let r = 0; r < RUNGS.length; r++) {
      const items = await buildRound(d, reader(), r)
      expect(items).toHaveLength(ROUND)
      for (const i of items) expect(i).toMatchObject({ t: 'choice', kind: 'meaning' })
    }
    expect([0, 1, 4, 8].map(startAfter)).toEqual([0, 1, 7, 31])
  })
  it('takes earlier words as known, spread over the coming weeks, and keeps words being learned', () => {
    const s = reader(), now = Date.now(), ids = wordsOf(d.units.slice(0, 7))
    const mine = { box: 1, due: now - DAY, seen: 4, wrong: 2, last: 0 }
    s.cards[ids[0]] = { ...mine }
    applyPlacement(d, s, 7, now)
    expect(s.cards[ids[0]]).toEqual(mine)
    expect(ids.every(id => s.cards[id])).toBe(true)
    expect(dueIds(s, now + 2 * DAY)).toEqual([ids[0]])
    for (let day = 3; day < 21; day++) expect(dueIds(s, now + (day + 1) * DAY).length - dueIds(s, now + day * DAY).length).toBeLessThan(20)
    expect(dueIds(s, now + 22 * DAY)).toHaveLength(Object.keys(s.cards).length)
    gradeCard(s, ids[5], false, now + 20 * DAY)
    expect(s.cards[ids[5]].box).toBe(0)
  })
  it('goes on with new words, every third set with what was skipped, and drops nothing', () => {
    const s = reader(), all = nextSteps(d, s, 1e6)
    applyPlacement(d, s, 7)
    const next = new Set(wordsOf(d.units.slice(7)))
    for (const n of [0, 1]) { s.stats.sessions = n; const st = planSteps(d, s, 0)[0]; expect(st.kind === 'words' && next.has(d.canon(st.ids[0]))).toBe(true) }
    s.stats.sessions = 2
    const st = planSteps(d, s, 0)[0]
    const id = st.kind === 'words' ? st.lesson : st.lesson.id
    expect(d.units.slice(0, 7).some(u => u.lessons.some(l => l.id === id))).toBe(true)
    const big = (x: typeof all) => x.flatMap(y => y.kind === 'words' ? [] : [y.lesson.id]).sort()
    expect(big(nextSteps(d, s, 1e6))).toEqual(big(all))
  })
})
