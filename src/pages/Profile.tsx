import { useRef } from 'react'
import { Link } from 'react-router-dom'
import { Meter } from '../components/bits'
import { toast } from '../components/game/Toast'
import { useData } from '../lib/DataContext'
import { ACHIEVEMENTS, DAY, dayKey, knownIds, liveStreak, MAX_BOX } from '../lib/game'
import { commit, exportState, importState, resetState, useStore } from '../lib/store'
import { Icon, type IconName } from '../components/Icon'
import { Khatam } from '../components/Ornament'
import { levelInfo } from '../lib/engine'
import RemindersSettings from '../components/RemindersSettings'

export default function Profile() {
  const d = useData()
  const s = useStore()
  const file = useRef<HTMLInputElement>(null)
  const lp = levelInfo(s)
  const cov = d.cov(s)
  const now = Date.now()
  // 5 weeks ending this week, Monday first
  const end = new Date(now); end.setDate(end.getDate() + ((7 - end.getDay()) % 7))
  const days = Array.from({ length: 35 }, (_, i) => dayKey(end.getTime() - (34 - i) * DAY))
  const today = dayKey(now)
  const all = Object.keys(s.cards).length
  const boxes = Array.from({ length: MAX_BOX + 1 }, (_, b) => Object.values(s.cards).filter(c => c.box === b).length)
  const weakCount = boxes[0] + boxes[1]
  const dayNames = ['M', 'T', 'W', 'T', 'F', 'S', 'S']
  const week = days.slice(-7)
  const SEG = [['New', boxes[0], 'var(--sep)'], ['Weak', boxes[1], '#F2B84B'], ['Okay', boxes[2] + boxes[3], '#6FCF97'], ['Strong', boxes[4] + boxes[5], 'var(--tint)']] as const
  const sq = (icon: IconName, color: string) => <span className="sq" style={{ background: color }} aria-hidden><Icon name={icon} /></span>
  const toggle = (label: string, icon: IconName, color: string, on: boolean, set: (v: boolean) => void, note?: string) => (
    <label className="g-row">{sq(icon, color)}<span className="g-label">{label}{note && <span className="small muted block">{note}</span>}</span>
      <input type="checkbox" className="switch" checked={on} onChange={e => set(e.target.checked)} /></label>
  )
  return (
    <div className="profile">
      <h1>Profile</h1>
      <div className="card profile-top">
        <Khatam size={60}><b>{lp.level}</b></Khatam>
        <div className="grow"><div className="pt-name">Level {lp.level} · {lp.name}</div>
          <div className="muted">{knownIds(s).length} words · {(cov * 100).toFixed(cov < 0.1 ? 1 : 0)}% of the Quran</div>
          <Meter value={lp.into / lp.need} label="Level progress" /></div>
      </div>

      <h2 className="g-head">This week <span className="small muted"><Icon name="flame" className="i-flame" /> {liveStreak(s)}-day streak{s.streak.freezes ? ` · ${s.streak.freezes} freeze${s.streak.freezes > 1 ? 's' : ''}` : ''}</span></h2>
      <div className="card week-dots" role="img" aria-label="Days you reached your goal this week">
        {week.map((k, i) => { const xp = s.days[k] ?? 0; return <div key={k}><span>{dayNames[i]}</span><i className={xp >= s.goal ? 'met' : xp ? 'some' : k > today ? 'future' : ''} title={`${k}: ${xp} XP`}>{xp >= s.goal && <Icon name="check" />}</i></div> })}
      </div>

      <h2 className="g-head">Awards <span className="small muted">{Object.keys(s.achievements).length}/{ACHIEVEMENTS.length}</span></h2>
      <div className="card awards">
        {ACHIEVEMENTS.map(a => { const got = !!s.achievements[a.id]; return <div key={a.id} className={'award' + (got ? ' got' : '')} title={a.desc}>
          <Khatam size={58} tone={got ? 'gold' : 'off'}><Icon name={got ? a.icon : 'lock'} size={22} /></Khatam><span>{a.name}</span></div> })}
      </div>

      {all > 0 && <>
        <h2 className="g-head">Word strength</h2>
        <div className="card strength-card">
          <div className="seg-bar" aria-hidden>{SEG.map(([l, n, c]) => n > 0 && <i key={l} style={{ flex: n, background: c }} />)}</div>
          <div className="seg-legend">{SEG.map(([l, n, c]) => <span key={l}><i style={{ background: c }} />{l} {n}</span>)}</div>
          {weakCount > 0 && <Link className="btn wide" to="/practice/weak">Practise your weakest words</Link>}
        </div>
      </>}

      <h2 className="g-head">Settings</h2>
      <div className="group">
        <label className="g-row">{sq('starFill', '#B08A3E')}<span className="g-label">Daily goal</span>
          <select value={s.goal} onChange={e => commit(x => { x.goal = +e.target.value })}>
            <option value={20}>Casual · 20 XP</option><option value={50}>Regular · 50 XP</option><option value={100}>Serious · 100 XP</option><option value={200}>Intense · 200 XP</option>
          </select></label>
        <label className="g-row">{sq('chat', '#24306B')}<span className="g-label">Meanings in<span className="small muted block">Word meanings and verse translations</span></span>
          <select value={s.settings.lang ?? 'en'} onChange={e => commit(x => { x.settings.lang = e.target.value as 'en' | 'ml' })}>
            <option value="en">English</option><option value="ml">മലയാളം (Malayalam)</option>
          </select></label>
        {toggle('Sound effects', 'soundOn', '#1F7A4D', s.settings.sound, v => commit(x => { x.settings.sound = v }))}
        {toggle('Vibration', 'bolt', '#5856D6', s.settings.haptics, v => commit(x => { x.settings.haptics = v }))}
        {toggle('Mute all sound', 'soundOff', '#8E8E93', s.settings.muted, v => commit(x => { x.settings.muted = v }), 'Recitation, effects and listening. For one lesson only, use the headphones button.')}
        {toggle('Dark mode', 'moon', '#3A3A3C', s.settings.theme === 'dark', v => commit(x => { x.settings.theme = v ? 'dark' : 'light' }))}
        {toggle('Letters course first', 'pen', '#2F6FE0', s.settings.readsArabic === false, v => commit(x => { x.settings.readsArabic = !v }))}
      </div>

      <h2 className="g-head">Reminders</h2>
      <RemindersSettings />

      <h2 className="g-head">Your data</h2>
      <div className="group">
        <button className="g-row" onClick={exportState}>{sq('share', '#2F6FE0')}<span className="g-label">Export progress</span><Icon name="chev" className="chev" /></button>
        <button className="g-row" onClick={() => file.current?.click()}>{sq('refresh', '#14915F')}<span className="g-label">Import progress</span><Icon name="chev" className="chev" /></button>
        <button className="g-row danger" onClick={() => confirm('Erase all your progress on this device? This cannot be undone.') && resetState()}>{sq('alert', '#C9342B')}<span className="g-label">Reset progress</span></button>
      </div>
      <p className="small muted g-foot">Progress is saved in this browser only. Export it to keep a backup or move to another device.</p>
      <input ref={file} type="file" accept="application/json,.json" hidden onChange={async e => {
        const f = e.target.files?.[0]; e.target.value = ''
        if (!f) return
        try { await importState(f); toast({ icon: 'check', title: 'Progress imported' }) } catch (err) { toast({ icon: 'alert', title: 'Import failed', body: (err as Error).message }) }
      }} />

      <div className="group">
        <Link className="g-row" to="/alphabet">{sq('pen', '#E07A2E')}<span className="g-label">Arabic alphabet</span><Icon name="chev" className="chev" /></Link>
        <Link className="g-row" to="/credits">{sq('heart', '#E5484D')}<span className="g-label">About &amp; credits</span><Icon name="chev" className="chev" /></Link>
      </div>
    </div>
  )
}
