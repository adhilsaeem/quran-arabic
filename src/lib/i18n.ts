// Two kinds of text. The app itself is in English: t() fills {name} in its text, t('{n} new words', { n: 3 }).
// What a lesson teaches (questions, grammar, letter hints, meanings) is in the lesson's language, English or Malayalam:
// lt() gives a live text, read when the card is drawn, so a card on screen changes language where it stands. The
// Malayalam comes from public/data/ml.json (scripts/ml-ui.json; `npm run ml` fails if an lt()/lk() text has none).
import { mlData } from './data'

type Vars = Record<string, string | number>
/** a text that follows the lesson's language: call it where it is shown */
export type Tx = () => string

const fill = (s: string, vars?: Vars) => vars ? s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m)) : s
export const t = (en: string, vars?: Vars): string => fill(en, vars)
export const lt = (en: string, vars?: Vars): Tx => () => fill(mlData()?.ui?.[en] ?? en, vars)
/** Marks app text kept in a constant; shown with t(). */
export const tk = (en: string) => en
/** Marks lesson text kept in a constant (a letter's hint); shown with lt(). */
export const lk = (en: string) => en
