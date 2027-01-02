// Problem reports from a lesson card, sent to the reports Worker (reports/); reviewed in its admin page.
// A report that can't be sent (offline) waits in localStorage and goes with the next one or the next app start.
import { duaTitle, lineText, gloss, lang, type Word } from './data'
import { itemWords, type Item } from './exercises'
import { grammarText } from './grammar'
import { useSyncExternalStore } from 'react'

export const REPORT_URL = (import.meta.env.VITE_REPORT_URL ?? 'https://quran-arabic-reports.quran-arabic-reports.workers.dev').replace(/\/$/, '')
export const REASONS = ['meaning', 'arabic', 'audio', 'translation', 'answer', 'other'] as const
export type Reason = (typeof REASONS)[number]
export interface Report { reason: Reason; message: string; card: Record<string, unknown>; place: 'play' | 'practice'; lesson: string; lang: string; app: string }

const QUEUE = 'quran-arabic-report-queue'
const MAX_QUEUE = 20

const w = (x: Word) => ({ id: x.id, ar: x.form, en: gloss(x) })

/** What the reporter saw: enough to find the card again and see the problem without their device. */
export function describe(item: Item): Record<string, unknown> {
  const base = { t: item.t, wids: itemWords(item).slice(0, 20) }
  switch (item.t) {
    case 'word': return { ...base, wids: [item.word.id], ar: item.word.form, en: gloss(item.word), tr: item.word.tr, root: item.word.root, words: [w(item.word)] }
    case 'letter': return { ...base, ar: item.letter.ch, en: item.letter.name }
    case 'note': return { ...base, prompt: item.title(), en: item.body().slice(0, 300), ar: item.ar?.join(' ') }
    case 'rule': { const g = grammarText(item.grammar), r = g.rules[item.n]; return { ...base, kind: g.title, prompt: r.title, en: r.body.slice(0, 300) } }
    case 'compare': return { ...base, prompt: item.title(), en: item.sub(), words: item.rows.slice(0, 6).map(r => ({ id: r.wid ?? 0, ar: r.ar, en: r.en() })) }
    case 'choice': {
      const ans = item.options.find(o => o.id === item.answer)
      return { ...base, kind: item.kind, prompt: item.prompt(), ar: item.ar ?? item.word?.form, en: item.word ? gloss(item.word) : item.text?.(),
        answer: ans ? (ans.ar ? `${ans.ar} ${ans.text?.() ?? ''}`.trim() : ans.text?.()) : item.answer,
        options: item.options.map(o => o.ar ?? o.text?.() ?? o.id), ref: item.verse?.ref, verse: item.verse?.words.join(' '), trans: item.verse?.dua?.t() ?? item.verse?.t }
    }
    case 'match': return { ...base, prompt: item.prompt(), words: item.pairs.map(p => ({ id: p.id, ar: p.left.ar ?? p.left.text?.(), en: p.right.text?.() ?? p.right.ar })) }
    case 'build': case 'type': return { ...base, ar: item.word.form, en: gloss(item.word), answer: item.t === 'build' ? item.answer : item.word.form, words: [w(item.word)] }
    case 'order': return { ...base, prompt: item.prompt(), trans: item.en(), words: item.words.map(w) }
    case 'dua': return { ...base, prompt: duaTitle(item.dua), ref: item.dua.id, trans: item.lines.map(i => lineText(item.dua, i)).join(' / ').slice(0, 400) }
    case 'ayah': return { ...base, ref: item.hadith ? `hadith ${item.hadith.n}` : item.ref, verse: item.words.map(x => x.ar).join(' '), trans: item.en }
  }
}

const read = (): Report[] => { try { return JSON.parse(localStorage.getItem(QUEUE) || '[]') } catch { return [] } }
const write = (q: Report[]) => { try { q.length ? localStorage.setItem(QUEUE, JSON.stringify(q.slice(-MAX_QUEUE))) : localStorage.removeItem(QUEUE) } catch { /* storage full: drop */ } }

async function post(r: Report) {
  const res = await fetch(REPORT_URL + '/report', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(r) })
  if (res.status >= 500 || res.status === 429) throw new Error(String(res.status)) // worth retrying later
  return res.ok
}

/** Sends waiting reports; keeps the ones that still fail for a network reason. */
export async function flushReports() {
  const q = read()
  if (!q.length || !navigator.onLine) return
  const left: Report[] = []
  for (const r of q) { try { await post(r) } catch { left.push(r) } }
  write(left)
}

/** 'sent', or 'queued' when it will go once back online. */
export async function sendReport(r: Omit<Report, 'lang' | 'app'>): Promise<'sent' | 'queued'> {
  const full: Report = { ...r, lang: lang(), app: __APP_BUILD__ }
  try { await post(full); flushReports(); return 'sent' } catch { write([...read(), full]); return 'queued' }
}

// ---- is the Report button on? (the admin page can turn it off for everyone)
let enabled = (() => { try { return localStorage.getItem('quran-arabic-reports-off') !== '1' } catch { return true } })()
const subs = new Set<() => void>()
let checked = false
export function checkReportsEnabled() {
  if (checked) return
  checked = true
  fetch(REPORT_URL + '/config').then(r => (r.ok ? r.json() : null)).then((c: { enabled?: boolean } | null) => {
    if (!c || typeof c.enabled !== 'boolean') return
    enabled = c.enabled
    try { if (enabled) localStorage.removeItem('quran-arabic-reports-off'); else localStorage.setItem('quran-arabic-reports-off', '1') } catch { /* ignore */ }
    subs.forEach(f => f())
  }, () => {})
  addEventListener('online', () => { flushReports() })
  flushReports()
}
export const useReportsEnabled = () => useSyncExternalStore(f => (subs.add(f), () => subs.delete(f)), () => enabled)
