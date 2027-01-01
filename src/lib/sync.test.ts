import { beforeEach, describe, expect, it, vi } from 'vitest'

// a tiny localStorage for node, and a fake sync Worker with one account
const ls = new Map<string, string>()
vi.stubGlobal('localStorage', { getItem: (k: string) => ls.get(k) ?? null, setItem: (k: string, v: string) => ls.set(k, v), removeItem: (k: string) => ls.delete(k) })
const server = { rev: 0, state: null as any, users: new Map<string, string>() }
const res = (status: number, body: unknown) => ({ status, json: async () => body })
vi.stubGlobal('fetch', vi.fn(async (url: string, init: RequestInit) => {
  const path = new URL(url).pathname, b = init.body ? JSON.parse(String(init.body)) : {}
  if (path === '/register') {
    if (server.users.has(b.username)) return res(409, { error: 'taken' })
    server.users.set(b.username, b.name); return res(200, { token: 't'.repeat(30), username: b.username, name: b.name, rev: 0 })
  }
  if (path === '/login') return server.users.get(b.username)?.toLowerCase() === b.name.toLowerCase()
    ? res(200, { token: 'u'.repeat(30), username: b.username, name: server.users.get(b.username), state: server.state, rev: server.rev, updated: 1 }) : res(401, { error: 'no match' })
  if (path === '/progress' && init.method === 'PUT') {
    if (b.rev !== server.rev) return res(409, { error: 'conflict', state: server.state, rev: server.rev })
    server.state = b.state; server.rev++; return res(200, { rev: server.rev, updated: 2 })
  }
  if (path === '/progress') return res(200, { state: server.state, rev: server.rev, updated: 2 })
  return res(200, { ok: true })
}))

const { commit, getState, resetState } = await import('./store')
const sync = await import('./sync')

beforeEach(async () => { await sync.logout(); resetState(); Object.assign(server, { rev: 0, state: null, users: new Map() }) })

describe('account sync', () => {
  it('makes an account and saves this device’s progress to it, without reminder times', async () => {
    commit(s => { s.xp = 30; s.settings.reminders.on = true })
    await sync.register('adhil', 'Adhil')
    expect(server.state.xp).toBe(30)
    expect(server.state.settings.reminders).toBeUndefined()
    expect(sync.getAccount()).toMatchObject({ username: 'adhil', rev: 1, dirty: false })
    await expect(sync.register('adhil', 'Other')).rejects.toMatchObject({ code: 'taken' })
  })

  it('signs in on a new device and takes the account’s progress', async () => {
    server.users.set('adhil', 'Adhil'); server.state = { ...getState(), xp: 200 }; server.rev = 4
    await expect(sync.login('adhil', 'Someone', () => true)).rejects.toMatchObject({ code: 'nomatch' })
    const ask = vi.fn(() => true)
    await sync.login('adhil', 'ADHIL', ask)
    expect(ask).not.toHaveBeenCalled() // nothing here to lose
    expect(getState().xp).toBe(200)
    expect(sync.getAccount()).toMatchObject({ rev: 4, dirty: false })
  })

  it('asks before joining progress here with the account’s, and can use only the account’s', async () => {
    server.users.set('adhil', 'Adhil'); server.state = { ...getState(), xp: 200, lessons: { a: { crowns: 1, best: 80 } } }; server.rev = 1
    commit(s => { s.xp = 50; s.lessons = { b: { crowns: 1, best: 90 } } })
    await sync.login('adhil', 'Adhil', () => true)
    expect(getState().xp).toBe(200)
    expect(Object.keys(getState().lessons).sort()).toEqual(['a', 'b'])
    expect(Object.keys(server.state.lessons).sort()).toEqual(['a', 'b'])

    await sync.logout(); resetState(); commit(s => { s.xp = 10 })
    await sync.login('adhil', 'Adhil', () => false)
    expect(getState().xp).toBe(200)
  })

  it('saves changes a moment later, and joins when another device saved first', async () => {
    vi.useFakeTimers()
    try {
      await sync.register('adhil', 'Adhil')
      commit(s => { s.xp = 40; s.lessons = { here: { crowns: 1, best: 70 } } })
      expect(sync.getAccount()!.dirty).toBe(true)
      // meanwhile another device saved
      server.state = { ...server.state, xp: 90, lessons: { there: { crowns: 2, best: 100 } } }; server.rev++
      await vi.advanceTimersByTimeAsync(3500)
      expect(sync.getAccount()!.dirty).toBe(false)
      expect(server.state.xp).toBe(90)
      expect(Object.keys(server.state.lessons).sort()).toEqual(['here', 'there'])
      expect(getState().lessons.there).toBeDefined()
    } finally { vi.useRealTimers() }
  })

  it('takes a newer copy when the app opens', async () => {
    await sync.register('adhil', 'Adhil')
    server.state = { ...server.state, xp: 300 }; server.rev++
    await sync.pull()
    expect(getState().xp).toBe(300)
  })
})
