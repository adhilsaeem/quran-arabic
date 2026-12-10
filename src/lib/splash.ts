/** The launch screen in index.html (logo + name). It stays up at least briefly so it never just flashes, then fades out. */
export function hideSplash() {
  const el = document.getElementById('splash')
  if (!el || el.classList.contains('out')) return
  const shown = Date.now() - ((window as { __splashAt?: number }).__splashAt ?? 0)
  const standalone = matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone
  const min = standalone ? 1100 : 500
  setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 400) }, Math.max(0, min - shown))
}
