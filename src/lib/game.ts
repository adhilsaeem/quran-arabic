import type { IconName } from '../components/Icon'
import { tk } from './i18n'
// Pure game rules: state shape, XP, levels, streaks, spaced repetition, achievements.
// No browser APIs here, so it can be unit-tested; src/lib/store.ts persists it.

export interface Card { box: number; due: number; seen: number; wrong: number; last: number
  /** taken as known (placement check, "I know this") and not reviewed yet: a miss starts it from the beginning */
  placed?: boolean }
export interface LessonRec { crowns: number; best: number }
/** Push reminders. The time is local "HH:MM". */
export interface Reminders {
  on: boolean
  practice: string
  /** the one-time "Remind me every day" offer was shown */
  asked?: boolean
  /** local day the server was told the daily goal is met */
  goalSent?: string
}
export const defaultReminders = (): Reminders => ({ on: false, practice: '19:00' })

export interface Settings {
  sound: boolean; haptics: boolean; readsArabic: boolean | null
  reminders: Reminders
  /** colour theme: Night (dark, the default for new users) or Parchment (light) */
  theme: 'light' | 'dark'
  /** language of meanings and verse translations: English or Malayalam (missing in older saves = English) */
  lang?: 'en' | 'ml'
  /** lessons in another language than the app (the EN / മല button at the top of a lesson); missing = same as the app */
  lessonLang?: 'en' | 'ml'
  /** silences recitation, speech and effects */
  muted: boolean
  /** the one-time "save your progress to an account" offer was answered (first-use screen or Home) */
  accountAsked?: boolean
  /** no longer used: listening is now switched off per lesson (kept so old saved data still type-checks) */
  noListenUntil?: number
  /** no longer used: there is one course now */
  focus?: 'dua' | 'quran'
}
export interface State {
  v: 2
  onboarded: boolean
  xp: number
  goal: number
  /** local day (YYYY-MM-DD) -> XP earned that day */
  days: Record<string, number>
  streak: { count: number; lastDay: string; freezes: number; best: number }
  lessons: Record<string, LessonRec>
  cards: Record<number, Card>
  achievements: Record<string, number>
  stats: { answered: number; correct: number; sessions: number; perfect: number; ms: number; bestCombo: number }
  settings: Settings
  /** dua id -> local day its dhikr XP was last earned */
  dhikr: Record<string, string>
  /** course layout this progress was last matched to (2 = one mixed course; see syncCourse in DataContext) */
  course: number
  /** how fast new words come (see PACE); missing = Normal, nothing measured yet */
  pace?: Pace
  /** units before this one were passed in the placement check: their prayers, grammar and forms come every third set */
  startUnit?: number
}

export const DAY = 864e5
/** Leitner boxes: days until the next review. */
export const INTERVALS = [0, 1, 3, 7, 16, 35]
export const MAX_BOX = INTERVALS.length - 1
export const KNOWN_BOX = 1

export const fresh = (): State => ({
  v: 2, onboarded: false, xp: 0, goal: 50, days: {},
  streak: { count: 0, lastDay: '', freezes: 0, best: 0 },
  lessons: {}, cards: {}, achievements: {}, dhikr: {}, course: 2,
  stats: { answered: 0, correct: 0, sessions: 0, perfect: 0, ms: 0, bestCombo: 0 },
  settings: { sound: true, haptics: true, readsArabic: null, muted: false, reminders: defaultReminders(), theme: 'dark', lang: 'en' },
})

/** Saved reminder settings. Until January 2027 there were also adhkar reminders, and each could be switched off: those are
 *  dropped, and a device that had only them has its reminders off now. */
const reminders = (r?: Partial<Omit<Reminders, 'practice'>> & { practice?: string | null }): Reminders => {
  const d = defaultReminders()
  if (!r) return d
  return { on: !!r.on && r.practice !== null, practice: r.practice ?? d.practice, ...(r.asked !== undefined && { asked: r.asked }), ...(r.goalSent !== undefined && { goalSent: r.goalSent }) }
}

