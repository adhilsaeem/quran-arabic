// Saʿy (Quran Arabic) accounts: a unique username plus the person's name signs in (no password), and the
// app's progress is saved here so it follows them to another device. The app: src/lib/sync.ts.
//   POST /register {username, name}      -> {token, username, name}            (409 when the username is taken)
//   POST /login    {username, name}      -> {token, username, name, state, rev}
//   GET  /progress                       -> {state, rev, updated}               (Bearer token)
//   PUT  /progress {state, rev}          -> {rev, updated}, or 409 {state, rev} when another device saved first
//   POST /logout                         -> signs this device out
//   DELETE /account                      -> deletes the account and its progress
import { cleanName, cleanState, cleanUsername, FAILS_PER_IP, FAILS_PER_USER, MAX_STATE, nameKey, originAllowed, SIGNUPS_PER_IP } from './logic'

export interface Env {
  DB: D1Database
  ORIGINS: string
}

const HOUR = 3600_000

const hex = async (s: string) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map(b => b.toString(16).padStart(2, '0')).join('')
const newToken = () => btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')

function cors(env: Env, req: Request) {
  const o = req.headers.get('origin') ?? ''
  return originAllowed(o, env.ORIGINS)
    ? { 'access-control-allow-origin': o, 'access-control-allow-methods': 'GET, POST, PUT, DELETE, OPTIONS', 'access-control-allow-headers': 'content-type, authorization', 'access-control-max-age': '86400', vary: 'origin' }
    : null
}

async function count(env: Env, k: string, since: number) {
  return (await env.DB.prepare('SELECT COUNT(*) AS n FROM attempts WHERE k = ?1 AND at > ?2').bind(k, since).first<{ n: number }>())?.n ?? 0
}
async function note(env: Env, ks: string[], now: number) {
  await env.DB.batch([
    ...ks.map(k => env.DB.prepare('INSERT INTO attempts (k, at) VALUES (?1, ?2)').bind(k, now)),
    env.DB.prepare('DELETE FROM attempts WHERE at < ?1').bind(now - 24 * HOUR),
  ])
}

async function startSession(env: Env, username: string, now: number) {
  const token = newToken()
  await env.DB.prepare('INSERT INTO sessions (token_hash, username, created, seen) VALUES (?1, ?2, ?3, ?3)').bind(await hex(token), username, now).run()
  return token
}

async function signedIn(env: Env, req: Request) {
  const m = /^Bearer (\S{20,})$/.exec(req.headers.get('authorization') ?? '')
  if (!m) return null
  const th = await hex(m[1])
  const row = await env.DB.prepare('SELECT username, seen FROM sessions WHERE token_hash = ?1').bind(th).first<{ username: string; seen: number }>()
  if (!row) return null
  const now = Date.now()
  if (now - row.seen > HOUR) await env.DB.prepare('UPDATE sessions SET seen = ?1 WHERE token_hash = ?2').bind(now, th).run()
  return { username: row.username, th }
}

async function readJson(req: Request, max: number): Promise<Record<string, unknown> | null> {
  const text = await req.text()
  if (text.length > max) return null
  try { const b = JSON.parse(text); return b && typeof b === 'object' && !Array.isArray(b) ? b : null } catch { return null }
}

