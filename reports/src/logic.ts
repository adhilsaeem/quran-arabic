// Pure checks for the reports Worker (tested in test/logic.test.ts).

export const REASONS = ['meaning', 'arabic', 'audio', 'translation', 'answer', 'other'] as const
export const STATUSES = ['open', 'doing', 'fixed', 'dismissed'] as const
export type Reason = (typeof REASONS)[number]
export type Status = (typeof STATUSES)[number]

export const MAX_BODY = 8192
export const MAX_MESSAGE = 1000
export const MAX_NOTE = 2000
/** reports one device (IP, per day) may send in an hour */
export const RATE_PER_HOUR = 20

export interface CleanReport { reason: Reason; message: string; card: string; place: string; lesson: string; lang: string; app: string }

const str = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '')

/** Keeps only plain JSON (strings, numbers, booleans, arrays, objects), cutting long strings and deep nesting. */
function tidy(v: unknown, depth = 0): unknown {
  if (typeof v === 'string') return v.slice(0, 500)
  if (typeof v === 'number') return Number.isFinite(v) ? v : null
  if (typeof v === 'boolean' || v === null) return v
  if (depth > 3) return null
  if (Array.isArray(v)) return v.slice(0, 30).map(x => tidy(x, depth + 1))
  if (typeof v === 'object') {
    const out: Record<string, unknown> = {}
    for (const [k, x] of Object.entries(v as object).slice(0, 30)) out[k.slice(0, 40)] = tidy(x, depth + 1)
    return out
  }
  return null
}

/** A report from the app, checked and trimmed; a string says what is wrong. */
export function cleanReport(b: unknown): CleanReport | string {
  if (!b || typeof b !== 'object') return 'body'
  const r = b as Record<string, unknown>
  if (!REASONS.includes(r.reason as Reason)) return 'reason'
  if (!r.card || typeof r.card !== 'object' || Array.isArray(r.card)) return 'card'
  const card = JSON.stringify(tidy(r.card))
  if (card.length > 6000) return 'card'
  const place = r.place === 'practice' ? 'practice' : 'play'
  const lang = r.lang === 'ml' ? 'ml' : 'en'
  return { reason: r.reason as Reason, message: str(r.message, MAX_MESSAGE), card, place, lesson: str(r.lesson, 200), lang, app: str(r.app, 40) }
}

/** Sites that may send reports: the listed ones, plus preview deploys of the same Pages projects, plus localhost. */
export function originAllowed(origin: string, list: string): boolean {
  if (!origin) return false
  if (/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) return true
  const allowed = list.split(',').map(s => s.trim().replace(/\/$/, '')).filter(Boolean)
  if (allowed.includes(origin)) return true
  for (const a of allowed) {
    const m = a.match(/^https:\/\/([a-z0-9-]+)\.pages\.dev$/)
    if (m && new RegExp(`^https://[a-z0-9-]+\\.${m[1]}\\.pages\\.dev$`).test(origin)) return true
  }
  return false
}

/** Admin list filters from a query string. */
export function listQuery(p: URLSearchParams) {
  const status = STATUSES.includes(p.get('status') as Status) ? (p.get('status') as Status) : null
  const reason = REASONS.includes(p.get('reason') as Reason) ? (p.get('reason') as Reason) : null
  const q = (p.get('q') ?? '').trim().slice(0, 100)
  const limit = Math.min(200, Math.max(1, Number(p.get('limit')) || 50))
  const offset = Math.max(0, Number(p.get('offset')) || 0)
  const where: string[] = [], args: (string | number)[] = []
  if (status) { where.push(`status = ?${args.length + 1}`); args.push(status) }
  if (reason) { where.push(`reason = ?${args.length + 1}`); args.push(reason) }
  if (q) { where.push(`(message LIKE ?${args.length + 1} OR card LIKE ?${args.length + 1} OR note LIKE ?${args.length + 1} OR lesson LIKE ?${args.length + 1})`); args.push(`%${q}%`) }
  return { sql: where.length ? `WHERE ${where.join(' AND ')}` : '', args, limit, offset }
}

// ---- alerts to the admin's devices (Web Push)

const REASON_TEXT: Record<Reason, string> = {
  meaning: 'Wrong meaning', arabic: 'Arabic text / vowels', audio: 'Audio problem',
  translation: 'Translation', answer: 'Answer marked wrong', other: 'Other',
}

/** The notification for a new report: reason, the card's Arabic and meaning, the start of the message. */
export function alertMessage(r: CleanReport, id: number, open: number) {
  let card: Record<string, unknown> = {}
  try { card = JSON.parse(r.card) } catch { /* keep empty */ }
  const word = [card.ar, card.en].filter(x => typeof x === 'string' && x).join(' · ')
  const msg = r.message ? `“${r.message.length > 80 ? r.message.slice(0, 79) + '…' : r.message}”` : ''
  return {
    title: `New report: ${REASON_TEXT[r.reason]}`,
    body: [word, msg].filter(Boolean).join(' — ') + (open > 1 ? `\n${open} open reports` : ''),
    url: `#${id}`,
    tag: `report-${id}`,
  }
}

export interface PushSub { endpoint: string; expirationTime: null; keys: { p256dh: string; auth: string } }
/** A browser's push subscription, checked (push services are always https). */
export function cleanSub(v: unknown): PushSub | null {
  const s = v as { endpoint?: unknown; keys?: { p256dh?: unknown; auth?: unknown } }
  if (!s || typeof s.endpoint !== 'string' || s.endpoint.length > 1024) return null
  let u: URL
  try { u = new URL(s.endpoint) } catch { return null }
  if (u.protocol !== 'https:') return null
  const { p256dh, auth } = s.keys ?? {}
  if (typeof p256dh !== 'string' || typeof auth !== 'string' || p256dh.length > 200 || auth.length > 100) return null
  return { endpoint: s.endpoint, expirationTime: null, keys: { p256dh, auth } }
}
