// The placement check: finds where in the course someone who already knows Quran words should start.
import { lessonReady, type Word } from './data'
import type { Data } from './DataContext'
import { exercise, setSession, shuffle, type Item } from './exercises'
import { placeCard, type State } from './game'

/** units asked about (by position in the course, from 0): closer together at the start, where the common words are */
export const RUNGS = [0, 1, 3, 6, 10, 15, 22, 30]
export const ROUND = 5
/** right answers needed to pass a round */
export const ROUND_PASS = 4

const unitWords = (d: Data, u: number) => d.units[u].lessons.filter(l => l.kind === 'lesson').flatMap(l => l.words).map(id => d.byId.get(id)).filter((w): w is Word => !!w)

/** One round: five words of the rung's unit, "What does this mean?". */
export async function buildRound(d: Data, s: State, rung: number): Promise<Item[]> {
  await lessonReady()
  setSession(s)
  const ws = unitWords(d, RUNGS[rung])
  return Promise.all(shuffle(ws).slice(0, ROUND).map(w => exercise('meaning', w, ws, d.pool)))
}

/** The unit to start at after passing this many rounds: the one after the last unit passed (0 = the beginning). */
export const startAfter = (passed: number) => (passed ? RUNGS[passed - 1] + 1 : 0)

/** the words before a unit that have no card yet */
export const newlyKnown = (d: Data, s: State, unit: number) => [...new Set(d.units.slice(0, unit).flatMap((_, u) => unitWords(d, u)).map(w => d.canon(w.id)))].filter(id => !s.cards[id])

/**
 * Starts the course at `unit`: words before it count as known, and are checked over the next 3 to 21 days, the most
 * advanced first (they are the least sure). Words already being learned keep their progress.
 */
export function applyPlacement(d: Data, s: State, unit: number, now = Date.now()) {
  const ids = newlyKnown(d, s, unit).reverse()
  ids.forEach((id, k) => placeCard(s, id, now, 3 + (18 * k) / Math.max(1, ids.length - 1)))
  s.startUnit = Math.max(s.startUnit ?? 0, unit)
  return ids.length
}
