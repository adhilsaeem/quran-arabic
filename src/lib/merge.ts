// Joins two copies of progress (this device's and the account's) without losing what either learned.
// Pure, tested in merge.test.ts; used by src/lib/sync.ts when two devices saved in between.
import type { State } from './game'

const maxBy = <T,>(a: Record<string, T>, b: Record<string, T>, pick: (x: T, y: T) => T) => {
  const out: Record<string, T> = { ...a }
  for (const [k, v] of Object.entries(b)) out[k] = k in out ? pick(out[k], v) : v
  return out
}

/** `here` is this device: its settings (goal, theme, language, reminders) win; learning is the best of both. */
export function mergeStates(here: State, there: State): State {
  const newerStreak = here.streak.lastDay !== there.streak.lastDay
    ? (here.streak.lastDay > there.streak.lastDay ? here.streak : there.streak)
    : (here.streak.count >= there.streak.count ? here.streak : there.streak)
  const stats = { ...here.stats }
  for (const k of Object.keys(stats) as (keyof State['stats'])[]) stats[k] = Math.max(here.stats[k] ?? 0, there.stats[k] ?? 0)
  return {
    ...here,
    onboarded: here.onboarded || there.onboarded,
    xp: Math.max(here.xp, there.xp),
    course: Math.max(here.course, there.course),
    days: maxBy(here.days, there.days, Math.max),
    streak: { ...newerStreak, best: Math.max(here.streak.best, there.streak.best, newerStreak.count) },
    lessons: maxBy(here.lessons, there.lessons, (x, y) => ({ crowns: Math.max(x.crowns, y.crowns), best: Math.max(x.best, y.best) })),
    // a card's latest review carries its whole schedule
    cards: maxBy(here.cards as Record<string, State['cards'][number]>, there.cards as Record<string, State['cards'][number]>,
      (x, y) => (y.last > x.last || (y.last === x.last && y.seen > x.seen) ? y : x)),
    achievements: maxBy(here.achievements, there.achievements, Math.min), // first time earned
    dhikr: maxBy(here.dhikr, there.dhikr, (x, y) => (y > x ? y : x)),
    stats,
    // the pace measured over more reviews; the furthest starting point
    pace: (there.pace?.recallN ?? -1) > (here.pace?.recallN ?? -1) ? there.pace : here.pace,
    startUnit: Math.max(here.startUnit ?? 0, there.startUnit ?? 0) || undefined,
  }
}

/** True when nothing has been learned on this copy yet. */
export const isEmpty = (s: State) => s.xp === 0 && !Object.keys(s.lessons).length && !Object.keys(s.cards).length
