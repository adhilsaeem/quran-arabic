import { describe, expect, it } from 'vitest'
import { fresh } from './game'
import { isEmpty, mergeStates } from './merge'

describe('joining two copies of progress', () => {
  it('keeps the best of both and this device’s settings', () => {
    const a = fresh(), b = fresh()
    a.xp = 120; b.xp = 80
    a.days = { '2027-01-01': 30 }; b.days = { '2027-01-01': 50, '2027-01-02': 20 }
    a.lessons = { l1: { crowns: 2, best: 90 } }; b.lessons = { l1: { crowns: 1, best: 100 }, l2: { crowns: 1, best: 60 } }
    a.cards = { 1: { box: 2, due: 5, seen: 3, wrong: 0, last: 100 } }
    b.cards = { 1: { box: 4, due: 9, seen: 5, wrong: 1, last: 200 }, 2: { box: 1, due: 1, seen: 1, wrong: 0, last: 50 } }
    a.achievements = { first: 500 }; b.achievements = { first: 300, ten: 400 }
    a.streak = { count: 3, lastDay: '2027-01-01', freezes: 1, best: 3 }; b.streak = { count: 4, lastDay: '2027-01-02', freezes: 0, best: 9 }
    a.stats.answered = 10; b.stats.answered = 20; a.stats.bestCombo = 7
    a.settings.theme = 'light'; b.settings.theme = 'dark'; a.settings.reminders.on = true
    const m = mergeStates(a, b)
    expect(m.xp).toBe(120)
    expect(m.days).toEqual({ '2027-01-01': 50, '2027-01-02': 20 })
    expect(m.lessons).toEqual({ l1: { crowns: 2, best: 100 }, l2: { crowns: 1, best: 60 } })
    expect(m.cards[1].box).toBe(4) // the later review wins
    expect(m.cards[2]).toBeDefined()
    expect(m.achievements).toEqual({ first: 300, ten: 400 })
    expect(m.streak).toEqual({ count: 4, lastDay: '2027-01-02', freezes: 0, best: 9 })
    expect(m.stats).toMatchObject({ answered: 20, bestCombo: 7 })
    expect(m.settings.theme).toBe('light')
    expect(m.settings.reminders.on).toBe(true)
  })
  it('keeps the better measured pace and the furthest placement', () => {
    const a = fresh(), b = fresh(), pace = { level: 2, recall: 0.8, recallN: 5, fresh: 1, freshN: 4, hold: 0 }
    a.pace = pace; b.pace = { ...pace, level: 4, recallN: 60 }; b.startUnit = 7
    expect(mergeStates(a, b)).toMatchObject({ pace: { level: 4 }, startUnit: 7 })
    expect(mergeStates(b, a)).toMatchObject({ pace: { level: 4 }, startUnit: 7 })
    expect(mergeStates(fresh(), fresh()).pace).toBeUndefined()
  })
  it('tells an untouched copy', () => {
    const s = fresh()
    expect(isEmpty(s)).toBe(true)
    s.xp = 5
    expect(isEmpty(s)).toBe(false)
  })
})
