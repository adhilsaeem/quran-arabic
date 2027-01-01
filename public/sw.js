// Offline support: precache the shell + data index, cache everything else as it is used.
const VERSION = '__BUILD__' // replaced with a build id by vite.config.ts
// recitation clips are cached by the app itself (Cache API 'recitation-v1'), which survives updates
const STATIC = `static-${VERSION}`, KEEP = ['recitation-v1']
const SHELL = ['./', 'index.html', 'manifest.webmanifest', 'data/words.json', 'data/roots.json', 'data/curriculum.json', 'data/duas.json', 'fonts/scheherazade-400.woff2', 'fonts/scheherazade-700.woff2', 'data/forms.json']
// Precache the shell plus the hashed JS/CSS that index.html references (so the very first visit also works offline).
const precache = async () => {
  const c = await caches.open(STATIC)
  // Cloudflare Pages answers index.html with a redirect to ./; a redirected response can't serve a page load
  // offline, so store a plain copy instead.
  await Promise.all(SHELL.map(async u => {
    const r = await fetch(u, { cache: 'no-cache' })
    if (!r.ok) throw new Error(`precache ${u}: ${r.status}`)
    await c.put(u, r.redirected ? new Response(await r.blob(), { status: r.status, statusText: r.statusText, headers: r.headers }) : r)
  }))
  const html = await (await fetch('index.html', { cache: 'no-store' })).text()
  const assets = [...html.matchAll(/(?:src|href)="\.?\/?(assets\/[^"]+)"/g)].map(m => m[1])
  await c.addAll(assets)
}
self.addEventListener('install', e => { e.waitUntil(precache().then(() => self.skipWaiting())) })
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== STATIC && !KEEP.includes(k)).map(k => caches.delete(k)))).then(() => self.clients.claim()))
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
  if (/\/(img|fonts|icons|assets)\//.test(p)) e.respondWith(cacheFirst(req, STATIC))
  else e.respondWith(staleWhileRevalidate(req, STATIC))
})

// ---- reminders (Web Push from the push/ Worker)
self.addEventListener('push', e => {
  let m = {}
  try { m = e.data ? e.data.json() : {} } catch { m = { body: e.data && e.data.text() } }
  const base = self.registration.scope
  e.waitUntil(self.registration.showNotification(m.title || 'Quran Arabic', {
    body: m.body || '',
    tag: m.tag || 'reminder',
    icon: base + 'icons/icon-192.png',
    badge: base + 'icons/icon-192.png',
    data: { url: base + (m.url || '') },
  }))
})
self.addEventListener('notificationclick', e => {
  e.notification.close()
  const url = (e.notification.data && e.notification.data.url) || self.registration.scope
  e.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
    const w = wins.find(c => c.url.startsWith(self.registration.scope))
    if (w) { await w.focus(); w.postMessage({ type: 'open', url }); return } // the app moves to the page (src/main.tsx)
    return self.clients.openWindow(url)
  })())
})
