import { useEffect, useState } from 'react'
import { Navigate, NavLink, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { Spinner } from './components/bits'
import Toasts from './components/game/Toast'
import { lang as curLang, isLessonPath, langFor, loadAll, setLang } from './lib/data'
import { setLessonQuiet } from './lib/audio'
import { buildData, DataCtx, syncCourse, type Data } from './lib/DataContext'
import { commit, commitWith, getState, useStore } from './lib/store'
import { useTheme } from './lib/theme'
import Adhkar from './pages/Adhkar'
import Alphabet from './pages/Alphabet'
import Credits from './pages/Credits'
import Home from './pages/Home'
import Onboarding from './pages/Onboarding'
import Placement from './pages/Placement'
import Profile from './pages/Profile'
import RootPage from './pages/RootPage'
import Play from './pages/Play'
import Run from './pages/Run'
import Words from './pages/Words'
import { Icon } from './components/Icon'
import { hideSplash } from './lib/splash'
import { t } from './lib/i18n'

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => { scrollTo(0, 0) }, [pathname])
  return null
}

/** iOS-style back: a chevron with the name of the screen it goes back to. */
function BackLink({ pathname }: { pathname: string }) {
  const nav = useNavigate()
  const fromWords = pathname.startsWith('/root/')
  const label = fromWords ? t('Words') : t('Home')
  const go = () => { if (fromWords && history.state?.idx > 0) nav(-1); else nav(fromWords ? '/words' : '/') }
  return <button className="back-link" onClick={go} aria-label={t('Back to {label}', { label })}><Icon name="chevL" size={24} />{label}</button>
}

export default function App() {
  const [data, setData] = useState<Data | null>(null)
  const [err, setErr] = useState(false)
  const [tries, setTries] = useState(0)
  const theme = useTheme()
  // meanings in English or Malayalam: the screens redraw once Malayalam has loaded
  // (a lesson can have its own language: settings.lessonLang, the EN / മല button in the lesson)
  const { pathname } = useLocation()
  const want = langFor(pathname, useStore().settings)
  const [langKey, setLangKey] = useState(curLang())
  useEffect(() => { document.documentElement.lang = langKey === 'ml' ? 'ml' : 'en'; document.documentElement.dataset.lang = langKey }, [langKey])
  useEffect(() => { let on = true; setLang(want).then(() => on && setLangKey(want), () => on && setLangKey(curLang())); return () => { on = false } }, [want])
  // audio switched off in a lesson comes back on once the lesson is left (not when its language is switched)
  const inLesson = isLessonPath(pathname)
  useEffect(() => { if (!inLesson) setLessonQuiet(false) }, [inLesson])
  const focus = /^\/(lesson|practice|test|welcome|play|placement)\b/.test(pathname)
  const home = pathname === '/'

  useEffect(() => {
    setErr(false)
    Promise.all([loadAll(), setLang(langFor(location.hash.slice(1) || '/', getState().settings)).catch(() => {})]).then(([[w, r, u, dd, f]]) => {
      const data = buildData(w, r, u, dd, f)
      // progress from the older two-course layout is matched to the one course, once
      if (getState().course < 2) commitWith(st => syncCourse(data, st))
      setData(data)
    }, () => setErr(true))
  }, [tries])
  useEffect(() => { if (data || err) hideSplash() }, [data, err])

  return (
    <>
      <ScrollToTop />
      {!focus && <header className={'top' + (home ? ' home-bar' : '')}>
        {!home && <BackLink pathname={pathname} />}
        <nav className="top-nav" aria-label={t('Main')}>
          {home && <NavLink to="/words" className="icon-btn tint" aria-label={t('Search words')}><Icon name="search" size={22} /></NavLink>}
          <button className="icon-btn tint" onClick={() => commit(s => { s.settings.theme = theme === 'dark' ? 'light' : 'dark' })} aria-label={theme === 'dark' ? t('Switch to light mode') : t('Switch to dark mode')} title={theme === 'dark' ? t('Light mode') : t('Dark mode')}><Icon name={theme === 'dark' ? 'sun' : 'moon'} size={22} /></button>
          {home && <NavLink to="/me" className="avatar" aria-label={t('Profile')}><Icon name="user" size={20} /></NavLink>}
        </nav>
      </header>}
      <main className={focus ? 'focus' : ''}>
        {err ? <div className="center-page"><h1>{t("Couldn't load the course")}</h1><p className="muted">{t('Check your connection and try again.')}</p><button className="btn primary" onClick={() => setTries(n => n + 1)}>{t('Retry')}</button></div>
          : !data ? <div className="center-page"><Spinner label={t('Loading the course…')} /></div> : (
            <DataCtx.Provider value={data} key={langKey}>
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/welcome" element={<Onboarding />} />
                <Route path="/play" element={<Play />} />
                <Route path="/placement" element={<Placement />} />
                <Route path="/lesson/:id" element={<Navigate to="/play" replace />} />
                <Route path="/practice/:id" element={<Run />} />
                <Route path="/test/:id" element={<Navigate to="/play" replace />} />
                <Route path="/duas" element={<Navigate to="/" replace />} />
                <Route path="/dua/:id" element={<Navigate to="/" replace />} />
                <Route path="/review" element={<Navigate to="/" replace />} />
                <Route path="/words" element={<Words />} />
                <Route path="/root/:root" element={<RootPage />} />
                <Route path="/alphabet" element={<Alphabet />} />
                <Route path="/adhkar/:time" element={<Adhkar />} />
                <Route path="/me" element={<Profile />} />
                <Route path="/credits" element={<Credits />} />
                <Route path="*" element={<Home />} />
              </Routes>
            </DataCtx.Provider>
          )}
      </main>
      <Toasts />
    </>
  )
}
