import { useEffect, useState } from 'react'
import { Link, Navigate, NavLink, Route, Routes, useLocation } from 'react-router-dom'
import { Spinner } from './components/bits'
import Toasts from './components/game/Toast'
import { GoalRing, LevelBadge, StreakFlame } from './components/game/Widgets'
import { loadAll } from './lib/data'
import { buildData, DataCtx, syncCourse, type Data } from './lib/DataContext'
import { commit, commitWith, getState, useStore } from './lib/store'
import { stopAudio } from './lib/audio'
import DuaPage from './pages/DuaPage'
import Duas from './pages/Duas'
import Alphabet from './pages/Alphabet'
import Credits from './pages/Credits'
import Home from './pages/Home'
import Onboarding from './pages/Onboarding'
import Profile from './pages/Profile'
import RootPage from './pages/RootPage'
import Run from './pages/Run'
import Words from './pages/Words'
import { Icon } from './components/Icon'
import { hideSplash } from './lib/splash'

const TabIcon = ({ d }: { d: string }) => <svg className="ico" viewBox="0 0 24 24" width="24" height="24" aria-hidden><path fill="currentColor" d={d} /></svg>
const ICONS = {
  learn: 'M12 3 1 9l11 6 9-4.9V17h2V9L12 3zm-7 9.2v4L12 20l7-3.8v-4L12 16l-7-3.8z',
  duas: 'M12 3a9 9 0 1 0 9 9c0-.5 0-1-.1-1.4A5.5 5.5 0 0 1 12.4 3.1L12 3z',
  words: 'M4 6H2v14a2 2 0 0 0 2 2h14v-2H4V6zm16-4H8a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2zm-1 9H9V9h10v2zm-4 4H9v-2h6v2zm4-8H9V5h10v2z',
  me: 'M12 12a5 5 0 1 0 0-10 5 5 0 0 0 0 10zm0 2c-3.3 0-10 1.7-10 5v3h20v-3c0-3.3-6.7-5-10-5z',
}

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => { scrollTo(0, 0) }, [pathname])
  return null
}

export default function App() {
  const [data, setData] = useState<Data | null>(null)
  const [err, setErr] = useState(false)
  const [tries, setTries] = useState(0)
  const s = useStore()
  const { pathname } = useLocation()
  const focus = /^\/(lesson|practice|test|welcome)\b/.test(pathname)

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
        <Link to="/" className="brand" aria-label="Quran Arabic home"><img className="brand-logo" src={`${import.meta.env.BASE_URL}icons/icon.svg`} alt="" width={32} height={32} /><span className="brand-en">Quran Arabic</span></Link>
        <div className="top-stats"><StreakFlame s={s} /><GoalRing s={s} /><LevelBadge s={s} />
          <button className="icon-btn" onClick={() => { const m = !s.settings.muted; commit(x => { x.settings.muted = m }); if (m) stopAudio() }} aria-pressed={s.settings.muted} aria-label={s.settings.muted ? 'Turn sound on' : 'Mute'} title={s.settings.muted ? 'Sound off' : 'Sound on'}><Icon name={s.settings.muted ? 'soundOff' : 'soundOn'} size={22} /></button>
        </div>
        <nav className="tabs" aria-label="Main">
          <NavLink to="/" end><TabIcon d={ICONS.learn} /><span>Learn</span></NavLink>
          <NavLink to="/duas" className={({ isActive }) => isActive || pathname.startsWith('/dua/') ? 'active' : ''}><TabIcon d={ICONS.duas} /><span>Duas</span></NavLink>
          <NavLink to="/words"><TabIcon d={ICONS.words} /><span>Words</span></NavLink>
          <NavLink to="/me"><TabIcon d={ICONS.me} /><span>Profile</span></NavLink>
        </nav>
      </header>}
      <main className={focus ? 'focus' : ''}>
        {err ? <div className="center-page"><h1>Couldn't load the course</h1><p className="muted">Check your connection and try again.</p><button className="btn primary" onClick={() => setTries(t => t + 1)}>Retry</button></div>
          : !data ? <div className="center-page"><Spinner label="Loading the course…" /></div> : (
            <DataCtx.Provider value={data}>
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/welcome" element={<Onboarding />} />
                <Route path="/lesson/:id" element={<Run mode="lesson" />} />
                <Route path="/practice/:id" element={<Run mode="practice" />} />
                <Route path="/test/:id" element={<Run mode="test" />} />
                <Route path="/duas" element={<Duas />} />
                <Route path="/dua/:id" element={<DuaPage />} />
                <Route path="/review" element={<Navigate to="/" replace />} />
                <Route path="/words" element={<Words />} />
                <Route path="/root/:root" element={<RootPage />} />
                <Route path="/alphabet" element={<Alphabet />} />
                <Route path="/me" element={<Profile />} />
                <Route path="/credits" element={<Credits />} />
                <Route path="*" element={<Home />} />
              </Routes>
            </DataCtx.Provider>
          )}
      </main>
      {!focus && <footer className="foot">Quran words, prayers &amp; dhikr · <Link to="/alphabet">Alphabet</Link> · <Link to="/credits">About &amp; credits</Link></footer>}
      <Toasts />
    </>
  )
}
