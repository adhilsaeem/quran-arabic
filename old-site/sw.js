// The app moved to https://saay-app.github.io/. This replaces the old app's service worker: it clears the old
// caches, removes itself and reloads open pages, which then show the forwarding page (index.html).
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) await caches.delete(k)
    await self.registration.unregister()
    for (const c of await self.clients.matchAll({ type: 'window' })) c.navigate(c.url)
  })())
})
