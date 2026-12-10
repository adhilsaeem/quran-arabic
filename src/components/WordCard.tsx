import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { clean, loadChapter, posLabel, type Verse, type Word } from '../lib/data'
import { Ar, Illustration, Speak } from './bits'

export function Example({ word, refKey }: { word: Word; refKey: string }) {
  const [v, setV] = useState<Verse | null>(null)
  const [c, a] = refKey.split(':').map(Number)
  useEffect(() => { loadChapter(c).then(vs => setV(vs.find(x => x.n === a) ?? null)) }, [c, a])
  if (!v) return null
  return (
    <div className="example">
      <div className="ar verse" dir="rtl">{v.w.map((w, i) => <span key={i} className={w[1] === word.id ? 'hl' : ''}>{w[0]} </span>)}</div>
      <div className="muted">{v.t}</div>
      <div className="ref">Quran {refKey}</div>
    </div>
  )
}

export default function WordCard({ word }: { word: Word }) {
  const [i, setI] = useState(0)
  return (
    <article className="card">
      <Illustration word={word} />
      <div className="row center nomargin"><Ar className="big">{word.form}</Ar><Speak word={word} big /></div>
      <div className="translit">{word.tr}</div>
      <div className="meaning">{clean(word.en)}</div>
      <div className="tags">
        <span className="tag">{posLabel(word)}</span>
        <span className="tag">{word.freq}× in the Quran</span>
        {word.root && <Link className="tag root" to={`/root/${word.root}`}>root: <Ar>{word.root.split('').join(' ')}</Ar></Link>}
      </div>
      {word.ex.length > 0 && <>
        <Example word={word} refKey={word.ex[i]} />
        {word.ex.length > 1 && <button className="link" onClick={() => setI((i + 1) % word.ex.length)}>Another verse</button>}
      </>}
    </article>
  )
}
