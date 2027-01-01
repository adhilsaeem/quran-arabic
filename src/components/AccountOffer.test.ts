import { describe, expect, it, vi } from 'vitest'
vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {}, removeItem: () => {} })
const { fresh } = await import('../lib/game')
const { shouldOfferAccount } = await import('./AccountSettings')

describe('one-time account offer on Home', () => {
  it('shows only to someone with progress, not signed in, who has not answered', () => {
    const s = fresh(); s.onboarded = true; s.xp = 120
    expect(shouldOfferAccount(s, false)).toBe(true)
    expect(shouldOfferAccount(s, true)).toBe(false)
    expect(shouldOfferAccount({ ...s, xp: 0 }, false)).toBe(false)
    expect(shouldOfferAccount({ ...s, onboarded: false }, false)).toBe(false)
    expect(shouldOfferAccount({ ...s, settings: { ...s.settings, accountAsked: true } }, false)).toBe(false)
  })
})
