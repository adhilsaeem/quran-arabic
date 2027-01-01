import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Spinner } from '../components/bits'
import { toast } from '../components/game/Toast'
import SessionEnd from '../components/game/SessionEnd'
import { Icon } from '../components/Icon'
import Session, { type Outcome } from '../components/Session'
import { prefetch } from '../lib/audio'
import { useData } from '../lib/DataContext'
import { buildReview, itemWords, type Item } from '../lib/exercises'
import { ACHIEVEMENTS, applySession, dueIds, weakIds, type SessionReward } from '../lib/game'
import { feedback } from '../lib/sound'
import { commitWith, getState } from '../lib/store'
import { t } from '../lib/i18n'

/** Extra practice outside the feed: /practice/weak (weakest words) or /practice/due. */
export default function Run() {
  const { id = '' } = useParams()
  const d = useData()
  const nav = useNavigate()
  const [items, setItems] = useState<Item[] | null>(null)
  const [err, setErr] = useState(false)
  const [end, setEnd] = useState<{ reward: SessionReward; out: Outcome } | null>(null)
  const [round, setRound] = useState(0)

  useEffect(() => {
    let live = true
    setItems(null); setEnd(null); setErr(false)
    const s = getState()
    const due = dueIds(s).slice(0, 15)
    buildReview(d, s, id === 'due' && due.length ? due : weakIds(s).slice(0, 12))
      .then(its => { if (!live) return; setItems(its); prefetch(its.flatMap(itemWords)) }, () => live && setErr(true))
    return () => { live = false }
  }, [id, round])

  if (err) return <div className="center-page"><h1>{t("Couldn't load this session")}</h1><p className="muted">{t('Check your connection and try again.')}</p><button className="btn primary" onClick={() => setRound(r => r + 1)}>{t('Retry')}</button></div>
  if (!items) return <div className="center-page"><Spinner label={t('Preparing…')} /></div>
  if (!items.length) return <div className="center-page"><div className="end-badge" aria-hidden><Icon name="sprout" /></div><h1>{t('Nothing to practise yet')}</h1><Link className="btn primary" to="/play">{t('Start learning')}</Link></div>

  const finish = (out: Outcome) => {
    const words: Record<number, boolean> = {}
    for (const [id, ok] of Object.entries(out.words)) { const c = d.canon(+id); words[c] = (words[c] ?? true) && ok }
    const reward = commitWith(s => applySession(s, { ...out, words }, d.cov))
    feedback('done')
    for (const a of reward.newAchievements) { const x = ACHIEVEMENTS.find(y => y.id === a)!; toast({ icon: x.icon, title: t('Achievement: {name}', { name: t(x.name) }), body: t(x.desc) }) }
    setEnd({ reward, out })
  }

  if (end) return <SessionEnd reward={end.reward} ms={end.out.ms} practice onRetry={() => setRound(r => r + 1)} nextLabel={t('Done')} onNext={() => nav('/', { replace: true })} />
  return <Session key={round} items={items} onFinish={finish} onQuit={() => nav('/')} />
}
