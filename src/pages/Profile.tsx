import { useRef } from 'react'
import { Link } from 'react-router-dom'
import { Meter } from '../components/bits'
import { toast } from '../components/game/Toast'
import { useData } from '../lib/DataContext'
import { ACHIEVEMENTS, DAY, dayKey, knownIds, liveStreak, MAX_BOX, paceOf } from '../lib/game'
import { commit, exportState, importState, resetState, useStore } from '../lib/store'
import { Icon, type IconName } from '../components/Icon'
import { Khatam } from '../components/Ornament'
import { levelInfo } from '../lib/engine'
import RemindersSettings from '../components/RemindersSettings'
import AccountSettings from '../components/AccountSettings'
import { InstallRow } from '../components/InstallGuide'
import { t } from '../lib/i18n'

// iPhones (Safari) can't vibrate from a web page: the Vibration switch shows only where it works
const canVibrate = typeof navigator !== 'undefined' && 'vibrate' in navigator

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
  // one key per day: “T” is Tuesday and Thursday in English, but not in Malayalam
  const dayNames = [t('M (Monday)'), t('T (Tuesday)'), t('W (Wednesday)'), t('T (Thursday)'), t('F (Friday)'), t('S (Saturday)'), t('S (Sunday)')].map(x => x.replace(/ \(.*\)$/, ''))
  const week = days.slice(-7)
  const SEG = [[t('New'), boxes[0], 'var(--sep)'], [t('Weak'), boxes[1], '#F2B84B'], [t('Okay'), boxes[2] + boxes[3], '#6FCF97'], [t('Strong'), boxes[4] + boxes[5], 'var(--tint)']] as const
  const sq = (icon: IconName, color: string) => <span className="sq" style={{ background: color }} aria-hidden><Icon name={icon} /></span>
  const toggle = (label: string, icon: IconName, color: string, on: boolean, set: (v: boolean) => void, note?: string) => (
    <label className="g-row">{sq(icon, color)}<span className="g-label">{label}{note && <span className="small muted block">{note}</span>}</span>
      <input type="checkbox" className="switch" checked={on} onChange={e => set(e.target.checked)} /></label>
  )
  return (
    <div className="profile">
      <h1>{t('Profile')}</h1>
      <div className="card profile-top">
        <Khatam size={60}><b>{lp.level}</b></Khatam>
        <div className="grow"><div className="pt-name">{t('Level {n}', { n: lp.level })} · {t(lp.name)}</div>
          <div className="muted">{t('{n} words · {p}% of the Quran', { n: knownIds(s).length, p: (cov * 100).toFixed(cov < 0.1 ? 1 : 0) })}</div>
          <Meter value={lp.into / lp.need} label={t('Level progress')} /></div>
      </div>

      <h2 className="g-head">{t('This week')} <span className="small muted"><Icon name="flame" className="i-flame" /> {t('{n}-day streak', { n: liveStreak(s) })}{s.streak.freezes ? ` · ${s.streak.freezes > 1 ? t('{n} freezes', { n: s.streak.freezes }) : t('1 freeze')}` : ''}</span></h2>
      <div className="card week-dots" role="img" aria-label={t('Days you reached your goal this week')}>
        {week.map((k, i) => { const xp = s.days[k] ?? 0; return <div key={k}><span>{dayNames[i]}</span><i className={xp >= s.goal ? 'met' : xp ? 'some' : k > today ? 'future' : ''} title={t('{day}: {xp} XP', { day: k, xp })}>{xp >= s.goal && <Icon name="check" />}</i></div> })}
      </div>

      <h2 className="g-head">{t('Awards')} <span className="small muted">{Object.keys(s.achievements).length}/{ACHIEVEMENTS.length}</span></h2>
      <div className="card awards">
        {ACHIEVEMENTS.map(a => { const got = !!s.achievements[a.id]; return <div key={a.id} className={'award' + (got ? ' got' : '')} title={t(a.desc)}>
          <Khatam size={58} tone={got ? 'gold' : 'off'}><Icon name={got ? a.icon : 'lock'} size={22} /></Khatam><span>{t(a.name)}</span></div> })}
      </div>

      {all > 0 && <>
        <h2 className="g-head">{t('Word strength')}</h2>
        <div className="card strength-card">
          <div className="seg-bar" aria-hidden>{SEG.map(([l, n, c]) => n > 0 && <i key={l} style={{ flex: n, background: c }} />)}</div>
          <div className="seg-legend">{SEG.map(([l, n, c]) => <span key={l}><i style={{ background: c }} />{l} {n}</span>)}</div>
          {weakCount > 0 && <Link className="btn wide" to="/practice/weak">{t('Practise your weakest words')}</Link>}
        </div>
      </>}

      <h2 className="g-head">{t('Settings')}</h2>
      <div className="group">
        <label className="g-row">{sq('starFill', '#B08A3E')}<span className="g-label">{t('Daily goal')}</span>
          <select value={s.goal} onChange={e => commit(x => { x.goal = +e.target.value })}>
            <option value={20}>{t('Casual · 20 XP')}</option><option value={50}>{t('Regular · 50 XP')}</option><option value={100}>{t('Serious · 100 XP')}</option><option value={200}>{t('Intense · 200 XP')}</option>
          </select></label>
        <label className="g-row">{sq('chat', '#24306B')}<span className="g-label">{t('Meanings in')}<span className="small muted block">{t('Word meanings and verse translations')}. {t('Lessons can have their own: tap EN / മല at the top of a lesson.')}</span></span>
          <select value={s.settings.lang ?? 'en'} onChange={e => commit(x => { x.settings.lang = e.target.value as 'en' | 'ml' })}>
            <option value="en">English</option><option value="ml">മലയാളം</option>
          </select></label>
        {toggle(t('Sound effects'), 'soundOn', '#1F7A4D', s.settings.sound, v => commit(x => { x.settings.sound = v }))}
        {canVibrate && toggle(t('Vibration'), 'bolt', '#5856D6', s.settings.haptics, v => commit(x => { x.settings.haptics = v }))}
        {toggle(t('Mute all sound'), 'soundOff', '#8E8E93', s.settings.muted, v => commit(x => { x.settings.muted = v }), t('Recitation, effects and listening. For one lesson only, use the headphones button.'))}
      </div>

      <h2 className="g-head">{t('Learning')}</h2>
      <div className="group">
        <div className="g-row">{sq('bolt', '#B08A3E')}<span className="g-label">{t('Your pace: {name}', { name: t(paceOf(s).name) })}<span className="small muted block">{t('About {n} new words a set. It follows how well you remember.', { n: paceOf(s).words })}</span></span></div>
        {s.settings.readsArabic !== false && <Link className="g-row" to="/placement">{sq('medal', '#14915F')}<span className="g-label">{t('Find my level')}<span className="small muted block">{t('Skip words you already know')}</span></span><Icon name="chev" className="chev" /></Link>}
      </div>

      <h2 className="g-head">{t('Reminders')}</h2>
      <RemindersSettings />

      <div className="group">
        <InstallRow sq={sq('download', '#0A84FF')} />
        <button className="g-row" onClick={shareApp}>{sq('heart', '#B4488A')}<span className="g-label">{t('Share Saʿy with friends')}<span className="small muted block">{t('Free. An account is optional.')}</span></span><Icon name="chev" className="chev" /></button>
      </div>

      <h2 className="g-head">{t('Account')}</h2>
      <AccountSettings />

      <h2 className="g-head">{t('Your data')}</h2>
      <div className="group">
        <button className="g-row" onClick={exportState}>{sq('share', '#2F6FE0')}<span className="g-label">{t('Export progress')}</span><Icon name="chev" className="chev" /></button>
        <button className="g-row" onClick={() => file.current?.click()}>{sq('refresh', '#14915F')}<span className="g-label">{t('Import progress')}</span><Icon name="chev" className="chev" /></button>
        <button className="g-row danger" onClick={() => confirm(t('Erase all your progress on this device? This cannot be undone.')) && resetState()}>{sq('alert', '#C9342B')}<span className="g-label">{t('Reset progress')}</span></button>
      </div>
      <p className="small muted g-foot">{t('Without an account, progress is saved in this browser only. Export it to keep a backup or move to another device.')}</p>
      <input ref={file} type="file" accept="application/json,.json" hidden onChange={async e => {
        const f = e.target.files?.[0]; e.target.value = ''
        if (!f) return
        try { await importState(f); toast({ icon: 'check', title: t('Progress imported') }) } catch (err) { toast({ icon: 'alert', title: t('Import failed'), body: (err as Error).message }) }
      }} />

      <div className="group">
        <Link className="g-row" to="/alphabet">{sq('pen', '#E07A2E')}<span className="g-label">{t('Arabic alphabet')}</span><Icon name="chev" className="chev" /></Link>
        <Link className="g-row" to="/credits">{sq('heart', '#E5484D')}<span className="g-label">{t('About & credits')}</span><Icon name="chev" className="chev" /></Link>
      </div>
    </div>
  )
}

const APP_URL = 'https://quran-arabic.pages.dev/'
/** The phone's share sheet (WhatsApp, Telegram…) with the app's link; where there is none, the link is copied. */
async function shareApp() {
  const text = t('Learn the Arabic of the Quran, word by word, with Saʿy.')
  if (navigator.share) {
    try { await navigator.share({ title: 'Saʿy', text, url: APP_URL }) } catch { /* closed the share sheet */ }
    return
  }
  try { await navigator.clipboard.writeText(`${text} ${APP_URL}`); toast({ icon: 'check', title: t('Link copied'), body: APP_URL }) }
  catch { toast({ icon: 'share', title: t('Share this link'), body: APP_URL }, 8000) }
}
