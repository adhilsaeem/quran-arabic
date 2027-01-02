// Recitation audio: word clips and verse recitations from the quran.com audio CDN.
// - Played through Web Audio, unlocked on the first tap, so later plays (autoplay of a listening exercise,
//   a teaching card) are not blocked by mobile browsers.
// - Clips are kept in the Cache API after the first download, so they work offline later.
// - Respects the mute switch in settings.
import { useSyncExternalStore } from 'react'
import { getState } from './store'

const CDN = 'https://audio.qurancdn.com/'
const VERSES = 'https://verses.quran.com/Alafasy/mp3/'
const DUAS = 'https://www.hisnmuslim.com/audio/ar/'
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

// "Audio off for this lesson": recitation and word clips stop for the current lesson only.
// Effects (right/wrong chimes) are separate (src/lib/sound.ts) and keep playing.
let quiet = false
const qsubs = new Set<() => void>()
export function setLessonQuiet(on: boolean) { quiet = on; if (on) { stopAudio() } qsubs.forEach(f => f()) }
export const useLessonQuiet = () => useSyncExternalStore(f => (qsubs.add(f), () => qsubs.delete(f)), () => quiet)
/** true when recitation should not play: the global mute, or audio switched off for this lesson */
export const isMuted = () => getState().settings.muted || quiet

// ---- word id -> clip path, filled in from the data
const clips = new Map<number, string>()
export const registerClips = (m: Iterable<[number, string]>) => { for (const [id, p] of m) clips.set(id, p) }
export const hasClip = (id: number) => clips.has(id)
export const verseUrl = (ref: string) => { const [c, v] = ref.split(':').map(Number); return `${VERSES}${String(c).padStart(3, '0')}${String(v).padStart(3, '0')}.mp3` }

/** a dua read whole (Ḥiṣn al-Muslim) */
export const duaUrl = (n: number) => `${DUAS}${n}.mp3`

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

/** Download these recordings in the background. */
export const warm = (urls: string[]) => { for (const u of urls) fetchBytes(u).catch(() => {}) }

// ---- playback
let current: AudioBufferSourceNode | null = null
let seq = 0
export function stopAudio() {
  seq++
  try { current?.stop() } catch { /* already stopped */ }
  current = null
  setPlaying(null)
}
/** plays a clip, or only from..to (seconds) of it, with a very short fade so the cut doesn't click */
function playBuffer(b: AudioBuffer, from?: number, to?: number) {
  return new Promise<void>(res => {
    const c = getCtx(), src = c.createBufferSource()
    src.buffer = b; src.onended = () => res()
    current = src
    if (from === undefined || to === undefined) { src.connect(c.destination); src.start(); return }
    const g = c.createGain(), at = c.currentTime, len = Math.min(to, b.duration) - from
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(1, at + 0.02)
    g.gain.setValueAtTime(1, at + len - 0.04); g.gain.linearRampToValueAtTime(0, at + len)
    src.connect(g).connect(c.destination); src.start(0, from, len)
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

/** Plays recordings in a row (the verses or lines of a prayer); onStep reports which one is playing.
 *  from/to: only that part of the recording; `join`: it goes on from the item before in the same recording, so the two
 *  are played in one breath. `onFail` is called, and it stops, when one can't be loaded. */
export type SeqItem = { key: string; url: string; from?: number; to?: number; join?: boolean }
export async function playSequence(items: SeqItem[], onStep?: (i: number) => void, gapMs = 120, onFail?: () => void) {
  if (isMuted()) return
  stopAudio()
  const my = seq
  const first = items[0]?.key ?? null, timers: ReturnType<typeof setTimeout>[] = []
  setLoading(first)
  // start downloading everything, play in order as each is ready
  items.forEach(it => fetchBytes(it.url).catch(() => {}))
  try {
    for (let i = 0; i < items.length; i++) {
      const it = items[i]
      const b = await buffer(it.url).catch(() => null)
      if (my !== seq || isMuted()) return
      if (i === 0) setLoading(null)
      if (!b) { onFail?.(); return }
      onStep?.(i); setPlaying(it.key)
      if (it.from !== undefined) {
        let last = it
        for (let n; (n = items[i + 1]) && n.join; i++) { // the lines that follow without a stop: only the highlight moves
          const k = i + 1, key = n.key
          timers.push(setTimeout(() => { if (my === seq) { onStep?.(k); setPlaying(key) } }, (n.from! - it.from) * 1000))
          last = n
        }
        await playBuffer(b, it.from, last.to)
      } else await playBuffer(b)
      if (my !== seq) return
      await new Promise(r => setTimeout(r, gapMs))
    }
  } finally {
    timers.forEach(clearTimeout)
    if (my === seq) { setPlaying(null); onStep?.(-1) }
    if (loading === first) setLoading(null)
  }
}
export const clipUrl = (path: string) => CDN + path
/** any word clip by its full url (a word at a verse position) */
export const playClip = (url: string) => playUrl(url, `c:${url}`)