export async function handle(req: Request, env: Env): Promise<Response> {
  const h = cors(env, req)
  if (!h) return new Response('Forbidden', { status: 403 })
  const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...h, 'content-type': 'application/json', 'cache-control': 'no-store' } })
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: h })
  const path = new URL(req.url).pathname.replace(/\/+$/, '') || '/'
  const now = Date.now()
  const ip = await hex(req.headers.get('cf-connecting-ip') ?? '')

  if (req.method === 'POST' && (path === '/register' || path === '/login')) {
    const b = await readJson(req, 2048)
    if (!b) return json({ error: 'bad request' }, 400)
    const username = cleanUsername(b.username), name = cleanName(b.name)
    if (!username) return json({ error: 'username' }, 400)
    if (!name) return json({ error: 'name' }, 400)

    if (path === '/register') {
      if (await count(env, 'reg:' + ip, now - HOUR) >= SIGNUPS_PER_IP) return json({ error: 'too many tries, try later' }, 429)
      const res = await env.DB.prepare('INSERT OR IGNORE INTO users (username, name, name_key, created) VALUES (?1, ?2, ?3, ?4)').bind(username, name, nameKey(name), now).run()
      if (!res.meta.changes) return json({ error: 'taken' }, 409)
      await note(env, ['reg:' + ip], now)
      return json({ token: await startSession(env, username, now), username, name, rev: 0 })
    }

    if (await count(env, 'ip:' + ip, now - HOUR) >= FAILS_PER_IP || await count(env, 'user:' + username, now - HOUR) >= FAILS_PER_USER)
      return json({ error: 'too many tries, try later' }, 429)
    const u = await env.DB.prepare('SELECT name, name_key, state, rev, updated FROM users WHERE username = ?1').bind(username).first<{ name: string; name_key: string; state: string | null; rev: number; updated: number }>()
    if (!u || u.name_key !== nameKey(name)) {
      await note(env, ['ip:' + ip, 'user:' + username], now)
      return json({ error: 'no match' }, 401) // the same answer for an unknown username and a wrong name
    }
    return json({ token: await startSession(env, username, now), username, name: u.name, state: u.state ? JSON.parse(u.state) : null, rev: u.rev, updated: u.updated })
  }

  const me = await signedIn(env, req)
  if (!me) return json({ error: 'signed out' }, 401)

  if (path === '/progress' && req.method === 'GET') {
    const u = await env.DB.prepare('SELECT name, state, rev, updated FROM users WHERE username = ?1').bind(me.username).first<{ name: string; state: string | null; rev: number; updated: number }>()
    if (!u) return json({ error: 'signed out' }, 401)
    return json({ username: me.username, name: u.name, state: u.state ? JSON.parse(u.state) : null, rev: u.rev, updated: u.updated })
  }
  if (path === '/progress' && req.method === 'PUT') {
    const b = await readJson(req, MAX_STATE + 1024)
    if (!b) return json({ error: 'too large or bad json' }, 413)
    const s = cleanState(b.state)
    if ('error' in s) return json(s, s.error === 'too large' ? 413 : 400)
    const base = Number(b.rev)
    if (!Number.isInteger(base) || base < 0) return json({ error: 'rev' }, 400)
    const res = await env.DB.prepare('UPDATE users SET state = ?1, rev = rev + 1, updated = ?2 WHERE username = ?3 AND rev = ?4').bind(s.json, now, me.username, base).run()
    if (res.meta.changes) return json({ rev: base + 1, updated: now })
    const u = await env.DB.prepare('SELECT state, rev, updated FROM users WHERE username = ?1').bind(me.username).first<{ state: string | null; rev: number; updated: number }>()
    if (!u) return json({ error: 'signed out' }, 401)
    return json({ error: 'conflict', state: u.state ? JSON.parse(u.state) : null, rev: u.rev, updated: u.updated }, 409)
  }
  if (path === '/logout' && req.method === 'POST') {
    await env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?1').bind(me.th).run()
    return json({ ok: true })
  }
  if (path === '/account' && req.method === 'DELETE') {
    await env.DB.batch([
      env.DB.prepare('DELETE FROM sessions WHERE username = ?1').bind(me.username),
      env.DB.prepare('DELETE FROM users WHERE username = ?1').bind(me.username),
    ])
    return json({ ok: true })
  }
  return json({ error: 'not found' }, 404)
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    try { return await handle(req, env) } catch (e) {
      console.error('sync error', e)
      return new Response(JSON.stringify({ error: 'server error' }), { status: 500, headers: { ...cors(env, req), 'content-type': 'application/json' } })
    }
  },
} satisfies ExportedHandler<Env>