/** Accepts anything found in storage (v1 MVP progress, v2, junk) and returns a valid v2 state. */
export function migrate(raw: unknown): State {
  const s = fresh()
  if (!raw || typeof raw !== 'object') return s
  const r = raw as Record<string, unknown>
  if (r.v === 2) {
    const v = r as unknown as State
    // progress saved before the one-course layout is matched to it once the data has loaded;
    // progress saved before themes was shown light (Parchment), and stays so
    return { ...s, ...v, course: v.course ?? 1, dhikr: { ...v.dhikr }, streak: { ...s.streak, ...v.streak }, stats: { ...s.stats, ...v.stats }, settings: { ...s.settings, ...v.settings, theme: v.settings?.theme ?? 'light', reminders: reminders(v.settings?.reminders) } }
  }
  // v1: { lessons: {id: score}, cards: {id: {box, due}} }
  const cards = (r.cards ?? {}) as Record<string, { box?: number; due?: number }>
  for (const [id, c] of Object.entries(cards)) s.cards[+id] = { box: Math.min(c.box ?? 0, MAX_BOX), due: c.due ?? 0, seen: 1, wrong: 0, last: 0 }
  if (Object.keys(s.cards).length) { s.onboarded = true; s.course = 1 }
  return s
}

// ---- dates (local time)
export const dayKey = (t: number) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }
export const dayDiff = (a: string, b: string) => Math.round((Date.parse(b + 'T12:00') - Date.parse(a + 'T12:00')) / DAY)

/** The streak as it stands today: still alive if the last goal day was today/yesterday, or the gap is covered by freezes. */
export function liveStreak(s: State, now = Date.now()) {
  const { count, lastDay, freezes } = s.streak
  if (!lastDay) return 0
  const gap = dayDiff(lastDay, dayKey(now))
  return gap <= 1 || gap - 1 <= freezes ? count : 0
}
export const todayXp = (s: State, now = Date.now()) => s.days[dayKey(now)] ?? 0
/** Listening exercises are off while muted. (Within a lesson, "Audio off for this lesson" also drops them.) */
export const canListen = (s: State) => !s.settings.muted
/** +5 XP the first time a dua is recited (or a dhikr count finished) each day. Returns the XP given. */
export function awardDhikr(s: State, id: string, now = Date.now()) {
  const today = dayKey(now)
  if (s.dhikr[id] === today) return 0
  s.dhikr[id] = today
  addXp(s, 5, now)
  return 5
}
export const goalMet = (s: State, now = Date.now()) => todayXp(s, now) >= s.goal

// ---- levels: level L needs 25·L·(L-1) XP (0, 50, 150, 300, 500, …)
export const levelStart = (l: number) => 25 * l * (l - 1)
export const level = (xp: number) => { let l = 1; while (levelStart(l + 1) <= xp) l++; return l }
export const levelProgress = (xp: number) => { const l = level(xp), a = levelStart(l), b = levelStart(l + 1); return { level: l, into: xp - a, need: b - a } }

// ---- XP and streak
export function addXp(s: State, n: number, now = Date.now()) {
  const today = dayKey(now)
  s.xp += n
  s.days[today] = (s.days[today] ?? 0) + n
  const st = s.streak
  if (s.days[today] >= s.goal && st.lastDay !== today) {
    const gap = st.lastDay ? dayDiff(st.lastDay, today) : 99
    if (gap === 1) st.count++
    else if (gap > 1 && gap - 1 <= st.freezes) { st.freezes -= gap - 1; st.count++ }
    else st.count = 1
    st.lastDay = today
    if (st.count % 7 === 0) st.freezes = Math.min(2, st.freezes + 1)
    st.best = Math.max(st.best, st.count)
    return true // streak extended today
  }
  return false
}

