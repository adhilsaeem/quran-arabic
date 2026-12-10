// Word clips live in a few shard files (sprite/audio-N.mp3) indexed by sprite/audio.json: id -> [shard, offset, length].
// A shard is downloaded the first time one of its words is played, then kept in memory.
const base = import.meta.env.BASE_URL + 'sprite/'
let current: HTMLAudioElement | null = null
let index: Promise<Record<string, [number, number, number]>> | null = null
const shards = new Map<number, Promise<ArrayBuffer>>()

export async function playWord(id: number) {
  try {
    index ??= fetch(base + 'audio.json').then(r => r.json())
    const e = (await index)[id]; if (!e) return
    if (!shards.has(e[0])) shards.set(e[0], fetch(`${base}audio-${e[0]}.mp3`).then(r => r.arrayBuffer()))
    const buf = await shards.get(e[0])!
    current?.pause()
    current = new Audio(URL.createObjectURL(new Blob([buf.slice(e[1], e[1] + e[2])], { type: 'audio/mpeg' })))
    await current.play()
  } catch { index = null; shards.clear() /* retry on next tap */ }
}
