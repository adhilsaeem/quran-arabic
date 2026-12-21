import { describe, expect, it } from 'vitest'
import { typedOk } from '../components/ex/TypeIt'
import { gloss, translit, type Word } from './data'
import { distractors } from './exercises'
import { addXp, applySession, coverage, DAY, dayKey, dueIds, fresh, gradeCard, knownIds, level, liveStreak, migrate, xpFor } from './game'

const at = (d: string) => Date.parse(d + 'T10:00')

describe('migrate', () => {
  it('turns v1 MVP progress into v2 and keeps the cards', () => {
    const s = migrate({ lessons: { u1l1: 80 }, cards: { 3: { box: 2, due: 5 }, 9: { box: 9, due: 1 } } })
    expect(s.v).toBe(2)
    expect(s.cards[3]).toMatchObject({ box: 2, due: 5 })
    expect(s.cards[9].box).toBe(5) // clamped
    expect(s.onboarded).toBe(true)
  })
  it('survives junk', () => { expect(migrate('x')).toEqual(fresh()); expect(migrate(null)).toEqual(fresh()) })
  it('fills fields missing from an older v2', () => {
    const s = migrate({ v: 2, xp: 40, settings: { sound: false } })
    expect(s.xp).toBe(40); expect(s.settings.sound).toBe(false); expect(s.settings.haptics).toBe(true); expect(s.streak.count).toBe(0)
  })
})

describe('forms', () => {
  it('learning another form of a word is not a new word', () => {
    const s = fresh()
    gradeCard(s, 5, true); gradeCard(s, 100003, true); gradeCard(s, 200010, true)
    expect(knownIds(s)).toEqual([5, 100003])
  })
  it('progress saved before grammar steps and forms still loads', () => {
    const s = migrate({ v: 2, course: 2, onboarded: true, xp: 300, lessons: { c1l1: { crowns: 1, best: 90 } }, cards: { 1: { box: 2, due: 0, seen: 2, wrong: 0, last: 0 } } })
    expect(s.cards[1].box).toBe(2); expect(s.lessons.c1l1.crowns).toBe(1); expect(s.settings.theme).toBe('light')
  })
})

describe('streaks', () => {
  it('starts, continues and breaks by local day', () => {
    const s = fresh(); s.goal = 20
    expect(addXp(s, 10, at('2026-03-01'))).toBe(false)
    expect(addXp(s, 10, at('2026-03-01'))).toBe(true)
    expect(s.streak.count).toBe(1)
    addXp(s, 30, at('2026-03-02')); expect(s.streak.count).toBe(2)
    expect(liveStreak(s, at('2026-03-03'))).toBe(2) // still alive the next day
    expect(liveStreak(s, at('2026-03-04'))).toBe(0) // missed a day, no freeze
    addXp(s, 30, at('2026-03-05')); expect(s.streak.count).toBe(1)
  })
  it('earns a freeze every 7 days and spends it on a missed day', () => {
    const s = fresh(); s.goal = 10
    for (let i = 0; i < 7; i++) addXp(s, 10, at('2026-03-01') + i * DAY)
    expect(s.streak).toMatchObject({ count: 7, freezes: 1 })
    expect(liveStreak(s, at('2026-03-09'))).toBe(7) // one missed day covered
    addXp(s, 10, at('2026-03-09'))
    expect(s.streak).toMatchObject({ count: 8, freezes: 0, best: 8 })
  })
  it('dayKey uses local dates', () => { expect(dayKey(new Date(2026, 0, 5, 23, 59).getTime())).toBe('2026-01-05') })
})

describe('levels and XP', () => {
  it('follows the curve', () => { expect([0, 49, 50, 150, 300, 2250].map(level)).toEqual([1, 1, 2, 3, 4, 10]) })
  it('gives combo and perfect bonuses', () => {
    expect(xpFor({ correct: 10, answered: 10, bestCombo: 10 })).toMatchObject({ base: 100, comboBonus: 25, perfectBonus: 20, xp: 145 })
    expect(xpFor({ correct: 3, answered: 5, bestCombo: 2 }).xp).toBe(30)
  })
})