// ---- pace: how fast new words come, from how well words are remembered
export interface Pace {
  /** 1..4, see PACE */
  level: number
  /** running share (0..1) of due words remembered on the first try, and how many were asked */
  recall: number; recallN: number
  /** the same for words met for the first time: whether every question on them in their first set was right */
  fresh: number; freshN: number
  /** sets to wait before the next change */
  hold: number
}
/** What each level means: new words in a set (about), cards in a set, and how many due words switch on catch-up. */
export const PACE = [
  { name: tk('Gentle'), words: 2, size: 14, backlog: 30 },
  { name: tk('Normal'), words: 4, size: 14, backlog: 30 },
  { name: tk('Fast'), words: 6, size: 18, backlog: 45 },
  { name: tk('Very fast'), words: 8, size: 22, backlog: 60 },
]
/** the running shares look back over about this many words */
const PACE_WINDOW = 40
/** reviews needed before memory (rather than the first set's answers) decides the pace */
const RECALL_MIN = 20
const startPace = (): Pace => ({ level: 2, recall: 0, recallN: 0, fresh: 0, freshN: 0, hold: 0 })
export const paceOf = (s: State) => PACE[(s.pace?.level ?? 2) - 1]
/** remembers 9 in 10 words days later */
const sharp = (s: State) => !!s.pace && s.pace.recallN >= RECALL_MIN && s.pace.recall >= 0.9

/** Learns from one session (call before its words are graded) and moves the pace by at most one level. */
export function updatePace(s: State, r: Pick<SessionResult, 'words' | 'first' | 'answered' | 'correct' | 'passLessons'>, now = Date.now()) {
  const p: Pace = { ...(s.pace ?? startPace()) }
  const avg = (old: number, n: number, ok: boolean) => old + (+ok - old) / Math.min(n, PACE_WINDOW)
  for (const [id, ok] of Object.entries(r.words)) {
    const c = s.cards[+id]
    if (!c) p.fresh = avg(p.fresh, ++p.freshN, ok)
    // a matching round marks all its words wrong together, so memory goes by the word's own first question
    else if (c.box >= 1 && c.due <= now && (!r.first || +id in r.first)) p.recall = avg(p.recall, ++p.recallN, r.first?.[+id] ?? ok)
  }
  s.pace = p
  if (!r.passLessons) return // extra practice and half-finished sets are measured, but don't change the pace
  if (p.hold > 0) { p.hold--; return }
  const byMemory = p.recallN >= RECALL_MIN
  const low = (r.answered >= 5 && r.correct / r.answered < PASS) || (p.recallN >= 10 && p.recall < 0.75)
  const high = byMemory ? p.recall >= (p.level === 1 ? 0.85 : 0.9) : p.level < 3 && p.freshN >= 10 && p.fresh >= 0.9
  const to = low ? Math.max(1, p.level - 1) : high ? Math.min(PACE.length, p.level + 1) : p.level
  if (to !== p.level) { p.level = to; p.hold = 2 }
}

// ---- spaced repetition
const dueIn = (box: number, now: number) => now + INTERVALS[box] * DAY - (box === 0 ? 0 : DAY / 4) // due a little early in the day
/** A word taken as known: back in a week (or after `days`) to make sure. */
export const KNOWN_CLAIM_BOX = 3
export function placeCard(s: State, id: number, now = Date.now(), days?: number) {
  s.cards[id] = { box: KNOWN_CLAIM_BOX, due: days == null ? dueIn(KNOWN_CLAIM_BOX, now) : now + days * DAY, seen: 1, wrong: 0, last: now, placed: true }
}
/**
 * Apply one session's outcome for a word: right → up a box, any miss → back two boxes (a word only taken as known: to
 * the start). Right before it is due changes nothing: seeing a word five times in a day doesn't show it will be
 * remembered in a month. A word never missed goes up two boxes for someone who remembers 9 in 10.
 */
