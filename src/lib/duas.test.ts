import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { skel } from '../../scripts/skel.mjs'
import type { DuaData, Root, Unit, Word } from './data'
import { buildData, isUnlocked, nextLesson, type Data } from './DataContext'
import { buildLesson, isGraded } from './exercises'
import { awardDhikr, canListen, dayKey, fresh, migrate } from './game'

const json = <T,>(p: string): T => JSON.parse(readFileSync(new URL('../../public/data/' + p, import.meta.url), 'utf8'))
let d: Data
beforeAll(() => {
  vi.stubGlobal('fetch', async (u: string) => ({ ok: true, json: async () => json(String(u).replace(/^.*data\//, '')) }))
  d = buildData(json<Word[]>('words.json'), json<Root[]>('roots.json'), json<Unit[]>('curriculum.json'), json<DuaData>('duas.json'))
})

describe('listening switch', () => {
  it('is off while muted or paused, and back after the pause', () => {
    const s = fresh(), now = Date.now()
    expect(canListen(s, now)).toBe(true)
    s.settings.noListenUntil = now + 1000
    expect(canListen(s, now)).toBe(false)
    expect(canListen(s, now + 2000)).toBe(true)
    s.settings.muted = true
    expect(canListen(s, now + 2000)).toBe(false)
  })
})

describe('dhikr XP', () => {
  it('pays once per dua per day', () => {
    const s = fresh(), t = Date.parse('2026-05-01T10:00')
    expect(awardDhikr(s, 'tasbih', t)).toBe(5)
    expect(awardDhikr(s, 'tasbih', t + 3600e3)).toBe(0)
    expect(awardDhikr(s, 'ayat-kursi', t)).toBe(5)
    expect(awardDhikr(s, 'tasbih', t + 864e5)).toBe(5)
    expect(s.xp).toBe(15); expect(s.dhikr.tasbih).toBe(dayKey(t + 864e5))
  })
  it('keeps the Quran course as main for people who started before duas existed', () => {
    expect(migrate({ v: 2, lessons: { u1l1: { crowns: 1, best: 90 } }, settings: { sound: true } }).settings.focus).toBe('quran')
    expect(migrate({ v: 2, settings: {} }).settings.focus).toBe('dua')
  })
})

describe('spelling key', () => {
  it('ignores marks, dagger alif and alif spelling differences', () => {
    expect(skel('الرَّحْمَٰنِ')).toBe(skel('الرَّحْمَانِ'))
    expect(skel('ٱلْحَمْدُ')).toBe(skel('الْحَمْدُ'))
    expect(skel('عَلَىٰ')).toBe(skel('عَلَي'))
    expect(skel('رَبِّ')).not.toBe(skel('رَبَّنَا'))
  })
})

describe('duas course', () => {
  it('has every lesson word and item resolvable', () => {
    expect(d.duas.length).toBeGreaterThan(50)
    for (const x of d.duas) for (const l of x.lines) for (const id of l.w) expect(d.byId.has(id), `${x.id} word ${id}`).toBe(true)
    for (const u of d.duaUnits) for (const l of u.lessons) for (const it of l.items ?? []) expect(d.duaById.has(it.split(':')[0]), it).toBe(true)
  })
  it('links dua words to the same Quran word', () => {
    const al = d.duaPool.find(w => w.form === 'الْحَمْدُ' || w.form === 'ٱلْحَمْدُ')
    if (al && d.linkOf.has(al.id)) expect(d.byId.get(d.linkOf.get(al.id)!)!.en.toLowerCase()).toContain('praise')
    expect(d.linkOf.size).toBeGreaterThan(200)
  })
  it('unlocks each track on its own', () => {
    const s = fresh()
    expect(nextLesson(d, s, 'dua')?.id).toBe('d1')
    expect(nextLesson(d, s, 'quran')?.id).toBe('u1l1')
    expect(isUnlocked(d, s, 'd2')).toBe(false)
    s.lessons.d1 = { crowns: 1, best: 100 }
    expect(nextLesson(d, s, 'dua')?.id).toBe('d2')
  })
  it('builds every dua lesson with a card first and graded exercises', async () => {
    const s = fresh()
    for (const u of d.duaUnits) for (const l of u.lessons) {
      const items = await buildLesson(d, s, l)
      expect(items[0].t, l.id).toBe('dua')
      expect(items.filter(isGraded).length, l.id).toBeGreaterThanOrEqual(4)
      for (const it of items) if (it.t === 'order') expect(it.tiles.slice().sort()).toEqual(it.words.map((_, i) => i))
    }
  })
  it('has no listening exercises when listening is paused', async () => {
    const s = fresh(); s.settings.noListenUntil = Date.now() + 60e3
    const { setState } = await import('./store').then(m => ({ setState: (x: typeof s) => m.commit(y => Object.assign(y, x)) }))
    setState(s)
    for (const l of [...d.duaUnits[0].lessons, ...d.units[0].lessons]) {
      const items = await buildLesson(d, s, l)
      expect(items.some(i => i.t === 'choice' && i.kind === 'listen'), l.id).toBe(false)
    }
  })
})
