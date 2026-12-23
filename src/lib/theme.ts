// Night (dark) by default for new users; Parchment (light) from Profile. index.html applies the saved theme before
// the app loads (no flash); this keeps <html data-theme> and the browser bar colour in step after that.
import { useEffect } from 'react'
import { useStore } from './store'

export type Theme = 'light' | 'dark'
const BAR: Record<Theme, string> = { light: '#F4EEDF', dark: '#0E1530' }

export function applyTheme(t: Theme) {
  document.documentElement.dataset.theme = t
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', BAR[t])
}

export function useTheme() {
  const t = useStore().settings.theme
  useEffect(() => { applyTheme(t) }, [t])
  return t
}
