import { Ar } from '../components/bits'

const LETTERS: [string, string, string][] = [
  ['ا', 'alif', 'a (long)'], ['ب', 'bā’', 'b'], ['ت', 'tā’', 't'], ['ث', 'thā’', 'th'], ['ج', 'jīm', 'j'], ['ح', 'ḥā’', 'ḥ (breathy h)'],
  ['خ', 'khā’', 'kh'], ['د', 'dāl', 'd'], ['ذ', 'dhāl', 'dh'], ['ر', 'rā’', 'r'], ['ز', 'zāy', 'z'], ['س', 'sīn', 's'], ['ش', 'shīn', 'sh'],
  ['ص', 'ṣād', 'ṣ (heavy s)'], ['ض', 'ḍād', 'ḍ (heavy d)'], ['ط', 'ṭā’', 'ṭ (heavy t)'], ['ظ', 'ẓā’', 'ẓ (heavy dh)'], ['ع', 'ʿayn', 'ʿ (throat)'],
  ['غ', 'ghayn', 'gh'], ['ف', 'fā’', 'f'], ['ق', 'qāf', 'q'], ['ك', 'kāf', 'k'], ['ل', 'lām', 'l'], ['م', 'mīm', 'm'], ['ن', 'nūn', 'n'],
  ['ه', 'hā’', 'h'], ['و', 'wāw', 'w / ū'], ['ي', 'yā’', 'y / ī'],
]
const MARKS: [string, string, string][] = [['بَ', 'fatḥa', 'ba'], ['بِ', 'kasra', 'bi'], ['بُ', 'ḍamma', 'bu'], ['بْ', 'sukūn', 'b (no vowel)'], ['بّ', 'shadda', 'bb (doubled)'], ['بً', 'tanwīn', 'ban (ends in -n)']]

export default function Alphabet() {
  return (
    <>
      <h1>Arabic letters</h1>
      <p className="muted">Arabic is written right to left. There are 28 letters; the Quran also marks short vowels with small signs.</p>
      <div className="grid">{LETTERS.map(([l, n, s]) => <div key={l} className="tile"><Ar className="big">{l}</Ar><strong>{n}</strong><span className="muted small">{s}</span></div>)}</div>
      <h2>Vowel signs</h2>
      <div className="grid">{MARKS.map(([l, n, s]) => <div key={n} className="tile"><Ar className="big">{l}</Ar><strong>{n}</strong><span className="muted small">{s}</span></div>)}</div>
    </>
  )
}
