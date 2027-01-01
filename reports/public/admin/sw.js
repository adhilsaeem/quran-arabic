// Saʿy admin: shows report alerts pushed by the reports Worker and opens the admin page when one is tapped.
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()))
self.addEventListener('push', e => {
  let m = {}
  try { m = e.data ? e.data.json() : {} } catch { m = { body: e.data && e.data.text() } }
  e.waitUntil(self.registration.showNotification(m.title || 'New report', {
    body: m.body || '', tag: m.tag || 'report', icon: 'icon.svg', badge: 'icon.svg', data: { url: self.registration.scope + (m.url || '') },
  }))
})
self.addEventListener('notificationclick', e => {
  e.notification.close()
  const url = (e.notification.data && e.notification.data.url) || self.registration.scope
  e.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
    const w = wins.find(c => c.url.startsWith(self.registration.scope))
    if (w) { await w.focus(); w.postMessage({ type: 'open', url }); return }
    return self.clients.openWindow(url)
  })())
})
