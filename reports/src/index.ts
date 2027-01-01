// Saʿy (Quran Arabic) problem reports: the app sends a report from a lesson card (POST /report); the admin page
// (public/admin/, served at /admin/) lists them and changes their status through /api/admin/*, signed in with
// the ADMIN_TOKEN secret.
import { buildPushPayload } from '@block65/webcrypto-web-push'
import { alertMessage, cleanReport, cleanSub, listQuery, MAX_BODY, MAX_NOTE, originAllowed, RATE_PER_HOUR, STATUSES, type CleanReport, type PushSub, type Status } from './logic'

export interface Env {
  DB: D1Database
  /** the sync Worker's database (accounts), read for the admin's account numbers */
  SYNC_DB?: D1Database
  ORIGINS: string
  ADMIN_TOKEN?: string // secret
  ASSETS?: Fetcher
  // report alerts (Web Push to the admin's devices); same key pair as the reminders Worker
  VAPID_PUBLIC_KEY?: string
  VAPID_PRIVATE_KEY?: string // secret
  VAPID_SUBJECT?: string
}

const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { ...headers, 'content-type': 'application/json', 'cache-control': 'no-store' } })

const hex = async (s: string) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map(b => b.toString(16).padStart(2, '0')).join('')

async function setting(env: Env, key: string, fallback: string) {
  const row = await env.DB.prepare('SELECT value FROM settings WHERE key = ?1').bind(key).first<{ value: string }>()
  return row?.value ?? fallback
}

// ---- public: the app

function cors(env: Env, req: Request) {
  const o = req.headers.get('origin') ?? ''
  return originAllowed(o, env.ORIGINS)
    ? { 'access-control-allow-origin': o, 'access-control-allow-methods': 'GET, POST, OPTIONS', 'access-control-allow-headers': 'content-type', 'access-control-max-age': '86400', vary: 'origin' }
    : null
}

async function publicApi(req: Request, env: Env, path: string, ctx?: ExecutionContext): Promise<Response> {
  const h = cors(env, req)
  if (!h) return new Response('Forbidden', { status: 403 })
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: h })
  if (path === '/config' && req.method === 'GET') return json({ enabled: (await setting(env, 'reports_enabled', '1')) === '1' }, 200, h)
  if (path !== '/report' || req.method !== 'POST') return json({ error: 'not found' }, 404, h)

  if ((await setting(env, 'reports_enabled', '1')) !== '1') return json({ error: 'reports are off' }, 503, h)
  const text = await req.text()
  if (text.length > MAX_BODY) return json({ error: 'too large' }, 413, h)
  let body: unknown
  try { body = JSON.parse(text) } catch { return json({ error: 'bad json' }, 400, h) }
  const r = cleanReport(body)
  if (typeof r === 'string') return json({ error: r }, 400, h)

  const now = Date.now()
  const who = await hex(`${req.headers.get('cf-connecting-ip') ?? ''}|${new Date(now).toISOString().slice(0, 10)}`)
  const recent = await env.DB.prepare('SELECT COUNT(*) AS n FROM reports WHERE who = ?1 AND created > ?2').bind(who, now - 3600_000).first<{ n: number }>()
  if ((recent?.n ?? 0) >= RATE_PER_HOUR) return json({ error: 'too many reports, try later' }, 429, h)

  const res = await env.DB.prepare(
    `INSERT INTO reports (created, updated, reason, message, card, place, lesson, lang, app, ua, origin, who) VALUES (?1, ?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11)`,
  ).bind(now, r.reason, r.message, r.card, r.place, r.lesson, r.lang, r.app, (req.headers.get('user-agent') ?? '').slice(0, 300), req.headers.get('origin') ?? '', who).run()
  const id = Number(res.meta.last_row_id)
  const alerting = notifyAdmins(env, r, id).catch(() => {})
  if (ctx) ctx.waitUntil(alerting); else await alerting
  return json({ ok: true, id }, 200, h)
}

// ---- alerts

const alertsReady = (env: Env) => !!(env.VAPID_PUBLIC_KEY && env.VAPID_PRIVATE_KEY)

async function push(env: Env, sub: PushSub, data: Record<string, string>) {
  const payload = await buildPushPayload({ data, options: { ttl: 24 * 60 * 60, urgency: 'high' } }, sub,
    { subject: env.VAPID_SUBJECT || 'https://quran-arabic.pages.dev/', publicKey: env.VAPID_PUBLIC_KEY!, privateKey: env.VAPID_PRIVATE_KEY! })
  return fetch(sub.endpoint, payload)
}

