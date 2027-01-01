import { describe, expect, it } from 'vitest'
import { decodeCarry, encodeCarry, shouldTake } from './carry'

describe('progress carried from the old address', () => {
  const state = { v: 2, xp: 340, words: { 5: { box: 3 } }, settings: { lang: 'ml' }, note: 'سَعْي · മലയാളം' }
  it('round-trips through the link, compressed or plain', async () => {
    const s = await encodeCarry(JSON.stringify(state))
    expect(s.startsWith('g.')).toBe(true)
    expect(s).toMatch(/^[gj]\.[A-Za-z0-9_-]+$/)
    expect(await decodeCarry(s)).toEqual(state)
    const plain = 'j.' + Buffer.from(JSON.stringify(state)).toString('base64url')
    expect(await decodeCarry(plain)).toEqual(state)
  })
  it('ignores anything that is not saved progress', async () => {
    expect(await decodeCarry('')).toBeNull()
    expect(await decodeCarry('g.notgzip')).toBeNull()
    expect(await decodeCarry('x.' + Buffer.from('{"v":2,"xp":1}').toString('base64url'))).toBeNull()
    expect(await decodeCarry('j.' + Buffer.from('{"v":1,"xp":1}').toString('base64url'))).toBeNull()
    expect(await decodeCarry('j.' + Buffer.from('{"v":2}').toString('base64url'))).toBeNull()
  })
  it('never silently replaces progress already here', () => {
    const yes = () => true, no = () => false
    expect(shouldTake({ xp: 10 }, null, no)).toBe(true)
    expect(shouldTake({ xp: 10 }, JSON.stringify({ v: 2, xp: 50 }), yes)).toBe(false)
    expect(shouldTake({ xp: 90 }, JSON.stringify({ v: 2, xp: 50 }), no)).toBe(false)
    expect(shouldTake({ xp: 90 }, JSON.stringify({ v: 2, xp: 50 }), yes)).toBe(true)
  })
})
