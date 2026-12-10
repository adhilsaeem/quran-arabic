// Packs clips (dir given as argv[2], files <id>.mp3) into shards sprite/audio-N.mp3 (800 word ids each; ids are ordered by frequency)
// plus sprite/audio.json {id: [shard, offset, length]}, so the app ships as few files as possible.
import fs from 'node:fs'
const dir = process.argv[2], PER = 800
const ids = fs.readdirSync(dir).filter(f => /^\d+\.mp3$/.test(f)).map(f => parseInt(f)).sort((a, b) => a - b)
fs.rmSync('public/sprite', { recursive: true, force: true }); fs.mkdirSync('public/sprite', { recursive: true })
const shards = {}, idx = {}
for (const id of ids) {
  const n = Math.floor((id - 1) / PER), b = fs.readFileSync(`${dir}/${id}.mp3`)
  const s = (shards[n] ??= { parts: [], off: 0 })
  idx[id] = [n, s.off, b.length]; s.off += b.length; s.parts.push(b)
}
for (const [n, s] of Object.entries(shards)) fs.writeFileSync(`public/sprite/audio-${n}.mp3`, Buffer.concat(s.parts))
fs.writeFileSync('public/sprite/audio.json', JSON.stringify(idx))
console.log('packed', ids.length, 'clips into', Object.keys(shards).length, 'shards')
