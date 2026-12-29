import { useEffect, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { Ar, Trans } from '../components/bits'
import { Rings } from '../components/game/Widgets'
import { Icon } from '../components/Icon'
import { Girih, StarIcon } from '../components/Ornament'
import { VerseText } from '../components/WordSheet'
import { Wordmark } from '../components/Wordmark'
import { gloss } from '../lib/data'
import { useData } from '../lib/DataContext'
import { levelInfo, nextSteps, verseOfDay } from '../lib/engine'
import { grammarById } from '../lib/grammar'
import { dayKey, dueIds, liveStreak, todayXp } from '../lib/game'
import { useStore } from '../lib/store'

const pct = (x: number) => (x * 100).toFixed(x > 0 && x < 0.1 ? 1 : 0)

/** the Hijri date (Umm al-Qurā), or '' where the browser has no Islamic calendar */
function hijri(t: Date) {
  try {
    const s = new Intl.DateTimeFormat('en-GB-u-ca-islamic-umalqura', { day: 'numeric', month: 'long', year: 'numeric' }).format(t)
    return /\d{4}/.test(s) ? s.replace(/\s*AH$/, '') : ''
  } catch { return '' }
}

type Vod = Awaited<ReturnType<typeof verseOfDay>>

/** Home: how much of the Quran you understand, a verse of the day with the words you know lit,
 *  streak · XP · level, and one Continue button that says what comes next. */
export default function Home() {
  const d = useData()
  const s = useStore()
  const [vod, setVod] = useState<Vod>(null)
  const day = dayKey(Date.now()), known = Object.keys(s.cards).length
  useEffect(() => {
    let on = true
    verseOfDay(d, s, day).then(v => { if (on) setVod(v) }, () => {})
    return () => { on = false }
    // the verse changes with the day and as words are learned, not on every state change
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [d, day, known])
  if (!s.onboarded) return <Navigate to="/welcome" replace />

  const lv = levelInfo(s)
  const due = dueIds(s).filter(id => d.byId.has(id)).length
  const up = nextSteps(d, s, 1)[0]
  const streak = liveStreak(s)
  const xp = todayXp(s), cov = d.cov(s)
  const upWord = up?.kind === 'words' ? d.byId.get(up.ids[0]) : undefined
  const now = new Date(), hj = hijri(now)
  const next = upWord ? <>{up.kind === 'words' && up.ids.length > 1 ? `${up.ids.length} new words` : 'New word'} · <Ar>{upWord.form}</Ar> {gloss(upWord)}</>
    : up?.kind === 'grammar' ? <>Grammar · {grammarById.get(up.lesson.id)?.title ?? up.lesson.title}</>
    : up?.kind === 'dua' ? <>Prayer · {up.lesson.title}</>
    : up?.kind === 'letters' ? <>Letters · {up.lesson.title}</>
    : due ? <>{due} words to review</> : <>Practice</>

  return (
    <div className="home">
      <Girih height={220} />
      <div className="home-title">
        <Wordmark height={44} />
        <div className="caption">{now.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}{hj && <> · {hj}</>}</div>
      </div>

      <section className="card hero-q" aria-label="Your Quran understanding">
        <div className="hq-top">
          <div className="hq-ring">
            <Rings size={104} width={10} rings={[[cov, '--r3', '--fill']]} />
            <b>{pct(cov)}<small>%</small></b>
          </div>
          <div className="hq-text">
            <h1>You understand {pct(cov)}% of the Quran’s words</h1>
            <span>{lv.words} {lv.words === 1 ? 'word' : 'words'} learned</span>
          </div>
        </div>
        {vod && <div className="vod">
          <div className="vod-head"><StarIcon size={14} /> Verse of the day</div>
          <VerseText words={vod.words} refKey={vod.ref} cls={w => vod.isKnown(w[1]) ? 'vk' : 'vu'} />
          <Trans className="vod-en" en={vod.en.replace(/\s*[-–—]\s*$/, "")} ml={vod.ml} />
          <div className="vod-ref">Quran {vod.ref} · {vod.known} of {vod.words.length} words known · tap a word</div>
        </div>}
      </section>

      <div className="home-stats">
        <Link to="/me" className="card hs" aria-label={`${streak}-day streak`}><Icon name="flame" /><b>{streak} {streak === 1 ? 'day' : 'days'}</b><span>streak</span></Link>
        <Link to="/me" className="card hs" aria-label={`${xp} of ${s.goal} XP today`}><Rings size={22} width={3.5} rings={[[xp / s.goal, '--r2', '--fill']]} /><b>{xp}/{s.goal}</b><span>XP today</span></Link>
        <Link to="/me" className="card hs" aria-label={`Level ${lv.level}, ${lv.name}`}><StarIcon size={20} /><b>Level {lv.level}</b><span>{lv.name}</span></Link>
      </div>

      <div className="play-dock">
        <Link to="/play" className="play-btn-big continue">
          <span className="cont-text"><b>{s.stats.sessions ? 'Continue' : 'Start'}</b><span>{next}</span></span>
          <Icon name="chev" />
        </Link>
      </div>
    </div>
  )
}
