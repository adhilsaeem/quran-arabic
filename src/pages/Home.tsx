import { useEffect, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { Ar, Trans } from '../components/bits'
import { Rings } from '../components/game/Widgets'
import { Icon } from '../components/Icon'
import { Girih, StarIcon } from '../components/Ornament'
import { VerseText } from '../components/WordSheet'
import { Wordmark } from '../components/Wordmark'
import { gloss, isMl } from '../lib/data'
import { useData } from '../lib/DataContext'
import { levelInfo, planSteps, verseOfDay } from '../lib/engine'
import { grammarById, grammarText } from '../lib/grammar'
import { dayKey, dueIds, liveStreak, todayXp } from '../lib/game'
import { useStore } from '../lib/store'
import { t } from '../lib/i18n'
import { AccountOffer } from '../components/AccountSettings'
import { InstallOffer } from '../components/InstallGuide'

const pct = (x: number) => (x * 100).toFixed(x > 0 && x < 0.1 ? 1 : 0)

/** the Hijri date (Umm al-Qurā), or '' where the browser has no Islamic calendar */
function hijri(t: Date) {
  try {
    const parts = new Intl.DateTimeFormat(`${isMl() ? 'ml-IN' : 'en-GB'}-u-ca-islamic-umalqura`, { day: 'numeric', month: 'long', year: 'numeric' }).formatToParts(t)
    const get = (k: string) => parts.find(p => p.type === k)?.value ?? ''
    const y = get('year').replace(/\D/g, '')
    return y.length === 4 ? `${get('day')} ${get('month')} ${y}` : ''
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
  const steps = planSteps(d, s, due), up = steps[0]
  const news = steps.reduce((n, x) => n + (x.kind === 'words' ? x.ids.length : 0), 0)
  const streak = liveStreak(s)
  const xp = todayXp(s), cov = d.cov(s)
  const upWord = up?.kind === 'words' ? d.byId.get(up.ids[0]) : undefined
  const now = new Date(), hj = hijri(now)
  const next = upWord ? <>{news > 1 ? t('{n} new words', { n: news }) : t('New word')} · <Ar>{upWord.form}</Ar> {gloss(upWord)}</>
    : up?.kind === 'grammar' ? <>{t('Grammar')} · {(g => g ? grammarText(g).title : up.lesson.title)(grammarById.get(up.lesson.id))}</>
    : up?.kind === 'dua' ? <>{t('Prayer')} · {up.lesson.title}</>
    : up?.kind === 'letters' ? <>{t('Letters')} · {up.lesson.title}</>
    : due ? <>{due === 1 ? t('1 word to review') : t('{n} words to review', { n: due })}</> : <>{t('Practice')}</>

  return (
    <div className="home">
      <Girih height={220} />
      <div className="home-title">
        <Wordmark height={44} />
        <div className="caption">{now.toLocaleDateString(isMl() ? 'ml-IN' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}{hj && <> · {hj}</>}</div>
      </div>

      <section className="card hero-q" aria-label={t('Your Quran understanding')}>
        <div className="hq-top">
          <div className="hq-ring">
            <Rings size={104} width={10} rings={[[cov, '--r3', '--fill']]} />
            <b>{pct(cov)}<small>%</small></b>
          </div>
          <div className="hq-text">
            <h1>{t('You understand {p}% of the Quran’s words', { p: pct(cov) })}</h1>
            <span>{lv.words === 1 ? t('1 word learned') : t('{n} words learned', { n: lv.words })}</span>
          </div>
        </div>
        {vod && <div className="vod">
          <div className="vod-head"><StarIcon size={14} /> {t('Verse of the day')}</div>
          <VerseText words={vod.words} refKey={vod.ref} cls={w => vod.isKnown(w[1]) ? 'vk' : 'vu'} />
          <Trans className="vod-en" en={vod.en.replace(/\s*[-–—]\s*$/, "")} ml={vod.ml} />
          <div className="vod-ref">{t('Quran {ref} · {known} of {total} words known · tap a word', { ref: vod.ref, known: vod.known, total: vod.words.length })}</div>
        </div>}
      </section>

      <div className="home-stats">
        <Link to="/me" className="card hs" aria-label={t('{n}-day streak', { n: streak })}><Icon name="flame" /><b>{streak === 1 ? t('1 day') : t('{n} days', { n: streak })}</b><span>{t('streak')}</span></Link>
        <Link to="/me" className="card hs" aria-label={t('{xp} of {goal} XP today', { xp, goal: s.goal })}><Rings size={22} width={3.5} rings={[[xp / s.goal, '--r2', '--fill']]} /><b>{xp}/{s.goal}</b><span>{t('XP today')}</span></Link>
        <Link to="/me" className="card hs" aria-label={t('Level {n}, {name}', { n: lv.level, name: t(lv.name) })}><StarIcon size={20} /><b>{t('Level {n}', { n: lv.level })}</b><span>{t(lv.name)}</span></Link>
      </div>

      <AccountOffer />
      <InstallOffer />

      <div className="play-dock">
        <Link to="/play" className="play-btn-big continue">
          <span className="cont-text"><b>{s.stats.sessions ? t('Continue') : t('Start')}</b><span>{next}</span></span>
          <Icon name="chev" />
        </Link>
      </div>
    </div>
  )
}
