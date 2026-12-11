// Which reminders are due for one subscriber. Pure: no I/O, so it is unit-tested.

export type Kind = 'practice' | 'morning' | 'evening'
export const KINDS: Kind[] = ['practice', 'morning', 'evening']

export type Row = {
  tz: string
  practice: string | null // "HH:MM" local time, or null when off
  morning: string | null
  evening: string | null
  goal_day: string | null // local date (YYYY-MM-DD) the daily goal was met
  sent: Partial<Record<Kind, string>> // local date each kind was last sent
}

/** The cron runs every 15 minutes; a reminder is due in the window that contains its time. */
export const WINDOW_MIN = 15

const fmtCache = new Map<string, Intl.DateTimeFormat>()
function fmt(tz: string) {
  let f = fmtCache.get(tz)
  if (!f) {
    f = new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
    fmtCache.set(tz, f)
  }
  return f
}

/** Local date and minute-of-day in a time zone. */
export function localNow(now: Date, tz: string): { day: string; min: number } {
  const p = Object.fromEntries(fmt(tz).formatToParts(now).map(x => [x.type, x.value]))
  return { day: `${p.year}-${p.month}-${p.day}`, min: Number(p.hour) * 60 + Number(p.minute) }
}

export function validTz(tz: unknown): tz is string {
  if (typeof tz !== 'string' || tz.length > 64) return false
  try { fmt(tz); return true } catch { return false }
}

export function parseHM(v: unknown): number | null {
  if (typeof v !== 'string') return null
  const m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(v)
  return m ? Number(m[1]) * 60 + Number(m[2]) : null
}

/**
 * Reminders due now. A reminder at minute T is due when T <= now < T + window,
 * so each runs once per day even if a cron run is a little late (a run that is
 * more than a window late skips it rather than firing at the wrong time).
 */
export function due(row: Row, now: Date, windowMin = WINDOW_MIN): Kind[] {
  const { day, min } = localNow(now, row.tz)
  const out: Kind[] = []
  for (const k of KINDS) {
    const t = parseHM(row[k])
    if (t === null) continue
    if (row.sent[k] === day) continue
    if (k === 'practice' && row.goal_day === day) continue
    if (min >= t && min < t + windowMin) out.push(k)
  }
  return out
}

const MESSAGES: Record<Kind, { title: string; body: string }[]> = {
  practice: [
    { title: 'Time for today’s words', body: 'A few minutes of Quran Arabic keeps them fresh.' },
    { title: 'Keep your streak going', body: 'One short set is enough for today.' },
    { title: 'Your words are waiting', body: 'Review what you learned and meet a few new words.' },
  ],
  morning: [{ title: 'Morning adhkar', body: 'Start the day with the remembrance of Allah.' }],
  evening: [{ title: 'Evening adhkar', body: 'Take a moment for the evening remembrance.' }],
}

/** The notification for a kind; the day picks which practice message, so it varies day to day. */
export function message(kind: Kind, day: string) {
  const list = MESSAGES[kind]
  const n = Number(day.replaceAll('-', '')) % list.length
  const m = list[n]
  return { ...m, tag: kind, url: kind === 'practice' ? '#/play' : `#/adhkar/${kind}` }
}
