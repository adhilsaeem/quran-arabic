import { describe, expect, it } from 'vitest'
import { cleanReport, listQuery, originAllowed } from '../src/logic'

const LIST = 'https://quran-arabic.pages.dev'

describe('originAllowed', () => {
  it('allows the site, its preview deploys and localhost', () => {
    expect(originAllowed('https://quran-arabic.pages.dev', LIST)).toBe(true)
    expect(originAllowed('https://ab12cd34.quran-arabic.pages.dev', LIST)).toBe(true)
    expect(originAllowed('http://localhost:5173', LIST)).toBe(true)
  })
  it('refuses others', () => {
    expect(originAllowed('', LIST)).toBe(false)
    expect(originAllowed('https://evil.example', LIST)).toBe(false)
    expect(originAllowed('https://quran-arabic.pages.dev.evil.example', LIST)).toBe(false)
    expect(originAllowed('https://other.pages.dev', LIST)).toBe(false)
    expect(originAllowed('https://quran-arabic-lake.vercel.app', LIST)).toBe(false)
  })
})

describe('cleanReport', () => {
  it('keeps a good report and trims it', () => {
    const r = cleanReport({ reason: 'meaning', message: '  wrong  ', card: { t: 'word', ar: 'يَوْم', en: 'day', wids: [1, 2] }, place: 'practice', lesson: 'L3', lang: 'ml', app: 'abc' })
    expect(r).toEqual({ reason: 'meaning', message: 'wrong', card: '{"t":"word","ar":"يَوْم","en":"day","wids":[1,2]}', place: 'practice', lesson: 'L3', lang: 'ml', app: 'abc' })
  })
  it('refuses a bad reason or card', () => {
    expect(cleanReport({ reason: 'spam', card: {} })).toBe('reason')
    expect(cleanReport({ reason: 'other' })).toBe('card')
    expect(cleanReport({ reason: 'other', card: [1] })).toBe('card')
    expect(cleanReport(null)).toBe('body')
  })
  it('cuts long text and unknown values', () => {
    const r = cleanReport({ reason: 'other', message: 'x'.repeat(5000), card: { a: 'y'.repeat(900), f: () => 1 }, place: 'weird', lang: 'fr' })
    if (typeof r === 'string') throw new Error(r)
    expect(r.message.length).toBe(1000)
    expect(JSON.parse(r.card).a.length).toBe(500)
    expect(r.place).toBe('play'); expect(r.lang).toBe('en')
  })
})

describe('listQuery', () => {
  it('builds filters with numbered args', () => {
    const q = listQuery(new URLSearchParams('status=open&reason=audio&q=day&limit=999'))
    expect(q.sql).toBe('WHERE status = ?1 AND reason = ?2 AND (message LIKE ?3 OR card LIKE ?3 OR note LIKE ?3 OR lesson LIKE ?3)')
    expect(q.args).toEqual(['open', 'audio', '%day%'])
    expect(q.limit).toBe(200)
  })
  it('ignores unknown filters', () => {
    expect(listQuery(new URLSearchParams('status=x; DROP TABLE')).sql).toBe('')
  })
})

import { alertMessage, cleanSub } from '../src/logic'

describe('report alerts', () => {
  const r = { reason: 'meaning' as const, message: 'should be “garden”', card: '{"t":"word","ar":"جَنَّة","en":"heaven"}', place: 'play', lesson: '', lang: 'en', app: '' }
  it('says what was reported and on which card', () => {
    expect(alertMessage(r, 12, 3)).toEqual({ title: 'New report: Wrong meaning', body: 'جَنَّة · heaven — “should be “garden””\n3 open reports', url: '#12', tag: 'report-12' })
    expect(alertMessage({ ...r, message: '', card: '{}' }, 1, 1).body).toBe('')
    expect(alertMessage({ ...r, message: 'x'.repeat(200) }, 1, 1).body.length).toBeLessThan(120)
  })
  it('accepts only real push subscriptions', () => {
    const keys = { p256dh: 'BPk', auth: 'aa' }
    expect(cleanSub({ endpoint: 'https://fcm.googleapis.com/fcm/send/abc', keys })).toEqual({ endpoint: 'https://fcm.googleapis.com/fcm/send/abc', expirationTime: null, keys })
    expect(cleanSub({ endpoint: 'http://127.0.0.1:9999/p', keys })).toBeNull()
    expect(cleanSub({ endpoint: 'http://example.com/p', keys })).toBeNull()
    expect(cleanSub({ endpoint: 'https://x.example', keys: { p256dh: 1 } })).toBeNull()
    expect(cleanSub(null)).toBeNull()
  })
})
