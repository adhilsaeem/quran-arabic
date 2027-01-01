import { Link, useParams } from 'react-router-dom'
import { Ar } from '../components/bits'
import { WordRow } from './Words'
import { Example, openForms } from '../components/WordCard'
import { useData } from '../lib/DataContext'
import { useStore } from '../lib/store'
import { t } from '../lib/i18n'

export default function RootPage() {
  const { root = '' } = useParams()
  const { rootOf, byId, formsOf } = useData()
  const s = useStore()
  const r = rootOf.get(root)
  if (!r) return <p>{t('Root not found.')} <Link to="/words">{t('Browse words')}</Link></p>
  const ws = r.words.map(id => byId.get(id)!).filter(Boolean)
  const known = ws.filter(w => w.id in s.cards).length
  return (
    <div className="list-page">
      <h1 className="root-title">{t('Root')} <Ar className="big">{r.root.split('').join(' ')}</Ar></h1>
      <p className="caption-sm">{ws.length > 1 ? t('Appears {n}× in the Quran across {w} words.', { n: r.freq.toLocaleString(), w: ws.length }) : t('Appears {n}× in the Quran across 1 word.', { n: r.freq.toLocaleString() })} {t("You've learned {n} of them.", { n: known })} {t('Arabic words grow from roots of usually three letters; words sharing a root share a core meaning.')}</p>
      {ws.map(w => (
        <div key={w.id} className="rootword card">
          <ul className="rw-head"><WordRow w={w} box={s.cards[w.id]?.box} forms={openForms(formsOf.get(w.id) ?? [], s)} open /></ul>
          {w.ex[0] && <Example word={w} refKey={w.ex[0]} />}
        </div>))}
    </div>
  )
}
