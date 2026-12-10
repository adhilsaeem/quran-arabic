// Word clips live in a few shard files (sprite/audio-N.mp3) indexed by sprite/audio.json: id -> [shard, offset, length].
// A shard is downloaded the first time one of its words is needed, then kept in memory.
import { useSyncExternalStore } from 'react'

const base = import.meta.env.BASE_URL + 'sprite/'
let current: HTMLAudioElement | null = null
let index: Promise<Record<string, [number, number, number]>> | null = null
const shards = new Map<number, Promise<ArrayBuffer>>()

// which word is loading, for spinners
let loading: number | null = null
const subs = new Set<() => void>()
const setLoading = (id: number | null) => { loading = id; subs.forEach(f => f()) }
export const useAudioLoading = () => useSyncExternalStore(f => (subs.add(f), () => subs.delete(f)), () => loading)

const getIndex = () => (index ??= fetch(base + 'audio.json').then(r => { if (!r.ok) throw new Error('audio index'); return r.json() }))
const getShard = (n: number) => {
  if (!shards.has(n)) shards.set(n, fetch(`${base}audio-${n}.mp3`).then(r => { if (!r.ok) throw new Error('audio shard'); return r.arrayBuffer() }))
  return shards.get(n)!
}

/** Start downloading the shards these words live in, so the first tap plays at once. */
export async function prefetch(ids: number[]) {
  try {
    const idx = await getIndex()
    new Set(ids.map(id => idx[id]?.[0]).filter(n => n !== undefined)).forEach(n => getShard(n).catch(() => shards.delete(n)))
  } catch { index = null }
}

export async function playWord(id: number) {
  try {
    const e = (await getIndex())[id]; if (!e) return
    if (!shards.has(e[0])) setLoading(id)
    const buf = await getShard(e[0])
    current?.pause()
    const url = URL.createObjectURL(new Blob([buf.slice(e[1], e[1] + e[2])], { type: 'audio/mpeg' }))
    current = new Audio(url)
    current.onended = () => URL.revokeObjectURL(url)
    await current.play()
  } catch { index = null; shards.clear() /* retry on next tap */ }
  finally { if (loading === id) setLoading(null) }
}
