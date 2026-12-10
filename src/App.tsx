import { createContext, useContext, useEffect, useState } from 'react'
import { Link, NavLink, Route, Routes } from 'react-router-dom'
import { loadAll, type Root, type Unit, type Word } from './lib/data'
import Home from './pages/Home'
import LessonPage from './pages/Lesson'
import Review from './pages/Review'
import Words from './pages/Words'
import RootPage from './pages/RootPage'
import Alphabet from './pages/Alphabet'
import Credits from './pages/Credits'

interface Data { words: Word[]; byId: Map<number, Word>; roots: Root[]; units: Unit[] }
const Ctx = createContext<Data>(null!)
export const useData = () => useContext(Ctx)

export default function App() {
  const [data, setData] = useState<Data | null>(null)
  useEffect(() => { loadAll().then(([words, roots, units]) => setData({ words, roots, units, byId: new Map(words.map(w => [w.id, w])) })) }, [])
  return (
    <>
      <header className="top">
        <Link to="/" className="brand"><span lang="ar" className="ar">قُرْآن</span> Quran Arabic</Link>
        <nav>
          <NavLink to="/" end><span className="ico" aria-hidden>🏠</span><span>Learn</span></NavLink>
          <NavLink to="/alphabet"><span className="ico" aria-hidden>🔤</span><span>Alphabet</span></NavLink>
          <NavLink to="/review"><span className="ico" aria-hidden>🔁</span><span>Review</span></NavLink>
          <NavLink to="/words"><span className="ico" aria-hidden>📚</span><span>Words</span></NavLink>
        </nav>
      </header>
      <main>
        {!data ? <p className="muted">Loading the Quran's words…</p> : (
          <Ctx.Provider value={data}>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/lesson/:id" element={<LessonPage />} />
              <Route path="/review" element={<Review />} />
              <Route path="/words" element={<Words />} />
              <Route path="/root/:root" element={<RootPage />} />
              <Route path="/alphabet" element={<Alphabet />} />
              <Route path="/credits" element={<Credits />} />
            </Routes>
          </Ctx.Provider>
        )}
      </main>
      <footer className="foot">Built from the Quran's own words · <Link to="/credits">About &amp; credits</Link></footer>
    </>
  )
}
