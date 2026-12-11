import { describe, expect, it } from 'vitest'
import { due, localNow, message, parseHM, validTz, type Row } from '../src/schedule'

const row = (r: Partial<Row> = {}): Row => ({ tz: 'Asia/Kolkata', practice: '19:00', morning: null, evening: null, goal_day: null, sent: {}, ...r })
// 19:05 in India (UTC+5:30) = 13:35 UTC
const at = (iso: string) => new Date(iso)

describe('schedule', () => {
  it('reads local time in the subscriber’s zone', () => {
    expect(localNow(at('2026-12-11T13:35:00Z'), 'Asia/Kolkata')).toEqual({ day: '2026-12-11', min: 19 * 60 + 5 })
    expect(localNow(at('2026-12-11T13:35:00Z'), 'America/New_York')).toEqual({ day: '2026-12-11', min: 8 * 60 + 35 })
  })

  it('is due inside the window and not outside it', () => {
    expect(due(row(), at('2026-12-11T13:30:00Z'))).toEqual(['practice']) // 19:00 exactly
    expect(due(row(), at('2026-12-11T13:44:00Z'))).toEqual(['practice']) // 19:14
    expect(due(row(), at('2026-12-11T13:45:00Z'))).toEqual([]) // 19:15, window passed
    expect(due(row(), at('2026-12-11T13:29:00Z'))).toEqual([]) // 18:59, too early
  })

  it('sends once a day', () => {
    expect(due(row({ sent: { practice: '2026-12-11' } }), at('2026-12-11T13:35:00Z'))).toEqual([])
    expect(due(row({ sent: { practice: '2026-12-10' } }), at('2026-12-11T13:35:00Z'))).toEqual(['practice'])
  })

  it('skips practice when today’s goal is met, but not adhkar', () => {
    const r = row({ goal_day: '2026-12-11', evening: '19:00' })
    expect(due(r, at('2026-12-11T13:35:00Z'))).toEqual(['evening'])
  })

  it('uses the local day across midnight', () => {
    // 00:05 on the 12th in Kolkata is 18:35 UTC on the 11th
    const r = row({ practice: '00:00', sent: { practice: '2026-12-11' } })
    expect(due(r, at('2026-12-11T18:35:00Z'))).toEqual(['practice'])
  })

  it('handles several kinds and switched-off ones', () => {
    const r = row({ practice: null, morning: '06:30', evening: '06:30' })
    expect(due(r, at('2026-12-11T01:00:00Z'))).toEqual(['morning', 'evening']) // 06:30 local
  })

  it('validates input', () => {
    expect(parseHM('07:30')).toBe(450)
    expect(parseHM('24:00')).toBeNull()
    expect(parseHM('7:30')).toBeNull()
    expect(validTz('Europe/London')).toBe(true)
    expect(validTz('Mars/Base')).toBe(false)
  })

  it('links each kind to the right page', () => {
    expect(message('practice', '2026-12-11').url).toBe('#/play')
    expect(message('morning', '2026-12-11').url).toBe('#/adhkar/morning')
    expect(message('evening', '2026-12-11').tag).toBe('evening')
  })
})
