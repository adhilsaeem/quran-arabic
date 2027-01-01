// The real Worker against a local D1 (wrangler's platform proxy).
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { getPlatformProxy } from 'wrangler'
import { handle, type Env } from '../src/index'

let env: Env, dispose: () => Promise<void>
const ORIGIN = 'https://quran-arabic.pages.dev'

beforeAll(async () => {
  const p = await getPlatformProxy<Env>({ persist: false })
  dispose = p.dispose
  env = { ...p.env, ORIGINS: ORIGIN }
  for (const stmt of String(readFileSync(fileURLToPath(new URL('../schema.sql', import.meta.url).href), 'utf8')).replace(/--.*$/gm, '').split(';').map(s => s.trim()).filter(Boolean)) await env.DB.prepare(stmt).run()
}, 60_000)
afterAll(async () => { await dispose?.() })

type Body = Record<string, any>
async function call(path: string, init: { method?: string; body?: unknown; token?: string; ip?: string; origin?: string } = {}) {
  const headers: Record<string, string> = { origin: init.origin ?? ORIGIN, 'content-type': 'application/json', 'cf-connecting-ip': init.ip ?? '1.1.1.1' }
  if (init.token) headers.authorization = `Bearer ${init.token}`
  const r = await handle(new Request('https://w.example' + path, { method: init.method ?? (init.body ? 'POST' : 'GET'), headers, body: init.body ? JSON.stringify(init.body) : undefined }), env)
  return { status: r.status, body: (r.status === 403 ? {} : await r.json()) as Body }
}

describe('accounts and progress', () => {
  it('refuses other sites', async () => {
    expect((await call('/progress', { origin: 'https://evil.example' })).status).toBe(403)
  })

  it('registers once per username, signs in with the name, saves and loads progress', async () => {
    const reg = await call('/register', { body: { username: 'Adhil', name: 'Adhil Saeem' } })
    expect(reg.status).toBe(200)
    expect(reg.body).toMatchObject({ username: 'adhil', name: 'Adhil Saeem', rev: 0 })
    expect((await call('/register', { body: { username: 'adhil', name: 'Someone Else' } })).status).toBe(409)

    const a = reg.body.token
    expect((await call('/progress', { token: a })).body).toMatchObject({ state: null, rev: 0 })
    const put = await call('/progress', { method: 'PUT', token: a, body: { state: { v: 2, xp: 40 }, rev: 0 } })
    expect(put.body.rev).toBe(1)

    expect((await call('/login', { body: { username: 'adhil', name: 'Wrong Name' } })).status).toBe(401)
    expect((await call('/login', { body: { username: 'nobody', name: 'Adhil Saeem' } })).status).toBe(401)
    const login = await call('/login', { body: { username: '@ADHIL', name: '  adhil   SAEEM ' } })
    expect(login.status).toBe(200)
    expect(login.body).toMatchObject({ name: 'Adhil Saeem', state: { v: 2, xp: 40 }, rev: 1 })

    // a second device saved first: the stale save gets the newer copy back
    const b = login.body.token
    expect((await call('/progress', { method: 'PUT', token: b, body: { state: { v: 2, xp: 90 }, rev: 1 } })).body.rev).toBe(2)
    const stale = await call('/progress', { method: 'PUT', token: a, body: { state: { v: 2, xp: 50 }, rev: 1 } })
    expect(stale.status).toBe(409)
    expect(stale.body).toMatchObject({ state: { v: 2, xp: 90 }, rev: 2 })

    expect((await call('/progress', { method: 'PUT', token: a, body: { state: { v: 3 }, rev: 2 } })).status).toBe(400)

    expect((await call('/logout', { method: 'POST', token: a })).status).toBe(200)
    expect((await call('/progress', { token: a })).status).toBe(401)
    expect((await call('/progress', { token: b })).status).toBe(200)

    expect((await call('/account', { method: 'DELETE', token: b })).status).toBe(200)
    expect((await call('/progress', { token: b })).status).toBe(401)
    expect((await call('/login', { body: { username: 'adhil', name: 'Adhil Saeem' } })).status).toBe(401)
  })

  it('slows down name guessing', async () => {
    await call('/register', { body: { username: 'target', name: 'Real Name' }, ip: '2.2.2.2' })
    for (let i = 0; i < 10; i++) expect((await call('/login', { body: { username: 'target', name: 'guess ' + i }, ip: '3.3.3.3' })).status).toBe(401)
    expect((await call('/login', { body: { username: 'target', name: 'Real Name' }, ip: '3.3.3.3' })).status).toBe(429)
    expect((await call('/login', { body: { username: 'target', name: 'Real Name' }, ip: '4.4.4.4' })).status).toBe(200)
  })

  it('limits sign-ups per device', async () => {
    for (let i = 0; i < 5; i++) expect((await call('/register', { body: { username: 'user' + i, name: 'N' }, ip: '5.5.5.5' })).status).toBe(200)
    expect((await call('/register', { body: { username: 'user9', name: 'N' }, ip: '5.5.5.5' })).status).toBe(429)
  })
})