/** Sends to every admin device; forgets devices the push service says are gone. Returns how many got it. */
async function pushAll(env: Env, data: Record<string, string>) {
  if (!alertsReady(env)) return 0
  const { results } = await env.DB.prepare('SELECT id, sub FROM admin_subs').all<{ id: string; sub: string }>()
  let sent = 0
  await Promise.all(results.map(async row => {
    try {
      const res = await push(env, JSON.parse(row.sub), data)
      if (res.status === 404 || res.status === 410) await env.DB.prepare('DELETE FROM admin_subs WHERE id = ?1').bind(row.id).run()
      else if (res.ok) sent++
    } catch (e) { console.error(`alert push failed: ${e}`) } // push service unreachable: try again next report
  }))
  return sent
}

async function notifyAdmins(env: Env, r: CleanReport, id: number) {
  if (!alertsReady(env)) return
  const open = await env.DB.prepare("SELECT COUNT(*) AS n FROM reports WHERE status = 'open'").first<{ n: number }>()
  await pushAll(env, alertMessage(r, id, open?.n ?? 1))
}

// ---- admin

async function authorized(req: Request, env: Env) {
  if (!env.ADMIN_TOKEN) return false
  const got = (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '')
  const [a, b] = await Promise.all([got, env.ADMIN_TOKEN].map(s => crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))))
  return crypto.subtle.timingSafeEqual(a, b)
}

