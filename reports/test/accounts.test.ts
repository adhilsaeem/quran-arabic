// The admin's account numbers, read from the sync Worker's database (a local D1 here).
import { timingSafeEqual } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { getPlatformProxy } from 'wrangler'
import { handle, type Env } from '../src/index'

const subtle = crypto.subtle as SubtleCrypto & { timingSafeEqual?: (a: ArrayBuffer, b: ArrayBuffer) => boolean }
subtle.timingSafeEqual ??= (a, b) => a.byteLength === b.byteLength && timingSafeEqual(new Uint8Array(a as ArrayBuffer), new Uint8Array(b as ArrayBuffer))
const TOKEN = 'test-token'
let env: Env, dispose: () => Promise<void>
const sql = (rel: string) => String(readFileSync(fileURLToPath(new URL(rel, import.meta.url).href), 'utf8')).replace(/--.*$/gm, '').split(';').map(s => s.trim()).filter(Boolean)

beforeAll(async () => {
  const p = await getPlatformProxy<Env>({ persist: false })
  dispose = p.dispose
  env = { ...p.env, ORIGINS: 'https://quran-arabic.pages.dev', ADMIN_TOKEN: TOKEN }
  for (const s of sql('../../sync/schema.sql')) await env.SYNC_DB!.prepare(s).run()
  const now = Date.now(), day = 86_400_000
  const add = (u: string, created: number, updated: number, xp: number | null) =>
    env.SYNC_DB!.prepare('INSERT INTO users (username, name, name_key, created, state, updated) VALUES (?1, ?1, ?1, ?2, ?3, ?4)').bind(u, created, xp == null ? null : JSON.stringify({ v: 2, xp }), updated).run()
  await add('today', now - 1000, now - 500, 40)
  await add('week', now - 3 * day, now - 3 * day, 0)
  await add('old', now - 60 * day, now - 20 * day, 900)
  await add('empty', now - 40 * day, 0, null)
}, 60_000)
afterAll(async () => { await dispose?.() })

const get = (path: string, token = TOKEN) => handle(new Request('https://w.example' + path, { headers: { authorization: `Bearer ${token}` } }), env)

describe('account numbers', () => {
  it('counts accounts, new and active ones, and sign-ups per day, without names', async () => {
    expect((await get('/api/admin/accounts', 'nope')).status).toBe(401)
    const r = await get('/api/admin/accounts')
    const a = await r.json() as Record<string, any>
    expect(a).toMatchObject({ total: 4, new7: 2, new30: 2, active1: 1, active7: 2, active30: 3, learning: 2 })
    expect(a.signups).toHaveLength(14)
    expect(a.signups.reduce((s: number, x: { n: number }) => s + x.n, 0)).toBe(2)
    expect(JSON.stringify(a)).not.toMatch(/today|week|old|empty"/)
  })
})
