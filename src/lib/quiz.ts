import type { Word } from './data'
import { clean } from './data'

export interface Question { word: Word; kind: 'meaning' | 'reverse' | 'picture'; options: Word[] }
const shuffle = <T,>(a: T[]) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] } return a }

export function makeQuiz(targets: Word[], pool: Word[]): Question[] {
  return shuffle(targets).map((word, i) => {
    const same = pool.filter(w => w.id !== word.id && w.pos === word.pos && clean(w.en) !== clean(word.en))
    const options = shuffle([word, ...shuffle(same).slice(0, 3)])
    const kind = word.img && i % 3 === 0 ? 'picture' : i % 2 ? 'reverse' : 'meaning'
    return { word, kind, options }
  })
}
