// Saʿy (Quran Arabic) reminders: stores Web Push subscriptions and sends the daily
// practice and morning/evening adhkar reminders from a 15-minute cron.
import { buildPushPayload, type PushSubscription, type VapidKeys } from '@block65/webcrypto-web-push'
import { due, KINDS, localNow, message, parseHM, validTz, type Kind, type Row } from './schedule'

export interface Env {
  DB: D1Database
  ORIGIN: string // the site allowed to call this API
  VAPID_PUBLIC_KEY: string
  VAPID_PRIVATE_KEY: string // secret
  VAPID_SUBJECT: string
}

type DbRow = { id: string; sub: string; tz: string; practice: string | null; morning: string | null; evening: string | null; goal_day: string | null; sent: string; fails: number }

const MAX_BODY = 4096
const MAX_FAILS = 5

// ---- helpers

function cors(env: Env, req: Request): Record<string, string> | null {
  const o = req.headers.get('origin') ?? ''
  const ok = o === env.ORIGIN || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(o)
  return ok ? { 'access-control-allow-origin': o, 'access-control-allow-methods': 'POST, OPTIONS', 'access-control-allow-headers': 'content-type', 'access-control-max-age': '86400', vary: 'origin' } : null
}

const json = (body: unknown, status: number, headers: Record<string, string>) =>
  new Response(JSON.stringify(body), { status, headers: { ...headers, 'content-type': 'application/json' } })

async function idOf(endpoint: string) {
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(endpoint))
  return [...new Uint8Array(h)].map(b => b.toString(16).padStart(2, '0')).join('')
}

function validSub(v: unknown): v is PushSubscription {
  const s = v as PushSubscription
  if (!s || typeof s.endpoint !== 'string' || s.endpoint.length > 1024) return false
  try { if (new URL(s.endpoint).protocol !== 'https:') return false } catch { return false }
  return typeof s.keys?.p256dh === 'string' && typeof s.keys?.auth === 'string' && s.keys.p256dh.length < 200 && s.keys.auth.length < 100
}

const hm = (v: unknown) => (parseHM(v) === null ? null : (v as string))
const isDay = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v)

async function send(env: Env, sub: PushSubscription, data: Record<string, string>) {
  const vapid: VapidKeys = { subject: env.VAPID_SUBJECT, publicKey: env.VAPID_PUBLIC_KEY, privateKey: env.VAPID_PRIVATE_KEY }
  const payload = await buildPushPayload({ data, options: { ttl: 4 * 60 * 60, urgency: 'normal' } }, sub, vapid)
  return fetch(sub.endpoint, payload)
}

// ---- HTTP API

async function handle(req: Request, env: Env): Promise<Response> {
  const h = cors(env, req)
  if (!h) return new Response('Forbidden', { status: 403 })
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: h })
  if (req.method !== 'POST') return json({ error: 'method' }, 405, h)

  const text = await req.text()
  if (text.length > MAX_BODY) return json({ error: 'too large' }, 413, h)
  let b: Record<string, unknown>
  try { b = JSON.parse(text) } catch { return json({ error: 'bad json' }, 400, h) }

  const path = new URL(req.url).pathname
  if (path === '/subscribe') {
    if (!validSub(b.subscription) || !validTz(b.tz)) return json({ error: 'bad subscription' }, 400, h)
    const p = (b.prefs ?? {}) as Record<string, unknown>
    const sub = b.subscription
    await env.DB.prepare(
      `INSERT INTO subs (id, sub, tz, practice, morning, evening, goal_day, sent, fails, updated) VALUES (?1, ?2, ?3, ?4, ?5, ?6, NULL, '{}', 0, ?7)
       ON CONFLICT(id) DO UPDATE SET sub = ?2, tz = ?3, practice = ?4, morning = ?5, evening = ?6, fails = 0, updated = ?7`,
    ).bind(await idOf(sub.endpoint), JSON.stringify({ endpoint: sub.endpoint, expirationTime: null, keys: { p256dh: sub.keys.p256dh, auth: sub.keys.auth } }), b.tz, hm(p.practice), hm(p.morning), hm(p.evening), Date.now()).run()
    return json({ ok: true }, 200, h)
  }

  if (typeof b.endpoint !== 'string') return json({ error: 'endpoint' }, 400, h)
  const id = await idOf(b.endpoint)

  if (path === '/unsubscribe') {
    await env.DB.prepare('DELETE FROM subs WHERE id = ?1').bind(id).run()
    return json({ ok: true }, 200, h)
  }
  if (path === '/done') {
    if (!isDay(b.day)) return json({ error: 'day' }, 400, h)
    await env.DB.prepare('UPDATE subs SET goal_day = ?2 WHERE id = ?1').bind(id, b.day).run()
    return json({ ok: true }, 200, h)
  }
  if (path === '/test') {
    const row = await env.DB.prepare('SELECT sub FROM subs WHERE id = ?1').bind(id).first<{ sub: string }>()
    if (!row) return json({ error: 'not subscribed' }, 404, h)
    try {
      const res = await send(env, JSON.parse(row.sub), { title: 'Reminders are on', body: 'This is how your reminders will look.', url: '#/', tag: 'test' })
      return json({ ok: res.ok, status: res.status }, res.ok ? 200 : 502, h)
    } catch { return json({ ok: false, error: 'push service unreachable' }, 502, h) }
  }
  return json({ error: 'not found' }, 404, h)
}

// ---- cron: send what is due

export async function runSchedule(env: Env, now: Date, sender = send) {
  let sent = 0
  for (let offset = 0; ; offset += 500) {
    const { results } = await env.DB.prepare('SELECT * FROM subs ORDER BY id LIMIT 500 OFFSET ?1').bind(offset).all<DbRow>()
    for (const r of results) {
      const row: Row = { tz: r.tz, practice: r.practice, morning: r.morning, evening: r.evening, goal_day: r.goal_day, sent: JSON.parse(r.sent || '{}') }
      const kinds: Kind[] = due(row, now)
      if (!kinds.length) continue
      const { day } = localNow(now, r.tz)
      let fails = r.fails, gone = false
      for (const k of kinds) {
        try {
          const res = await sender(env, JSON.parse(r.sub), message(k, day))
          if (res.status === 404 || res.status === 410) { gone = true; break }
          if (res.ok) { row.sent[k] = day; fails = 0; sent++ } else fails++
        } catch { fails++ }
      }
      if (gone || fails >= MAX_FAILS) await env.DB.prepare('DELETE FROM subs WHERE id = ?1').bind(r.id).run()
      else await env.DB.prepare('UPDATE subs SET sent = ?2, fails = ?3 WHERE id = ?1').bind(r.id, JSON.stringify(row.sent), fails).run()
    }
    if (results.length < 500) break
  }
  return sent
}

export default {
  fetch: (req: Request, env: Env) => handle(req, env).catch(() => new Response('Server error', { status: 500 })),
  scheduled: (_e: ScheduledController, env: Env, ctx: ExecutionContext) => { ctx.waitUntil(runSchedule(env, new Date())) },
} satisfies ExportedHandler<Env>

export { KINDS }