export function gradeCard(s: State, id: number, ok: boolean, now = Date.now()) {
  const c = s.cards[id] ?? { box: 0, due: 0, seen: 0, wrong: 0, last: 0 }
  c.seen++; c.last = now
  s.cards[id] = c
  if (ok && c.box > 0 && c.due > now) return
  if (ok) c.box = Math.min(c.box + (c.box > 0 && !c.wrong && sharp(s) ? 2 : 1), MAX_BOX)
  else { c.wrong++; c.box = c.placed ? 0 : Math.max(c.box - 2, 0) }
  delete c.placed
  c.due = dueIn(c.box, now)
}
export const dueIds = (s: State, now = Date.now()) => Object.entries(s.cards).filter(([, c]) => c.due <= now).sort((a, b) => a[1].due - b[1].due).map(([id]) => +id)
export const weakIds = (s: State) => Object.entries(s.cards).sort((a, b) => (a[1].box - b[1].box) || (b[1].wrong - a[1].wrong)).map(([id]) => +id)
/** words learned: Quran and dua words; other forms of a word (ids from 200001) don't count as new words */
export const knownIds = (s: State) => Object.entries(s.cards).filter(([id, c]) => c.box >= KNOWN_BOX && +id < 200000).map(([id]) => +id)

/** Share of all word occurrences in the Quran covered by the words the learner knows (0..1). */
export function coverage(s: State, freqOf: (id: number) => number, total: number) {
  let n = 0
  for (const id of knownIds(s)) n += freqOf(id)
  return total ? n / total : 0
}

// ---- sessions
export interface SessionResult {
  lessonId?: string
  /** per word: true if every attempt in the session was right */
  words: Record<number, boolean>
  /** per word: its first question on its own (not in a matching round); tells the pace what was remembered */
  first?: Record<number, boolean>
  /** new words the learner said they know, and showed it */
  claimed?: number[]
  answered: number
  correct: number
  bestCombo: number
  ms: number
  /** pass mark for lessons; jump tests mark several lessons */
  passLessons?: string[]
}
export interface SessionReward { xp: number; base: number; comboBonus: number; perfectBonus: number; accuracy: number; streakUp: boolean; passed: boolean; newAchievements: string[]; coverageBefore: number; coverageAfter: number }

export const PASS = 0.6
export const xpFor = (r: Pick<SessionResult, 'correct' | 'answered' | 'bestCombo'>) => {
  const base = r.correct * 10
  const comboBonus = (r.bestCombo >= 5 ? 10 : 0) + (r.bestCombo >= 10 ? 15 : 0)
  const perfectBonus = r.answered > 0 && r.correct === r.answered ? 20 : 0
  return { base, comboBonus, perfectBonus, xp: base + comboBonus + perfectBonus }
}

export function applySession(s: State, r: SessionResult, cov: (s: State) => number, now = Date.now()): SessionReward {
  const coverageBefore = cov(s)
  const accuracy = r.answered ? r.correct / r.answered : 0
  const passed = accuracy >= PASS
  updatePace(s, r, now)
  const claimed = new Set(r.claimed)
  for (const [id, ok] of Object.entries(r.words)) if (ok && claimed.has(+id) && !s.cards[+id]) placeCard(s, +id, now); else gradeCard(s, +id, ok, now)
  const mark = (id: string) => {
    const l = s.lessons[id] ?? { crowns: 0, best: 0 }
    l.best = Math.max(l.best, Math.round(accuracy * 100))
    if (passed) l.crowns = Math.min(3, l.crowns + 1)
    s.lessons[id] = l
  }
  if (r.lessonId) mark(r.lessonId)
  if (passed) r.passLessons?.forEach(id => { if (!s.lessons[id]?.crowns) s.lessons[id] = { crowns: 1, best: s.lessons[id]?.best ?? 0 } })
  const x = xpFor(r)
  const streakUp = addXp(s, x.xp, now)
  s.stats.answered += r.answered; s.stats.correct += r.correct; s.stats.sessions++; s.stats.ms += r.ms
  s.stats.bestCombo = Math.max(s.stats.bestCombo, r.bestCombo)
  if (x.perfectBonus) s.stats.perfect++
  const coverageAfter = cov(s)
  const newAchievements = checkAchievements(s, coverageAfter, now, r)
  return { ...x, accuracy, streakUp, passed, newAchievements, coverageBefore, coverageAfter }
}

