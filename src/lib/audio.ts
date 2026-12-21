// Recitation audio: word clips and verse recitations from the quran.com audio CDN.
// - Played through Web Audio, unlocked on the first tap, so later plays (autoplay of a listening exercise,
//   a teaching card) are not blocked by mobile browsers.
// - Clips are kept in the Cache API after the first download, so they work offline later.
// - Respects the mute switch in settings.
import { useSyncExternalStore } from 'react'
import { getState } from './store'

const CDN = 'https://audio.qurancdn.com/'
const VERSES = 'https://verses.quran.com/Alafasy/mp3/'
const CACHE = 'recitation-v1'

let ctx: AudioContext | null = null
export function getCtx() {
  ctx ??= new AudioContext()
  if (ctx.state === 'suspended') ctx.resume().catch(() => {})
  return ctx
}
// unlock audio on the first interaction anywhere
if (typeof window !== 'undefined') {
  const unlock = () => { getCtx(); removeEventListener('pointerdown', unlock); removeEventListener('keydown', unlock) }
  addEventListener('pointerdown', unlock); addEventListener('keydown', unlock)
}

// "Audio off for this lesson": recitation, word clips and speech stop for the current lesson only.
// Effects (right/wrong chimes) are separate (src/lib/sound.ts) and keep playing.
let quiet = false
const qsubs = new Set<() => void>()
export function setLessonQuiet(on: boolean) { quiet = on; if (on) { stopAudio(); globalThis.speechSynthesis?.cancel() } qsubs.forEach(f => f()) }
export const useLessonQuiet = () => useSyncExternalStore(f => (qsubs.add(f), () => qsubs.delete(f)), () => quiet)
/** true when recitation should not play: the global mute, or audio switched off for this lesson */
export const isMuted = () => getState().settings.muted || quiet

// ---- word id -> clip path, filled in from the data
const clips = new Map<number, string>()
export const registerClips = (m: Iterable<[number, string]>) => { for (const [id, p] of m) clips.set(id, p) }
export const hasClip = (id: number) => clips.has(id)
export const verseUrl = (ref: string) => { const [c, v] = ref.split(':').map(Number); return `${VERSES}${String(c).padStart(3, '0')}${String(v).padStart(3, '0')}.mp3` }

// ---- loading indicator
let loading: string | null = null
const subs = new Set<() => void>()
const setLoading = (k: string | null) => { loading = k; subs.forEach(f => f()) }
export const useAudioLoading = () => useSyncExternalStore(f => (subs.add(f), () => subs.delete(f)), () => loading)
let playingKey: string | null = null
const psubs = new Set<() => void>()
const setPlaying = (k: string | null) => { playingKey = k; psubs.forEach(f => f()) }
export const usePlaying = () => useSyncExternalStore(f => (psubs.add(f), () => psubs.delete(f)), () => playingKey)

// ---- fetching
const bytes = new Map<string, Promise<ArrayBuffer>>()
const decoded = new Map<string, AudioBuffer>()
async function fetchBytes(url: string): Promise<ArrayBuffer> {
  let p = bytes.get(url)
  if (!p) {
    p = (async () => {
      let cache: Cache | null = null
      try { cache = await caches.open(CACHE); const hit = await cache.match(url); if (hit) return await hit.arrayBuffer() } catch { /* no Cache API */ }
      const r = await fetch(url, { mode: 'cors' })
      if (!r.ok) throw new Error(`audio ${r.status}`)
      const b = await r.arrayBuffer()
      cache?.put(url, new Response(b.slice(0), { headers: { 'Content-Type': 'audio/mpeg' } })).catch(() => {})
      return b
    })()
    bytes.set(url, p)
    p.catch(() => bytes.delete(url))
  }
  return p
}
async function buffer(url: string) {
  const hit = decoded.get(url); if (hit) return hit
  const b = await getCtx().decodeAudioData((await fetchBytes(url)).slice(0))
  decoded.set(url, b)
  return b
}

/** Download clips for these words in the background (4 at a time). */
export async function prefetch(ids: number[]) {
  const urls = [...new Set(ids.map(id => clips.get(id)).filter((p): p is string => !!p))].map(p => CDN + p)
  const q = [...urls]
  await Promise.all(Array.from({ length: 4 }, async () => { for (let u; (u = q.shift());) await fetchBytes(u).catch(() => {}) }))
}

// ---- playback
let current: AudioBufferSourceNode | null = null
let seq = 0
export function stopAudio() {
  seq++
  try { current?.stop() } catch { /* already stopped */ }
  current = null
  setPlaying(null)
}
function playBuffer(b: AudioBuffer) {
  return new Promise<void>(res => {
    const c = getCtx(), src = c.createBufferSource()
    src.buffer = b; src.connect(c.destination); src.onended = () => res()
    current = src; src.start()
  })
}
async function playUrl(url: string, key: string) {
  if (isMuted()) return
  stopAudio()
  const my = seq
  try {
    if (!decoded.has(url)) setLoading(key)
    const b = await buffer(url)
    if (my !== seq || isMuted()) return
    setPlaying(key)
    await playBuffer(b)
    if (my === seq) setPlaying(null)
  } catch { /* offline or blocked: stay quiet */ }
  finally { if (loading === key) setLoading(null) }
}

export const playWord = (id: number) => { const p = clips.get(id); return p ? playUrl(CDN + p, `w:${id}`) : Promise.resolve() }
export const playVerse = (ref: string) => playUrl(verseUrl(ref), `v:${ref}`)

/** Plays several clips in a row (word-by-word or verse-by-verse); onStep reports which one is playing. */
export async function playSequence(items: { key: string; url: string }[], onStep?: (i: number) => void, gapMs = 120) {
  if (isMuted()) return
  stopAudio()
  const my = seq
  const first = items[0]?.key ?? null
  setLoading(first)
  // start downloading everything, play in order as each is ready
  items.forEach(it => fetchBytes(it.url).catch(() => {}))
  try {
    for (let i = 0; i < items.length; i++) {
      const b = await buffer(items[i].url).catch(() => null)
      if (my !== seq || isMuted()) return
      if (i === 0) setLoading(null)
      if (!b) continue
      onStep?.(i); setPlaying(items[i].key)
      await playBuffer(b)
      if (my !== seq) return
      await new Promise(r => setTimeout(r, gapMs))
    }
  } finally {
    if (my === seq) { setPlaying(null); onStep?.(-1) }
    if (loading === first) setLoading(null)
  }
}
export const clipUrl = (path: string) => CDN + path
/** any word clip by its full url (a word at a verse position) */
export const playClip = (url: string) => playUrl(url, `c:${url}`)
