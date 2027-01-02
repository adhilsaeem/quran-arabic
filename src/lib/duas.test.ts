import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { skel } from '../../scripts/skel.mjs'
import { duaAsk, duaTitle, duaWhen, lineNote, lineText, recitation, setLang, type DuaData, type Form, type Root, type Unit, type Word } from './data'
import { buildData, syncCourse, type Data } from './DataContext'
import { buildLesson, isGraded, isReview, itemWords, type Item } from './exercises'
import { awardDhikr, canListen, DAY, dayKey, fresh, migrate } from './game'

const json = <T,>(p: string): T => JSON.parse(readFileSync(new URL('../../public/data/' + p, import.meta.url), 'utf8'))
let d: Data
beforeAll(() => {
  vi.stubGlobal('fetch', async (u: string) => ({ ok: true, json: async () => json(String(u).replace(/^.*data\//, '')) }))
  d = buildData(json<Word[]>('words.json'), json<Root[]>('roots.json'), json<Unit[]>('curriculum.json'), json<DuaData>('duas.json'), json<Form[]>('forms.json'))
})

describe('listening switch', () => {
  it('is off only while muted (per-lesson audio-off is handled in the lesson)', () => {
    const s = fresh()
    expect(canListen(s)).toBe(true)
    s.settings.muted = true
    expect(canListen(s)).toBe(false)
  })
})

describe('dhikr XP', () => {
  it('pays once per dua per day', () => {
    const s = fresh(), t = Date.parse('2026-05-01T10:00')
    expect(awardDhikr(s, 'tasbih', t)).toBe(5)
    expect(awardDhikr(s, 'tasbih', t + 3600e3)).toBe(0)
    expect(awardDhikr(s, 'ayat-kursi', t)).toBe(5)
    expect(awardDhikr(s, 'tasbih', t + 864e5)).toBe(5)
    expect(s.xp).toBe(15); expect(s.dhikr.tasbih).toBe(dayKey(t + 864e5))
  })
  it('marks old saved progress for matching to the one course', () => {
    expect(migrate({ v: 2, lessons: { u1l1: { crowns: 1, best: 90 } }, settings: { sound: true } }).course).toBe(1)
    expect(fresh().course).toBe(2)
  })
})

describe('spelling key', () => {
  it('ignores marks, dagger alif and alif spelling differences', () => {
    expect(skel('الرَّحْمَٰنِ')).toBe(skel('الرَّحْمَانِ'))
    expect(skel('ٱلْحَمْدُ')).toBe(skel('الْحَمْدُ'))
    expect(skel('عَلَىٰ')).toBe(skel('عَلَي'))
    expect(skel('رَبِّ')).not.toBe(skel('رَبَّنَا'))
  })
})

describe('duas course', () => {
  it('has every lesson word and item resolvable', () => {
    expect(d.duas.length).toBeGreaterThan(50)
    for (const x of d.duas) for (const l of x.lines) for (const id of l.w) expect(d.byId.has(id), `${x.id} word ${id}`).toBe(true)
    for (const l of d.lessons) for (const it of l.items ?? []) expect(d.duaById.has(it.split(':')[0]), it).toBe(true)
  })
  it('links dua words to the same Quran word', () => {
    const al = d.duaPool.find(w => w.form === 'الْحَمْدُ' || w.form === 'ٱلْحَمْدُ')
    if (al && d.linkOf.has(al.id)) expect(d.byId.get(d.linkOf.get(al.id)!)!.en.toLowerCase()).toContain('praise')
    expect(d.linkOf.size).toBeGreaterThan(200)
  })
  it('is one course: nouns first, then little words, nouns, verbs, with prayer lessons in between', () => {
    const [u1, u2, u3, u4] = d.units
    expect([u1.title, u2.title, u3.title, u4.title]).toEqual(['First nouns', 'Little words', 'More nouns', 'First verbs'])
    const posOf = (u: Unit) => u.lessons.filter(l => l.kind === 'lesson').flatMap(l => l.words).map(id => d.byId.get(id)!.pos)
    // mostly: a look-alike (كِتَاب / كَتَبَ) comes along with its word
    const share = (ps: string[], ok: (p: string) => boolean) => ps.filter(ok).length / ps.length
    expect(share(posOf(u1), p => p === 'N' || p === 'PN')).toBeGreaterThan(0.8)
    expect(share(posOf(u4), p => p === 'V')).toBeGreaterThan(0.6)
    const ids = d.units.flatMap(u => u.lessons).map(l => l.id)
    expect(ids[0]).toBe('c1l1')
    expect(ids.filter(id => /^d\d+$/.test(id))).toHaveLength(31)
    expect(ids.indexOf('d17')).toBeLessThan(ids.indexOf('d1')) // everyday phrases before the prayer
    expect(ids.indexOf('d1')).toBeLessThan(ids.indexOf('d2'))
    // never two prayer lessons in a row
    for (let i = 1; i < ids.length; i++) expect(/^d/.test(ids[i]) && /^d/.test(ids[i - 1])).toBe(false)
  })
  it('builds every dua lesson with a card first and graded exercises', async () => {
    const s = fresh()
    for (const l of d.lessons.filter(x => x.kind === 'dua')) {
      const items = await buildLesson(d, s, l)
      expect(items[0].t, l.id).toBe('dua')
      expect(items.filter(isGraded).length, l.id).toBeGreaterThanOrEqual(4)
      for (const it of items) if (it.t === 'order') expect(it.tiles.slice().sort()).toEqual(it.words.map((_, i) => i))
    }
  })
  it('mixes due review words into a lesson', async () => {
    const s = fresh(), old = d.units[0].lessons[0].words.slice(0, 3)
    const yesterday = Date.now() - DAY // one time for all, so review order doesn't depend on timing
    for (const id of old) s.cards[id] = { box: 2, due: yesterday, seen: 2, wrong: 0, last: 0 }
    const lesson = d.lessons.find(l => l.id === 'c3l1')!
    const items = await buildLesson(d, s, lesson)
    const rev = items.filter(isReview)
    expect(rev.map(i => itemWords(i)[0]).sort()).toEqual([...old].sort())
    expect(items.indexOf(rev[0])).toBeGreaterThanOrEqual(3) // not before the first teaching cards
  })
  it('has no listening exercises while muted', async () => {
    const s = fresh(); s.settings.muted = true
    for (const l of [...d.units[0].lessons.slice(0, 3), d.lessonById.get('d1')!.lesson]) {
      const items = await buildLesson(d, s, l)
      expect(items.some(i => i.t === 'choice' && i.kind === 'listen'), l.id).toBe(false)
    }
  })
  it('matches old progress to the one course once', () => {
    const s = migrate({ v: 2, onboarded: true, lessons: { u1l1: { crowns: 1, best: 90 } }, cards: {} })
    const first = d.units[0].lessons[0]
    for (const id of first.words) s.cards[id] = { box: 1, due: 0, seen: 1, wrong: 0, last: 0 }
    const dw = [...d.linkOf.keys()][0], q = d.linkOf.get(dw)!
    delete s.cards[q]; s.cards[dw] = { box: 3, due: 0, seen: 3, wrong: 0, last: 0 }
    expect(syncCourse(d, s)).toBe(true)
    expect(s.lessons[first.id].crowns).toBe(1)
    expect(s.cards[dw]).toBeUndefined()
    expect(s.cards[q].box).toBe(3)
    expect(s.course).toBe(2)
    expect(syncCourse(d, s)).toBe(false)
  })
})

describe('word data', () => {
  const words = json<Word[]>('words.json')
  it('glosses every basic verb as "he did" (past), so verb cards read alike', () => {
    // عَسَى and تَبَارَكَ are fixed verbs: a dictionary gives "perhaps" and "blessed is"
    const fixed = new Set(['عسى', 'تبارك'])
    const odd = words.slice(0, 1200).filter(w => w.pos === 'V' && !w.need && !fixed.has(w.lemma.replace(/[\u064B-\u0652\u0670\u06DF-\u06ED]/g, '').replace(/[ىي]$/, 'ى')) && !/^(he|it|they|how) /.test(w.en))
    expect(odd.map(w => `${w.form} ${w.en}`)).toEqual([])
  })
  it('has every verse word in pieces when it has more than one (ٱلْكِتَـٰبُ = the + book)', () => {
    const v = json<{ n: number; w: [string, number, string, string, [string, string, string?][]?][] }[]>('verses/2.json').find(x => x.n === 2)!
    expect(v.w[1][4]?.map(p => p[1])).toEqual(['the', 'word'])
    expect(v.w[0][4]).toBeUndefined()
  })
  it('has dictionary meanings for most course words, and pairs feminine words like كَبِيرَة', () => {
    expect(words.slice(0, 1200).filter(w => w.dict?.length).length).toBeGreaterThan(800)
    const big = words.find(w => w.lemma === 'كَبِير')!
    expect(words.find(w => w.lemma === 'كَبِيرَة')?.femOf).toBe(big.id)
  })
  it('reads whole lines from a recording, each with its own part of it', () => {
    const withRec = d.duas.filter(x => x.lines.some(l => l.rec))
    expect(withRec.length).toBe(19)
    for (const x of withRec) {
      let end = 0
      for (const l of x.lines) if (l.rec) { const [n, a, b] = l.rec; expect(n, x.id).toBeGreaterThan(0); expect(a, x.id).toBeGreaterThanOrEqual(end - 0.1); expect(b - a, x.id).toBeGreaterThan(0.8); expect(b - a, x.id).toBeLessThan(8); end = b }
    }
    for (const id of ['istiftah', 'salawat', 'tashahhud', 'sayyid']) expect(d.duaById.get(id)!.lines.every(l => l.rec), id).toBe(true)
    expect(withRec.every(x => x.lines.every(l => l.rec))).toBe(true)
  })
  it('has audio only for prayers read whole by one reciter', () => {
    const whole = d.duas.filter(x => recitation(x, x.lines.map((_, i) => i)))
    expect(whole.length).toBe(26)
    for (const id of ['adhan', 'amin', 'salam', 'travel', 'tasbih', 'tasmi']) expect(whole.some(x => x.id === id), id).toBe(false)
    // and each part of it that a lesson teaches
    for (const x of whole) x.lines.forEach((_, i) => expect(recitation(x, [i]), x.id).not.toBeNull())
  })
  it('has a clip for words the Quran spells differently', () => {
    for (const f of ['مَجِيدٌ', 'آلِ', 'وَالْإِكْرَامِ', 'فَاغْفِرْ', 'وَالطَّيِّبَاتُ', 'الصَّلَاةِ', 'الصَّلَاةُ']) expect(d.duaPool.find(w => w.form === f)?.au, f).toMatch(/^wbw\//)
  })
  it('has every prayer in Malayalam, and a card made in one language reads in both', async () => {
    const ML = /[\u0D00-\u0D7F]/
    const s = fresh(), all: Item[] = []
    for (const l of d.lessons.filter(x => x.kind === 'dua')) all.push(...await buildLesson(d, s, l))
    const ctx = all.filter(i => i.t === 'choice' && i.kind === 'context'), gaps = all.filter(i => i.t === 'choice' && i.verse?.dua), orders = all.filter(i => i.t === 'order')
    expect(ctx.length).toBeGreaterThan(20); expect(gaps.length).toBeGreaterThan(3); expect(orders.length).toBeGreaterThan(20)
    const texts = () => [
      ...d.duas.flatMap(x => [duaTitle(x), duaWhen(x), ...(x.ask ? [duaAsk(x)] : []), ...x.lines.map((_, i) => lineText(x, i)), ...x.lines.flatMap((l, i) => l.note ? [lineNote(x, i)!] : [])]),
      ...ctx.flatMap(i => i.t === 'choice' ? i.options.map(o => o.text!()) : []), ...gaps.map(i => i.t === 'choice' ? i.verse!.dua!.t() : ''), ...orders.map(i => i.t === 'order' ? i.en() : '')]
    const en = texts(); for (const x of en) expect(x).not.toMatch(ML)
    await setLang('ml')
    try {
      for (const x of texts()) expect(x).toMatch(ML)
      for (const i of ctx) if (i.t === 'choice') expect(new Set(i.options.map(o => o.text!())).size).toBe(i.options.length)
    } finally { await setLang('en') }
    expect(texts()).toEqual(en)
  })
})