// ---- achievements
export interface Achievement { id: string; icon: IconName; name: string; desc: string; test: (s: State, cov: number, r?: SessionResult) => boolean }
const known = (s: State) => knownIds(s).length
const lettersDone = (s: State) => Object.keys(s.lessons).filter(k => k.startsWith('a') && s.lessons[k].crowns > 0).length
export const ACHIEVEMENTS: Achievement[] = [
  { id: 'first', icon: 'sprout', name: tk('First step'), desc: tk('Finish your first set'), test: s => s.stats.sessions >= 1 },
  { id: 'perfect', icon: 'gem', name: tk('Flawless'), desc: tk('Finish a set without a mistake'), test: s => s.stats.perfect >= 1 },
  { id: 'combo10', icon: 'bolt', name: tk('On fire'), desc: tk('Get 10 right in a row'), test: s => s.stats.bestCombo >= 10 },
  { id: 'streak3', icon: 'flame', name: tk('Warming up'), desc: tk('Reach a 3-day streak'), test: s => s.streak.best >= 3 },
  { id: 'streak7', icon: 'calendar', name: tk('One week'), desc: tk('Reach a 7-day streak'), test: s => s.streak.best >= 7 },
  { id: 'streak30', icon: 'medal', name: tk('Devoted'), desc: tk('Reach a 30-day streak'), test: s => s.streak.best >= 30 },
  { id: 'words50', icon: 'book', name: tk('50 words'), desc: tk('Learn 50 words'), test: s => known(s) >= 50 },
  { id: 'words200', icon: 'book', name: tk('200 words'), desc: tk('Learn 200 words'), test: s => known(s) >= 200 },
  { id: 'words500', icon: 'books', name: tk('500 words'), desc: tk('Learn 500 words'), test: s => known(s) >= 500 },
  { id: 'cov25', icon: 'moon', name: tk('A quarter'), desc: tk('Know words making up 25% of the Quran'), test: (_, c) => c >= 0.25 },
  { id: 'cov50', icon: 'moonHalf', name: tk('Half way'), desc: tk('Know words making up 50% of the Quran'), test: (_, c) => c >= 0.5 },
  { id: 'cov75', icon: 'moonFull', name: tk('Most of it'), desc: tk('Know words making up 75% of the Quran'), test: (_, c) => c >= 0.75 },
  { id: 'sets10', icon: 'trophy', name: tk('Ten sets'), desc: tk('Finish 10 sets'), test: s => s.stats.sessions >= 10 },
  { id: 'sets100', icon: 'crown', name: tk('Hundred sets'), desc: tk('Finish 100 sets'), test: s => s.stats.sessions >= 100 },
  { id: 'salah', icon: 'mosque', name: tk('Prayer by heart'), desc: tk('Learn the words of the prayer'), test: s => [1, 2, 3, 4, 5, 6, 7, 8].every(n => (s.lessons['d' + n]?.crowns ?? 0) > 0) },
  { id: 'letters', icon: 'pen', name: tk('Reader'), desc: tk('Finish the letters course'), test: s => lettersDone(s) >= 9 },
  { id: 'xp1000', icon: 'starFill', name: tk('1,000 XP'), desc: tk('Earn 1,000 XP'), test: s => s.xp >= 1000 },
]
export function checkAchievements(s: State, cov: number, now = Date.now(), r?: SessionResult) {
  const got: string[] = []
  for (const a of ACHIEVEMENTS) if (!s.achievements[a.id] && a.test(s, cov, r)) { s.achievements[a.id] = now; got.push(a.id) }
  return got
}
