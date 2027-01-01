import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Word } from './data'
import { describe as describeCard, flushReports, sendReport } from './report'

const word = { id: 7, lemma: 'يَوْم', root: 'ywm', pos: 'N', sub: '', form: 'يَوْم', tr: 'yawm', en: 'day', freq: 365, ex: [], img: null } as Word

// a tiny localStorage / navigator for node
const store = new Map<string, string>()
vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v), removeItem: (k: string) => store.delete(k) })
vi.stubGlobal('navigator', { onLine: true })
afterEach(() => { store.clear() })

describe('problem reports', () => {
  it('describes the card the learner saw', () => {
    expect(describeCard({ t: 'word', word })).toMatchObject({ t: 'word', ar: 'يَوْم', en: 'day', wids: [7], words: [{ id: 7, ar: 'يَوْم', en: 'day' }] })
    const c = describeCard({ t: 'choice', kind: 'meaning', wid: 7, word, prompt: () => 'What does this mean?', options: [{ id: 'a', text: () => 'day' }, { id: 'b', text: () => 'night' }], answer: 'a' })
    expect(c).toMatchObject({ t: 'choice', kind: 'meaning', ar: 'يَوْم', answer: 'day', options: ['day', 'night'] })
  })
  it('keeps a report that could not be sent and sends it later', async () => {
    const fetch = vi.fn().mockRejectedValueOnce(new TypeError('offline')).mockResolvedValue({ ok: true, status: 200 })
    vi.stubGlobal('fetch', fetch)
    expect(await sendReport({ reason: 'meaning', message: 'x', card: { t: 'word' }, place: 'play', lesson: '' })).toBe('queued')
    expect(JSON.parse(store.get('quran-arabic-report-queue')!)).toHaveLength(1)
    await flushReports()
    expect(fetch).toHaveBeenCalledTimes(2)
    expect(store.has('quran-arabic-report-queue')).toBe(false)
    expect(JSON.parse(fetch.mock.calls[1][1].body)).toMatchObject({ reason: 'meaning', lang: 'en', app: __APP_BUILD__ })
  })
  it('drops a report the server refuses (bad request) instead of retrying it forever', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 400 }))
    expect(await sendReport({ reason: 'other', message: '', card: { t: 'word' }, place: 'practice', lesson: '' })).toBe('sent')
    expect(store.has('quran-arabic-report-queue')).toBe(false)
  })
})
