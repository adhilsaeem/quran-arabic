import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Ar } from '../components/bits'
import { useData } from '../lib/DataContext'
import { dayKey } from '../lib/game'
import { useStore } from '../lib/store'
import { Icon, catIcon } from '../components/Icon'

/** Library of prayers, dhikr and daily duas, grouped by when they are said. */
export default function Duas() {
  const d = useData()
  const s = useStore()
  const [q, setQ] = useState('')
  const today = dayKey(Date.now())
  const needle = q.trim().toLowerCase()
  const match = (id: string) => {
    if (!needle) return true
    const x = d.duaById.get(id)!
    return (x.title + ' ' + x.when + ' ' + x.lines.map(l => l.en).join(' ')).toLowerCase().includes(needle)
  }
  return (
    <>
      <h1>Prayers &amp; dhikr</h1>
      <p className="muted">The words said in every salah and through the day, with meaning, transliteration and recitation. Tap a word to hear it.</p>
      <input className="search" type="search" placeholder="Search duas (e.g. sleep, travel, rukūʿ)" value={q} onChange={e => setQ(e.target.value)} aria-label="Search duas" />
      {d.cats.map(c => {
        const list = d.duas.filter(x => x.cat === c.id && match(x.id))
        if (!list.length) return null
        return (
          <section key={c.id} className="dua-cat">
            <h2><span className="cat-icon"><Icon name={catIcon(c.id)} /></span> {c.title}</h2>
            <ul className="dua-list">
              {list.map(x => {
                const first = x.lines[0].w.slice(0, 4).map(id => d.byId.get(id)?.form).join(' ')
                return (
                  <li key={x.id}><Link to={`/dua/${x.id}`} className="dua-item">
                    <span className="dua-item-text"><b>{x.title}</b><span className="small muted">{x.when}</span></span>
                    <Ar className="dua-item-ar">{first}{x.lines.length > 1 || x.lines[0].w.length > 4 ? ' …' : ''}</Ar>
                    {s.dhikr[x.id] === today && <span className="done-today" title="Recited today" aria-label="Recited today"><Icon name="check" /></span>}
                  </Link></li>
                )
              })}
            </ul>
          </section>
        )
      })}
    </>
  )
}
