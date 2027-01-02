import { useEffect, useRef, useState } from 'react'
import type { Item } from '../../lib/exercises'
import { forms } from '../../lib/letters'
import { Ar, SayIt } from '../bits'
import WordCard from '../WordCard'
import DuaText, { useDuaPlayer } from '../DuaText'
import { duaTitle, duaWhen, type Dua } from '../../lib/data'
import { Icon } from '../Icon'
import { Ornament, StarIcon } from '../Ornament'
import { grammarText } from '../../lib/grammar'
import { lt, t } from '../../lib/i18n'

type TeachItem = Extract<Item, { t: 'word' | 'letter' | 'note' | 'dua' | 'rule' | 'compare' }>

/** Nothing plays on its own: sound only from the speaker buttons. `active` is still passed by the feed. */
export default function Teach({ item, onKnow }: { item: TeachItem; active?: boolean; onKnow?: () => void }) {
  if (item.t === 'word') return <WordCard word={item.word} onKnow={onKnow} />
  if (item.t === 'dua') return <DuaCard dua={item.dua} lines={item.lines} />
  if (item.t === 'compare') return (
    <article className="card rule-card compare-card">
      <span className="kicker"><StarIcon size={13} />{t('COMPARE')}<StarIcon size={13} /></span>
      <h2>{item.title()}</h2>
      <p>{item.sub()}</p>
      <Ornament />
      <ul className="compare-rows">{item.rows.map((r, i) => <li key={i}>
        <Ar className="med">{r.ar}</Ar>
        <span className="cr-en"><b>{r.en()}</b>{r.tr && <i>{r.tr}</i>}{r.note && <small>{r.note()}</small>}</span>
        {r.ctx ? <p className="cr-ctx"><span className="ar" dir="rtl" lang="ar">{r.ctx[0]} <mark>{r.ctx[1]}</mark> {r.ctx[2]}</span><small className="ref">{t('Quran {ref}', { ref: r.ref ?? r.at ?? '' })}</small></p>
          : r.ref && <small className="ref cr-ref">{t('Quran {ref}', { ref: r.ref })}</small>}
      </li>)}</ul>
    </article>
  )
  if (item.t === 'rule') {
    const g = grammarText(item.grammar), rule = g.rules[item.n]
    return (
    <article className="card rule-card">
      <span className="kicker"><StarIcon size={13} />{t('GRAMMAR · {name}', { name: g.title.toUpperCase() })}<StarIcon size={13} /></span>
      <h2>{rule.title}</h2>
      <p>{rule.body}</p>
      <Ornament />
      <ul className="rule-ex">{rule.ex.map(e => <li key={e.to}>
        <span className="from"><Ar className="med">{e.from}</Ar><small>{e.fromEn}</small></span>
        <Icon name="next" className="arrow" />
        <span className="to"><Ar className={e.to.includes(' ') ? 'med phrase' : 'med'}>{e.to}</Ar><small><i>{e.tr}</i> · {e.toEn}</small></span>
      </li>)}</ul>
    </article>
  )
  }
  if (item.t === 'letter') {
    const l = item.letter, f = forms(l)
    return (
      <article className="card letter-card">
        <div className="new-badge">{t('New letter')}</div>
        <div className="headword"><Ar className="huge">{l.ch}</Ar><SayIt text={l.ch} big /></div>
        <div className="meaning">{l.name}</div>
        <div className="translit">{lt('sounds like: {hint}', { hint: lt(l.hint)() })()}</div>
        <div className="forms-row" aria-label={t('Its shapes in a word')}>
          {(['final', 'medial', 'initial', 'isolated'] as const).map(k => <div key={k} className="form-cell"><Ar className="med">{f[k]}</Ar><span className="muted small">{k === 'initial' ? t('start') : k === 'medial' ? t('middle') : k === 'final' ? t('end') : t('alone')}</span></div>)}
        </div>
        {!l.joins && <p className="muted small">{lt('This letter never joins to the letter after it.')()}</p>}
      </article>
    )
  }
  return (
    <article className="card note-card">
      <div className="new-badge">{t('Tip')}</div>
      <h2>{item.title()}</h2>
      <p>{item.body()}</p>
      {item.ar && <div className="note-ar">{item.ar.map(a => <Ar key={a} className="med">{a}</Ar>)}</div>}
    </article>
  )
}

function DuaCard({ dua, lines }: { dua: Dua; lines: number[] }) {
  const p = useDuaPlayer(dua, lines), line = p.step?.line
  // in the feed a long prayer's lines scroll between the title and the source: a fade shows where there is more,
  // and the line being read is kept in view
  const box = useRef<HTMLDivElement>(null), [more, setMore] = useState('')
  const look = () => { const e = box.current; if (e) setMore((e.scrollTop > 4 ? ' up' : '') + (e.scrollHeight - e.clientHeight - e.scrollTop > 4 ? ' down' : '')) }
  useEffect(() => {
    const e = box.current; if (!e || typeof ResizeObserver === 'undefined') return
    const o = new ResizeObserver(look); o.observe(e); if (e.firstElementChild) o.observe(e.firstElementChild)
    return () => o.disconnect()
  }, [])
  useEffect(() => {
    const e = box.current, on = line === undefined ? null : e?.querySelectorAll<HTMLElement>('.dua-line')[lines.indexOf(line)]
    if (e && on && e.scrollHeight > e.clientHeight) { const a = e.getBoundingClientRect(), b = on.getBoundingClientRect(); e.scrollBy({ top: b.top - a.top - Math.max(0, (a.height - b.height) / 2), behavior: 'smooth' }) }
  }, [line, lines])
  return (
    <article className="card dua-card">
      <div className="dua-head">
        <div><h2>{duaTitle(dua)}</h2><p className="muted small">{duaWhen(dua)}</p></div>
        {p.canPlay && <button className="speak big" onClick={p.play} aria-label={p.active ? t('Stop') : t('Play')}><Icon name={p.active ? 'stop' : 'play'} /></button>}
      </div>
      <div className={'dua-scroll' + more + (lines.length > 3 ? ' long' : '')} ref={box} onScroll={look}><DuaText dua={dua} lines={lines} step={p.step} /></div>
      {p.missing > 0 && <p className="muted small">{p.missing === 1 ? t('1 word has no recording, and this device has no Arabic voice to read it.') : t('{n} words have no recording, and this device has no Arabic voice to read them.', { n: p.missing })}</p>}
      {dua.src && <p className="muted small dua-src">{dua.src}</p>}
    </article>
  )
}
