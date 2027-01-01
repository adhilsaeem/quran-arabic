// Progress carried over from the old address (adhilsaeem.github.io/quran-arabic → saay-app.github.io).
// Saved progress lives per address, so the old address forwards here with ?carry=<data> (old-site/index.html).
// Runs before the store loads. It never silently replaces progress this browser already has.

const KEY = 'quran-arabic-state-v2'

const b64url = (b: Uint8Array) => btoa(Array.from(b, c => String.fromCharCode(c)).join('')).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
const unb64url = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))
const pipe = async (b: Uint8Array, t: CompressionStream | DecompressionStream) =>
  new Uint8Array(await new Response(new Blob([b as BlobPart]).stream().pipeThrough(t)).arrayBuffer())

/** `g.` + base64url(gzip(json)) where the browser can compress, else `j.` + base64url(json) (old-site does the same) */
export async function encodeCarry(json: string): Promise<string> {
  const raw = new TextEncoder().encode(json)
  if (typeof CompressionStream !== 'undefined') return 'g.' + b64url(await pipe(raw, new CompressionStream('gzip')))
  return 'j.' + b64url(raw)
}
export async function decodeCarry(s: string): Promise<{ v: 2; xp: number } | null> {
  try {
    const [kind, body] = [s.slice(0, 2), s.slice(2)]
    const bytes = kind === 'g.' ? await pipe(unb64url(body), new DecompressionStream('gzip')) : kind === 'j.' ? unb64url(body) : null
    if (!bytes) return null
    const data = JSON.parse(new TextDecoder().decode(bytes))
    return data && data.v === 2 && typeof data.xp === 'number' && Number.isFinite(data.xp) ? data : null
  } catch { return null }
}

/** Whether carried progress should be saved here: always when there is none; with progress already here only when the
 *  carried one has more XP and the person agrees. */
export function shouldTake(carried: { xp: number }, here: string | null, ask: () => boolean): boolean {
  if (!here) return true
  let xp = 0
  try { xp = Number(JSON.parse(here)?.xp) || 0 } catch { return ask() }
  return carried.xp > xp && ask()
}

/** Takes ?carry= from the address (and removes it); true when progress was brought over. */
export async function takeCarried(): Promise<boolean> {
  const u = new URL(location.href), c = u.searchParams.get('carry')
  if (c == null) return false
  u.searchParams.delete('carry')
  history.replaceState(history.state, '', u.pathname + u.search + u.hash)
  const data = await decodeCarry(c)
  if (!data) return false
  let here: string | null = null
  try { here = localStorage.getItem(KEY) } catch { return false }
  if (!shouldTake(data, here, () => confirm('Bring over your progress from the old address? It has more XP than this one.'))) return false
  try { localStorage.setItem(KEY, JSON.stringify(data)); return true } catch { return false }
}