describe('spaced repetition', () => {
  it('moves up on success and back two boxes on a miss', () => {
    const s = fresh(), t = at('2026-03-01')
    gradeCard(s, 1, true, t); gradeCard(s, 1, true, t); gradeCard(s, 1, true, t)
    expect(s.cards[1].box).toBe(3)
    gradeCard(s, 1, false, t)
    expect(s.cards[1]).toMatchObject({ box: 1, wrong: 1, seen: 4 })
    expect(dueIds(s, t)).toEqual([])
    expect(dueIds(s, t + DAY)).toEqual([1])
  })
  it('computes coverage from known words', () => {
    const s = fresh(); gradeCard(s, 1, true); gradeCard(s, 2, false)
    expect(coverage(s, id => (id === 1 ? 30 : 70), 100)).toBeCloseTo(0.3)
  })
})

describe('applySession', () => {
  it('passes a lesson at 60%, awards XP and achievements', () => {
    const s = fresh(), cov = () => 0
    const r = applySession(s, { lessonId: 'u1l1', words: { 1: true, 2: false }, answered: 10, correct: 6, bestCombo: 3, ms: 1000 }, cov)
    expect(r.passed).toBe(true); expect(s.lessons.u1l1.crowns).toBe(1); expect(s.xp).toBe(60)
    expect(r.newAchievements).toContain('first')
    const r2 = applySession(s, { lessonId: 'u1l2', words: {}, answered: 10, correct: 5, bestCombo: 0, ms: 1 }, cov)
    expect(r2.passed).toBe(false); expect(s.lessons.u1l2.crowns).toBe(0)
  })
  it('a passed test-out unlocks the lessons it covers', () => {
    const s = fresh()
    applySession(s, { words: {}, answered: 10, correct: 9, bestCombo: 9, ms: 1, passLessons: ['u1l1', 'u1l2'] }, () => 0)
    expect(s.lessons.u1l2.crowns).toBe(1)
  })
})

const W = (id: number, form: string, en: string, pos = 'N'): Word => ({ id, form, en, pos, lemma: form, root: null, sub: '', tr: 'x', freq: 1, ex: [], img: null })
describe('exercises', () => {
  it('distractors never repeat the answer, a spelling or a meaning', () => {
    const answer = W(1, 'مِن', 'from', 'P')
    const pool = [W(2, 'مِنْ', 'out of', 'P'), W(3, 'عَن', 'From', 'P'), W(4, 'فِي', 'in', 'P'), W(5, 'إِلَى', 'to', 'P'), W(6, 'عَلَى', 'on', 'P'), W(7, 'لا', 'not', 'P'), W(8, 'لَا', 'no', 'P')]
    for (let k = 0; k < 50; k++) {
      const ds = distractors(answer, [], pool)
      expect(ds).toHaveLength(3)
      expect(ds.map(d => d.id)).not.toContain(1)
      expect(ds.map(d => d.id)).not.toContain(2) // same letters as the answer
      expect(ds.map(d => d.id)).not.toContain(3) // same meaning
      expect(new Set(ds.map(d => d.form.replace(/[ً-ْ]/g, ''))).size).toBe(3)
    }
  })
  it('tidies glosses and transliteration', () => {
    expect(gloss({ en: '(the) Lord', pos: 'N' })).toBe('Lord')
    expect(gloss({ en: 'Verily', pos: 'P' })).toBe('verily')
    expect(gloss({ en: '(is) the one', pos: 'N' })).toBe('the one')
    expect(gloss({ en: 'Musa', pos: 'PN' })).toBe('Musa')
    expect(translit({ tr: 'l-kitābi' })).toBe('al-kitābi')
    expect(translit({ tr: 'l-lahi' })).toBe('allāhi')
    expect(translit({ tr: 'wal-lahu' })).toBe('wallāhu')
  })
  it('accepts lenient typed transliteration', () => {
    expect(typedOk('qala', 'qāla')).toBe(true)
    expect(typedOk('Al-Laha', 'al-laha')).toBe(true)
    expect(typedOk('laha', 'al-laha')).toBe(true)
    expect(typedOk('yawmu', 'yawma')).toBe(false)
    expect(typedOk('  ', 'x')).toBe(false)
  })
})
