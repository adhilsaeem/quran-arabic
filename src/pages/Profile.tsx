import { useRef } from 'react'
import { Link } from 'react-router-dom'
import { Meter } from '../components/bits'
import { toast } from '../components/game/Toast'
import { useData } from '../lib/DataContext'
import { ACHIEVEMENTS, DAY, dayKey, knownIds, levelProgress, liveStreak, MAX_BOX } from '../lib/game'
import { commit, exportState, importState, resetState, useStore } from '../lib/store'
import { Icon } from '../components/Icon'

export default function Profile() {
  const d = useData()
  const s = useStore()
  const file = useRef<HTMLInputElement>(null)
  const lp = levelProgress(s.xp)
  const cov = d.cov(s)
  const now = Date.now()
  // 5 weeks ending this week, Monday first
  const end = new Date(now); end.setDate(end.getDate() + ((7 - end.getDay()) % 7))
  const days = Array.from({ length: 35 }, (_, i) => dayKey(end.getTime() - (34 - i) * DAY))
  const today = dayKey(now)
  const all = Object.keys(s.cards).length
  const boxes = Array.from({ length: MAX_BOX + 1 }, (_, b) => Object.values(s.cards).filter(c => c.box === b).length)
  const weakCount = boxes[0] + boxes[1]
  const acc = s.stats.answered ? Math.round((100 * s.stats.correct) / s.stats.answered) : 0
  return (
    <>
      <h1>Your progress</h1>
      <div className="profile-top card">
        <div className="lv-big">Lv {lp.level}</div>
        <div className="grow"><b>{s.xp.toLocaleString()} XP</b><Meter value={lp.into / lp.need} label="Level progress" /><span className="small muted">{lp.need - lp.into} XP to level {lp.level + 1}</span></div>
      </div>
      <div className="stat-grid">
        <div className="stat"><b><Icon name="flame" className="i-flame" /> {liveStreak(s)}</b><span>day streak</span></div>
        <div className="stat"><b>{s.streak.best}</b><span>best streak</span></div>
        <div className="stat"><b><Icon name="snow" className="i-snow" /> {s.streak.freezes}</b><span>streak freezes</span></div>
        <div className="stat"><b>{knownIds(s).length}</b><span>words learned</span></div>
        <div className="stat"><b>{(cov * 100).toFixed(1)}%</b><span>of the Quran</span></div>
        <div className="stat"><b>{acc}%</b><span>accuracy</span></div>
      </div>
      <p className="small muted">You earn a streak freeze every 7 days in a row (up to 2). A freeze saves your streak if you miss a day.</p>

      {all > 0 && <>
        <h2>Word strength</h2>
        <p className="small muted">Words come back inside your lessons just before you'd forget them. Each right answer makes a word stronger.</p>
        <div className="boxes">{boxes.map((n, b) => <div key={b} className="box-col"><div className="box-bar" style={{ height: `${Math.max(4, (n / all) * 120)}px` }} /><b>{n}</b><span className="small muted">{['new', 'weak', 'okay', 'good', 'strong', 'mastered'][b]}</span></div>)}</div>
        {weakCount > 0 && <Link className="btn wide" to="/practice/weak">Practise your weakest words</Link>}
      </>}

      <h2>Last 5 weeks</h2>
      <div className="calendar" role="img" aria-label="Days you reached your goal in the last 5 weeks">
        {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((x, i) => <span key={'h' + i} className="cal-h">{x}</span>)}
        {days.map(k => { const xp = s.days[k] ?? 0; return <span key={k} className={'cal-d' + (xp >= s.goal ? ' met' : xp ? ' some' : '') + (k === today ? ' today' : '') + (k > today ? ' future' : '')} title={`${k}: ${xp} XP`} /> })}
      </div>

      <h2>Achievements <span className="small muted">{Object.keys(s.achievements).length}/{ACHIEVEMENTS.length}</span></h2>
      <div className="ach-grid">
        {ACHIEVEMENTS.map(a => <div key={a.id} className={'ach' + (s.achievements[a.id] ? ' got' : '')}><span className="ach-icon" aria-hidden><Icon name={s.achievements[a.id] ? a.icon : 'lock'} /></span><b>{a.name}</b><span className="small">{a.desc}</span></div>)}
      </div>

      <h2>Settings</h2>
      <div className="settings card">
        <label className="set-row"><span>Daily goal</span>
          <select value={s.goal} onChange={e => commit(x => { x.goal = +e.target.value })}>
            <option value={20}>Casual · 20 XP</option><option value={50}>Regular · 50 XP</option><option value={100}>Serious · 100 XP</option><option value={200}>Intense · 200 XP</option>
          </select></label>
        <label className="set-row"><span>Mute all sound<span className="small muted block">Recitation, effects and listening exercises. To skip only the recitation for one lesson, use the headphones button in the lesson.</span></span><input type="checkbox" checked={s.settings.muted} onChange={e => commit(x => { x.settings.muted = e.target.checked })} /></label>
        <label className="set-row"><span>Sound effects</span><input type="checkbox" checked={s.settings.sound} onChange={e => commit(x => { x.settings.sound = e.target.checked })} /></label>
        <label className="set-row"><span>Vibration</span><input type="checkbox" checked={s.settings.haptics} onChange={e => commit(x => { x.settings.haptics = e.target.checked })} /></label>
        <label className="set-row"><span>Show the letters course first</span><input type="checkbox" checked={s.settings.readsArabic === false} onChange={e => commit(x => { x.settings.readsArabic = !e.target.checked })} /></label>
      </div>

      <h2>Your data</h2>
      <p className="small muted">Progress is saved in this browser only. Export it to keep a backup or move to another device.</p>
      <div className="row">
        <button className="btn" onClick={exportState}>Export progress</button>
        <button className="btn" onClick={() => file.current?.click()}>Import progress</button>
        <input ref={file} type="file" accept="application/json,.json" hidden onChange={async e => {
          const f = e.target.files?.[0]; e.target.value = ''
          if (!f) return
          try { await importState(f); toast({ icon: 'check', title: 'Progress imported' }) } catch (err) { toast({ icon: 'alert', title: 'Import failed', body: (err as Error).message }) }
        }} />
        <button className="btn danger-outline" onClick={() => confirm('Erase all your progress on this device? This cannot be undone.') && resetState()}>Reset progress</button>
      </div>
      <p className="small"><Link to="/alphabet">Arabic alphabet chart</Link> · <Link to="/credits">About &amp; credits</Link></p>
    </>
  )
}
