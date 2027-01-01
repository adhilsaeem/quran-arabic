// The app's own text in the chosen language. Every visible English string goes through t(): the English is the key,
// the Malayalam comes from public/data/ml.json (scripts/ml-ui.json; `npm run ml` fails if a key has no Malayalam).
// {name} in a key is filled from vars: t('{n} new words', { n: 3 }).
import { mlData } from './data'

export function t(en: string, vars?: Record<string, string | number>): string {
  const s = mlData()?.ui?.[en] ?? en
  return vars ? s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m)) : s
}
/** Marks English kept in a constant (an achievement's name, a letter's hint) as text to translate; returns it
 *  unchanged. Translate it with t() where it is shown. */
export const tk = (en: string) => en
