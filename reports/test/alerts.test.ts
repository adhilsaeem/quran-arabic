// The real Worker against a local D1 (wrangler's platform proxy); push services are faked by stubbing fetch.
import { createECDH, randomBytes, timingSafeEqual } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { getPlatformProxy } from 'wrangler'
import { handle, type Env } from '../src/index'

const b64 = (x: Buffer) => x.toString('base64url')
const vapid = createECDH('prime256v1'); vapid.generateKeys()
const client = createECDH('prime256v1'); client.generateKeys()
const keys = { p256dh: b64(client.getPublicKey()), auth: b64(randomBytes(16)) }
const TOKEN = 'test-token'
let env: Env, dispose: () => Promise<void>
const pushes: { url: string; headers: Record<string, string>; bytes: number }[] = []
const realFetch = globalThis.fetch
// Workers-only API the admin check uses; Node's equivalent for the test
const subtle = crypto.subtle as SubtleCrypto & { timingSafeEqual?: (a: ArrayBuffer, b: ArrayBuffer) => boolean }
subtle.timingSafeEqual ??= (a, b) => a.byteLength === b.byteLength && timingSafeEqual(new Uint8Array(a as ArrayBuffer), new Uint8Array(b as ArrayBuffer))

beforeAll(async () => {
  const p = await getPlatformProxy<Env>({ persist: false })
  dispose = p.dispose
  env = { ...p.env, ORIGINS: 'https://quran-arabic.pages.dev', ADMIN_TOKEN: TOKEN, VAPID_PUBLIC_KEY: b64(vapid.getPublicKey()), VAPID_PRIVATE_KEY: b64(vapid.getPrivateKey()), VAPID_SUBJECT: 'https://quran-arabic.pages.dev/' }
  for (const stmt of String(readFileSync(fileURLToPath(new URL('../schema.sql', import.meta.url).href), 'utf8')).replace(/--.*$/gm, '').split(';').map((s: string) => s.trim()).filter(Boolean)) await env.DB.prepare(stmt).run()
  vi.stubGlobal('fetch', async (url: string | URL | Request, init?: RequestInit) => {
    const u = String(url instanceof Request ? url.url : url)
    if (!u.startsWith('https://push.example/')) return realFetch(url, init)
    const body = init?.body as ArrayBuffer | Uint8Array | undefined
    pushes.push({ url: u, headers: Object.fromEntries(new Headers(init?.headers).entries()), bytes: body ? (body as ArrayBuffer).byteLength : 0 })
    return new Response(null, { status: u.includes('gone') ? 410 : 201 })
  })
}, 60_000)
afterAll(async () => { vi.unstubAllGlobals(); await dispose?.() })

const admin = (path: string, init: RequestInit = {}) =>
  handle(new Request('https://w.example' + path, { ...init, headers: { authorization: `Bearer ${TOKEN}`, 'content-type': 'application/json', ...(init.headers ?? {}) } }), env).then(async r => ({ status: r.status, body: await r.json() as Record<string, unknown> }))

describe('report alerts', () => {
  it('adds devices, sends a signed, encrypted push to each, and forgets gone ones', async () => {
    expect((await admin('/api/admin/alerts')).body).toMatchObject({ ready: true, devices: 0 })
    expect((await admin('/api/admin/alerts', { method: 'POST', body: JSON.stringify({ subscription: { endpoint: 'http://push.example/x', keys } }) })).status).toBe(400)
    for (const ep of ['phone', 'gone']) expect((await admin('/api/admin/alerts', { method: 'POST', body: JSON.stringify({ subscription: { endpoint: `https://push.example/${ep}`, keys }, label: ep }) })).status).toBe(200)
    expect((await admin('/api/admin/alerts')).body.devices).toBe(2)

    const res = await handle(new Request('https://w.example/report', { method: 'POST', headers: { origin: 'https://quran-arabic.pages.dev', 'content-type': 'application/json' },
      body: JSON.stringify({ reason: 'meaning', message: 'should be garden', card: { t: 'word', ar: 'جَنَّة', en: 'heaven' } }) }), env)
    expect(res.status).toBe(200)
    expect(pushes.map(p => p.url).sort()).toEqual(['https://push.example/gone', 'https://push.example/phone'])
    const p = pushes.find(x => x.url.endsWith('phone'))!
    expect(p.headers['content-encoding']).toBe('aes128gcm')
    expect(p.headers.authorization).toMatch(/^vapid t=[\w-]+\.[\w-]+\.[\w-]+, k=/)
    expect(p.headers.urgency).toBe('high')
    expect(p.bytes).toBeGreaterThan(100)
    expect((await admin('/api/admin/alerts')).body.devices).toBe(1) // 410 Gone removed that device

    pushes.length = 0
    expect((await admin('/api/admin/alerts/test', { method: 'POST' })).body).toEqual({ ok: true, sent: 1 })
    expect((await admin('/api/admin/alerts', { method: 'DELETE', body: JSON.stringify({ endpoint: 'https://push.example/phone' }) })).status).toBe(200)
    expect((await admin('/api/admin/alerts')).body.devices).toBe(0)
  })
  it('keeps the alert switch behind the admin password', async () => {
    const r = await handle(new Request('https://w.example/api/admin/alerts/test', { method: 'POST' }), env)
    expect(r.status).toBe(401)
  })
})
