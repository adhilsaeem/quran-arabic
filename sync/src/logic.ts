// Pure checks for the sync Worker (tested in test/logic.test.ts).

/** the largest progress a device may save */
export const MAX_STATE = 512 * 1024
/** failed sign-ins allowed in an hour, per device (IP) and per username */
export const FAILS_PER_IP = 10
export const FAILS_PER_USER = 20
/** new accounts one device (IP) may make in an hour */
export const SIGNUPS_PER_IP = 5

/** A username as stored (lowercase), or null when it breaks the rules: 3-20 of a-z 0-9 _ . starting with a letter or digit. */
export function cleanUsername(v: unknown): string | null {
  if (typeof v !== 'string') return null
  const u = v.trim().replace(/^@/, '').toLowerCase()
  return /^[a-z0-9][a-z0-9_.]{2,19}$/.test(u) ? u : null
}

/** The name as shown (spaces tidied), or null when empty or longer than 60. */
export function cleanName(v: unknown): string | null {
  if (typeof v !== 'string') return null
  const n = v.normalize('NFKC').trim().replace(/\s+/g, ' ')
  return n.length >= 1 && n.length <= 60 ? n : null
}

/** What a sign-in compares: case, extra spaces and Unicode forms do not matter. */
export const nameKey = (n: string) => n.normalize('NFKC').trim().replace(/\s+/g, ' ').toLowerCase()

/** Saved progress must look like the app's state (v 2, numeric XP) and fit. Returns the JSON to store, or an error. */
export function cleanState(v: unknown): { json: string } | { error: string } {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return { error: 'state' }
  const s = v as Record<string, unknown>
  if (s.v !== 2 || typeof s.xp !== 'number' || !Number.isFinite(s.xp)) return { error: 'state' }
  const json = JSON.stringify(s)
  return json.length > MAX_STATE ? { error: 'too large' } : { json }
}

/** The app's site, a preview deploy of it (<hash>.<project>.pages.dev) or a local dev server. */
export function originAllowed(origin: string, allowed: string): boolean {
  if (!origin) return false
  let u: URL
  try { u = new URL(origin) } catch { return false }
  if ((u.hostname === 'localhost' || u.hostname === '127.0.0.1') && u.protocol === 'http:') return true
  if (u.protocol !== 'https:') return false
  return allowed.split(',').map(s => s.trim()).filter(Boolean).some(a => {
    let h: string
    try { h = new URL(a).hostname } catch { return false }
    return u.hostname === h || (h.endsWith('.pages.dev') && u.hostname.endsWith('.' + h))
  })
}