async function adminApi(req: Request, env: Env, path: string): Promise<Response> {
  if (!env.ADMIN_TOKEN) return json({ error: 'ADMIN_TOKEN is not set on the Worker' }, 503)
  if (!(await authorized(req, env))) return json({ error: 'wrong password' }, 401)
  const url = new URL(req.url)
  const m = req.method

  if (path === '/api/admin/reports' && m === 'GET') {
    const q = listQuery(url.searchParams)
    const { results } = await env.DB.prepare(`SELECT id, created, updated, status, reason, message, card, place, lesson, lang, app, ua, note FROM reports ${q.sql} ORDER BY created DESC LIMIT ${q.limit} OFFSET ${q.offset}`).bind(...q.args).all()
    const total = await env.DB.prepare(`SELECT COUNT(*) AS n FROM reports ${q.sql}`).bind(...q.args).first<{ n: number }>()
    return json({ reports: results.map(r => ({ ...r, card: JSON.parse(r.card as string) })), total: total?.n ?? 0 })
  }
  if (path === '/api/admin/stats' && m === 'GET') {
    const { results } = await env.DB.prepare('SELECT status, COUNT(*) AS n FROM reports GROUP BY status').all<{ status: string; n: number }>()
    const byReason = await env.DB.prepare("SELECT reason, COUNT(*) AS n FROM reports WHERE status IN ('open','doing') GROUP BY reason").all<{ reason: string; n: number }>()
    return json({ byStatus: Object.fromEntries(results.map(r => [r.status, r.n])), openByReason: Object.fromEntries(byReason.results.map(r => [r.reason, r.n])) })
  }
  if (path === '/api/admin/accounts' && m === 'GET') {
    if (!env.SYNC_DB) return json({ error: 'accounts database not bound' }, 503)
    // numbers only: a username with its name is how someone signs in, so they are never listed here
    const now = Date.now(), day = 86_400_000
    const row = await env.SYNC_DB.prepare(`SELECT COUNT(*) AS total,
        SUM(created > ?1) AS new7, SUM(created > ?2) AS new30,
        SUM(updated > ?3) AS active1, SUM(updated > ?1) AS active7, SUM(updated > ?2) AS active30,
        SUM(COALESCE(json_extract(state, '$.xp'), 0) > 0) AS learning
      FROM users`).bind(now - 7 * day, now - 30 * day, now - day).first<Record<string, number | null>>()
    const since = now - 14 * day
    const { results } = await env.SYNC_DB.prepare(`SELECT date(created / 1000, 'unixepoch') AS d, COUNT(*) AS n FROM users WHERE created > ?1 GROUP BY d ORDER BY d`).bind(since).all<{ d: string; n: number }>()
    const byDay = Object.fromEntries(results.map(r => [r.d, r.n]))
    const days = Array.from({ length: 14 }, (_, i) => { const d = new Date(now - (13 - i) * day).toISOString().slice(0, 10); return { d, n: byDay[d] ?? 0 } })
    const n = (k: string) => Number(row?.[k] ?? 0)
    return json({ total: n('total'), new7: n('new7'), new30: n('new30'), active1: n('active1'), active7: n('active7'), active30: n('active30'), learning: n('learning'), signups: days })
  }
  if (path === '/api/admin/settings') {
    if (m === 'GET') return json({ reports_enabled: (await setting(env, 'reports_enabled', '1')) === '1' })
    if (m === 'PUT') {
      const b = await req.json().catch(() => null) as { reports_enabled?: unknown } | null
      if (typeof b?.reports_enabled !== 'boolean') return json({ error: 'reports_enabled' }, 400)
      await env.DB.prepare("INSERT INTO settings (key, value) VALUES ('reports_enabled', ?1) ON CONFLICT(key) DO UPDATE SET value = ?1").bind(b.reports_enabled ? '1' : '0').run()
      return json({ ok: true })
    }
  }
  if (path === '/api/admin/alerts') {
    if (m === 'GET') {
      const n = await env.DB.prepare('SELECT COUNT(*) AS n FROM admin_subs').first<{ n: number }>()
      return json({ ready: alertsReady(env), publicKey: env.VAPID_PUBLIC_KEY ?? null, devices: n?.n ?? 0 })
    }
    const b = await req.json().catch(() => null) as { subscription?: unknown; endpoint?: unknown; label?: unknown } | null
    if (m === 'POST') {
      if (!alertsReady(env)) return json({ error: 'alerts are not set up on the Worker (VAPID keys)' }, 503)
      const sub = cleanSub(b?.subscription)
      if (!sub) return json({ error: 'bad subscription' }, 400)
      await env.DB.prepare('INSERT INTO admin_subs (id, sub, label, created) VALUES (?1, ?2, ?3, ?4) ON CONFLICT(id) DO UPDATE SET sub = ?2, label = ?3')
        .bind(await hex(sub.endpoint), JSON.stringify(sub), typeof b?.label === 'string' ? b.label.slice(0, 80) : '', Date.now()).run()
      return json({ ok: true })
    }
    if (m === 'DELETE') {
      if (typeof b?.endpoint !== 'string') return json({ error: 'endpoint' }, 400)
      await env.DB.prepare('DELETE FROM admin_subs WHERE id = ?1').bind(await hex(b.endpoint)).run()
      return json({ ok: true })
    }
  }
  if (path === '/api/admin/alerts/test' && m === 'POST') {
    const sent = await pushAll(env, { title: 'Report alerts are on', body: 'New reports from lessons will show up like this.', url: '', tag: 'alerts-test' })
    return json({ ok: sent > 0, sent })
  }
  const one = path.match(/^\/api\/admin\/reports\/(\d+)$/)
  if (one) {
    const id = Number(one[1])
    if (m === 'PATCH') {
      const b = await req.json().catch(() => null) as { status?: unknown; note?: unknown } | null
      if (!b) return json({ error: 'bad json' }, 400)
      const sets: string[] = [], args: (string | number)[] = []
      if (b.status !== undefined) { if (!STATUSES.includes(b.status as Status)) return json({ error: 'status' }, 400); sets.push(`status = ?${args.length + 1}`); args.push(b.status as string) }
      if (b.note !== undefined) { if (typeof b.note !== 'string') return json({ error: 'note' }, 400); sets.push(`note = ?${args.length + 1}`); args.push(b.note.slice(0, MAX_NOTE)) }
      if (!sets.length) return json({ error: 'nothing to change' }, 400)
      sets.push(`updated = ?${args.length + 1}`); args.push(Date.now())
      const r = await env.DB.prepare(`UPDATE reports SET ${sets.join(', ')} WHERE id = ?${args.length + 1}`).bind(...args, id).run()
      return r.meta.changes ? json({ ok: true }) : json({ error: 'not found' }, 404)
    }
    if (m === 'DELETE') {
      const r = await env.DB.prepare('DELETE FROM reports WHERE id = ?1').bind(id).run()
      return r.meta.changes ? json({ ok: true }) : json({ error: 'not found' }, 404)
    }
  }
  return json({ error: 'not found' }, 404)
}

export async function handle(req: Request, env: Env, ctx?: ExecutionContext): Promise<Response> {
  const path = new URL(req.url).pathname
  if (path === '/' || path === '/admin') return Response.redirect(new URL('/admin/', req.url).toString(), 302)
  if (path.startsWith('/api/admin/')) return adminApi(req, env, path)
  if (path === '/report' || path === '/config') return publicApi(req, env, path, ctx)
  return env.ASSETS ? env.ASSETS.fetch(req) : new Response('Not found', { status: 404 })
}

export default {
  fetch: (req: Request, env: Env, ctx: ExecutionContext) => handle(req, env, ctx).catch(() => new Response('Server error', { status: 500 })),
} satisfies ExportedHandler<Env>
