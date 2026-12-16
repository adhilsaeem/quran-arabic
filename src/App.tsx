import { useEffect, useState } from 'react'
import { Link, Navigate, NavLink, Route, Routes, useLocation } from 'react-router-dom'
import { Spinner } from './components/bits'
import Toasts from './components/game/Toast'
import { loadAll } from './lib/data'
import { buildData, DataCtx, syncCourse, type Data } from './lib/DataContext'
import { commit, commitWith, getState } from './lib/store'
import { useTheme } from './lib/theme'
import Adhkar from './pages/Adhkar'
import Alphabet from './pages/Alphabet'
import Credits from './pages/Credits'
import Home from './pages/Home'
import Onboarding from './pages/Onboarding'
import Profile from './pages/Profile'
import RootPage from './pages/RootPage'
import Play from './pages/Play'
import Run from './pages/Run'
import Words from './pages/Words'
import { Icon } from './components/Icon'
import { hideSplash } from './lib/splash'

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => { scrollTo(0, 0) }, [pathname])
  return null
}

export default function App() {
  const [data, setData] = useState<Data | null>(null)
  const [err, setErr] = useState(false)
  const [tries, setTries] = useState(0)
  const theme = useTheme()
  const { pathname } = useLocation()
  const focus = /^\/(lesson|practice|test|welcome|play)\b/.test(pathname)

  useEffect(() => {
    setErr(false)
    loadAll().then(([w, r, u, dd]) => {
      const data = buildData(w, r, u, dd)
      // progress from the older two-course layout is matched to the one course, once
      if (getState().course < 2) commitWith(st => syncCourse(data, st))
      setData(data)
    }, () => setErr(true))
  }, [tries])
  useEffect(() => { if (data || err) hideSplash() }, [data, err])

  return (
    <>
      <ScrollToTop />
      {!focus && <header className="top">
        {pathname !== '/' && <Link to="/" className="icon-btn top-back" aria-label="Back to home"><Icon name="back" size={22} /></Link>}
        <Link to="/" className="brand" aria-label="Quran Arabic home"><img className="brand-logo" src={`${import.meta.env.BASE_URL}icons/icon.svg`} alt="" width={32} height={32} /><span className="brand-en">Quran Arabic</span></Link>
        <nav className="top-nav" aria-label="Main">
          <NavLink to="/words" className="icon-btn top-search" aria-label="Search words"><Icon name="search" size={22} /></NavLink>
          <button className="icon-btn" onClick={() => commit(s => { s.settings.theme = theme === 'dark' ? 'light' : 'dark' })} aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'} title={theme === 'dark' ? 'Light mode' : 'Dark mode'}><Icon name={theme === 'dark' ? 'sun' : 'moon'} size={21} /></button>
          <NavLink to="/me" className="avatar" aria-label="Profile"><Icon name="user" size={20} /></NavLink>
        </nav>
      </header>}
      <main className={focus ? 'focus' : ''}>
        {err ? <div className="center-page"><h1>Couldn't load the course</h1><p className="muted">Check your connection and try again.</p><button className="btn primary" onClick={() => setTries(t => t + 1)}>Retry</button></div>
          : !data ? <div className="center-page"><Spinner label="Loading the course…" /></div> : (
            <DataCtx.Provider value={data}>
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/welcome" element={<Onboarding />} />
                <Route path="/play" element={<Play />} />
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
