// Offline support: precache the shell + data index, cache everything else as it is used.
const VERSION = '__BUILD__' // replaced with a build id by vite.config.ts
// audio shards rarely change, so their cache survives app updates
const STATIC = `static-${VERSION}`, MEDIA = 'media-v1'
const SHELL = ['./', 'index.html', 'manifest.webmanifest', 'data/words.json', 'data/roots.json', 'data/curriculum.json', 'sprite/audio.json', 'fonts/amiri-400.woff2', 'fonts/amiri-700.woff2']
// Precache the shell plus the hashed JS/CSS that index.html references (so the very first visit also works offline).
const precache = async () => {
  const c = await caches.open(STATIC)
  await c.addAll(SHELL)
  const html = await (await fetch('index.html', { cache: 'no-store' })).text()
  const assets = [...html.matchAll(/(?:src|href)="\.?\/?(assets\/[^"]+)"/g)].map(m => m[1])
  await c.addAll(assets)
}
self.addEventListener('install', e => { e.waitUntil(precache().then(() => self.skipWaiting())) })
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== STATIC && k !== MEDIA).map(k => caches.delete(k)))).then(() => self.clients.claim()))
})
const cacheFirst = async (req, name) => {
  const c = await caches.open(name), hit = await c.match(req, { ignoreVary: true })
  if (hit) return hit
  const res = await fetch(req); if (res.ok) c.put(req, res.clone()); return res
}
const staleWhileRevalidate = async (req, name) => {
  const c = await caches.open(name), hit = await c.match(req, { ignoreVary: true })
  const net = fetch(req).then(r => { if (r.ok) c.put(req, r.clone()); return r }).catch(() => hit)
  return hit || net
}
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url)
  if (req.method !== 'GET' || url.origin !== location.origin) return
  const p = url.pathname
  if (req.mode === 'navigate') { e.respondWith(fetch(req).catch(() => caches.match('index.html', { ignoreVary: true }))); return }
  if (/\/(sprite|img|fonts|icons)\//.test(p) || /\/assets\//.test(p)) e.respondWith(cacheFirst(req, /\/sprite\//.test(p) ? MEDIA : STATIC))
  else e.respondWith(staleWhileRevalidate(req, STATIC))
})
