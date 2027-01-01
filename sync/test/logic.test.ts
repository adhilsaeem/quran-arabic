import { describe, expect, it } from 'vitest'
import { cleanName, cleanState, cleanUsername, MAX_STATE, nameKey, originAllowed } from '../src/logic'

describe('sync checks', () => {
  it('usernames: lowercase, 3-20 of a-z 0-9 _ .', () => {
    expect(cleanUsername(' @Adhil_99 ')).toBe('adhil_99')
    expect(cleanUsername('ab')).toBeNull()
    expect(cleanUsername('.adhil')).toBeNull()
    expect(cleanUsername('a b c')).toBeNull()
    expect(cleanUsername('x'.repeat(21))).toBeNull()
    expect(cleanUsername(5)).toBeNull()
  })
  it('names: tidied, compared without case or extra spaces', () => {
    expect(cleanName('  Adhil   Saeem ')).toBe('Adhil Saeem')
    expect(cleanName('   ')).toBeNull()
    expect(cleanName('x'.repeat(61))).toBeNull()
    expect(nameKey('ADHIL  saeem')).toBe(nameKey(' Adhil Saeem'))
    expect(nameKey('അധിൽ')).toBe('അധിൽ')
  })
  it('state must look like app progress and fit', () => {
    expect(cleanState({ v: 2, xp: 10 })).toEqual({ json: '{"v":2,"xp":10}' })
    expect(cleanState({ v: 1, xp: 10 })).toEqual({ error: 'state' })
    expect(cleanState([1])).toEqual({ error: 'state' })
    expect(cleanState({ v: 2, xp: 1, pad: 'x'.repeat(MAX_STATE) })).toEqual({ error: 'too large' })
  })
  it('origins', () => {
    const a = 'https://quran-arabic.pages.dev'
    expect(originAllowed(a, a)).toBe(true)
    expect(originAllowed('https://abc123.quran-arabic.pages.dev', a)).toBe(true)
    expect(originAllowed('http://localhost:5173', a)).toBe(true)
    expect(originAllowed('https://evil.dev', a)).toBe(false)
    expect(originAllowed('https://quran-arabic.pages.dev.evil.dev', a)).toBe(false)
  })
})
