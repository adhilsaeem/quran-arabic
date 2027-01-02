import { describe, expect, it } from 'vitest'
import { typedOk } from '../components/ex/TypeIt'
import { gloss, translit, type Word } from './data'
import { distractors } from './exercises'
import { addXp, applySession, coverage, DAY, dayKey, dueIds, fresh, gradeCard, knownIds, level, liveStreak, migrate, paceOf, updatePace, xpFor, type State } from './game'

const at = (d: string) => Date.parse(d + 'T10:00')

describe('migrate', () => {
  it('drops the old adhkar reminders, and keeps the practice one', () => {
    const r = (x: object) => migrate({ v: 2, settings: { reminders: x } }).settings.reminders
    expect(r({ on: true, practice: '20:15', morning: '06:30', evening: null, asked: true })).toEqual({ on: true, practice: '20:15', asked: true })
    expect(r({ on: true, practice: null, morning: '06:30', evening: '17:30' })).toEqual({ on: false, practice: '19:00' })
  })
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
    gradeCard(s, 1, true, t); gradeCard(s, 1, true, t + DAY); gradeCard(s, 1, true, t + 4 * DAY)
    expect(s.cards[1].box).toBe(3)
    gradeCard(s, 1, false, t + 5 * DAY)
    expect(s.cards[1]).toMatchObject({ box: 1, wrong: 1, seen: 4 })
    expect(dueIds(s, t + 5 * DAY)).toEqual([])
    expect(dueIds(s, t + 6 * DAY)).toEqual([1])
  })
  it('a right answer before the word is due changes nothing', () => {
    const s = fresh(), t = at('2026-03-01')
    gradeCard(s, 1, true, t)
    const { box, due } = s.cards[1]
    for (let i = 1; i < 6; i++) gradeCard(s, 1, true, t + i * 6e4)
    expect(s.cards[1]).toMatchObject({ box, due, seen: 6 })
    gradeCard(s, 1, false, t + 7 * 6e4) // a miss still counts
    expect(s.cards[1].box).toBe(0)
  })
  it('a word said to be known comes back in a week, and starts over if it was not', () => {
    const s = fresh(), t = at('2026-03-01')
    applySession(s, { words: { 1: true, 2: false, 3: true }, claimed: [1, 2], answered: 3, correct: 2, bestCombo: 1, ms: 1, passLessons: [] }, () => 0, t)
    expect([1, 2, 3].map(i => s.cards[i].box)).toEqual([3, 0, 1])
    expect(dueIds(s, t + 6 * DAY)).not.toContain(1)
    gradeCard(s, 1, false, t + 7 * DAY)
    expect(s.cards[1].box).toBe(0)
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

describe('pace', () => {
  const t0 = at('2026-03-01')
  /** n sets of `k` due words (or new ones), `right` of them remembered */
  const play = (s: State, sets: number, k: number, right: number, due: boolean) => {
    for (let i = 0; i < sets; i++) {
      const words: Record<number, boolean> = {}
      for (let j = 0; j < k; j++) { const id = 1000 * (s.stats.sessions + 1) + j; words[id] = j < right; if (due) s.cards[id] = { box: 1, due: t0 - 1, seen: 1, wrong: 0, last: 0 } }
      applySession(s, { words, answered: k, correct: Math.max(right, Math.ceil(k * 0.7)), bestCombo: 0, ms: 1, passLessons: [] }, () => 0, t0)
    }
    return s.pace!.level
  }
  it('starts at Normal, also for progress saved before it', () => {
    expect(paceOf(fresh()).name).toBe('Normal')
    const old = fresh(); delete old.pace
    expect(paceOf(migrate(JSON.parse(JSON.stringify(old)))).words).toBe(4)
  })
  it('a quick first day reaches Fast; Very fast needs words remembered later', () => {
    const s = fresh()
    expect(play(s, 20, 5, 5, false)).toBe(3)
    expect(play(s, 6, 10, 10, true)).toBe(4)
  })
  it('moves one level at a time, with two sets in between', () => {
    const s = fresh(); play(s, 1, 30, 30, true)
    expect(s.pace).toMatchObject({ level: 3, hold: 2 })
    expect(play(s, 2, 10, 10, true)).toBe(3)
    expect(play(s, 1, 10, 10, true)).toBe(4)
  })
  it('eases off when words are forgotten, stays put in between, and comes back', () => {
    const s = fresh()
    // right answers come first in each set, so the running share swings a little around 80%
    expect(play(s, 8, 5, 4, true)).toBe(2)
    expect(play(s, 9, 10, 6, true)).toBe(1)
    expect(play(s, 9, 10, 10, true)).toBeGreaterThan(1)
  })
  it('a set below 60% eases off; extra practice never changes the pace', () => {
    const s = fresh(), bad = { words: {}, answered: 10, correct: 4, bestCombo: 0, ms: 1 }
    applySession(s, bad, () => 0, t0); expect(s.pace!.level).toBe(2)
    applySession(s, { ...bad, passLessons: [] }, () => 0, t0); expect(s.pace!.level).toBe(1)
  })
  it('goes by a word\'s own first question, not by a failed matching round', () => {
    const s = fresh(), words: Record<number, boolean> = {}, first: Record<number, boolean> = {}
    for (let i = 1; i <= 25; i++) { s.cards[i] = { box: 2, due: t0 - 1, seen: 1, wrong: 0, last: 0 }; words[i] = false; first[i] = true }
    updatePace(s, { words, first, answered: 30, correct: 25, passLessons: [] }, t0)
    expect(s.pace).toMatchObject({ level: 3, recall: 1 })
  })
  it('skips a box for words never missed, once memory is good', () => {
    const s = fresh(); play(s, 3, 10, 10, true)
    s.cards[1] = { box: 1, due: t0 - 1, seen: 1, wrong: 0, last: 0 }; s.cards[2] = { box: 1, due: t0 - 1, seen: 3, wrong: 1, last: 0 }
    gradeCard(s, 1, true, t0); gradeCard(s, 2, true, t0)
    expect([s.cards[1].box, s.cards[2].box]).toEqual([3, 2])
  })
})
