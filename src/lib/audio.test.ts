import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { canSay, getCtx, playSequence, registerClips, sayWord, setLessonQuiet, type SeqItem } from './audio'

// a device with an Arabic voice that "says" each utterance at once and records it
let said: string[]
beforeEach(() => {
  said = []
  vi.stubGlobal('SpeechSynthesisUtterance', class { text: string; onend?: () => void; constructor(t: string) { this.text = t } })
  vi.stubGlobal('speechSynthesis', {
    getVoices: () => [{ lang: 'ar-SA', name: 'Maged' }],
    cancel: () => {},
    speak: (u: { text: string; onend?: () => void }) => { said.push(u.text); setTimeout(() => u.onend?.(), 0) },
  })
})
afterEach(() => { vi.unstubAllGlobals(); setLessonQuiet(false) })

describe('every word makes a sound', () => {
  it('uses the recitation clip when there is one', async () => {
    const fetch = vi.fn(async () => ({ ok: false, status: 404 }))
    vi.stubGlobal('fetch', fetch)
    vi.stubGlobal('AudioContext', class { state = 'running'; decodeAudioData() { return Promise.reject(new Error('no')) } })
    registerClips([[100001, 'wbw/001_002_001.mp3']])
    await sayWord(100001, 'ٱلْحَمْدُ')
    expect(fetch).toHaveBeenCalledWith('https://audio.qurancdn.com/wbw/001_002_001.mp3', expect.anything())
    expect(said).toEqual([])
  })
  it('reads a word with no recording in the device voice', async () => {
    expect(canSay(100999)).toBe(true)
    await sayWord(100999, 'التَّحِيَّاتُ')
    expect(said).toEqual(['التَّحِيَّاتُ'])
  })
  it('still speaks on an iPhone whose voice list is not loaded yet', async () => {
    const langs: string[] = []
    vi.stubGlobal('speechSynthesis', { getVoices: () => [], cancel: () => {}, speak: (u: { text: string; lang: string; onend?: () => void }) => { said.push(u.text); langs.push(u.lang); setTimeout(() => u.onend?.(), 0) } })
    await sayWord(100999, 'غَيْرُكَ')
    expect(said).toEqual(['غَيْرُكَ'])
    expect(langs).toEqual(['ar-SA'])
  })
  it('is silent (and says so) on a device with voices but none Arabic', () => {
    vi.stubGlobal('speechSynthesis', { getVoices: () => [{ lang: 'en-US' }], cancel: () => {}, speak: () => {} })
    expect(canSay(100999)).toBe(false)
  })
  it('stays quiet when audio is off', async () => {
    setLessonQuiet(true)
    await sayWord(100999, 'آمِين')
    expect(said).toEqual([])
  })
  it('plays word by word through spoken words too', async () => {
    const steps: number[] = []
    await playSequence([{ key: 'a', text: 'التَّحِيَّاتُ' }, { key: 'b', text: 'لِلَّهِ' }, { key: 'c', text: 'وَالصَّلَوَاتُ' }], i => steps.push(i), 0)
    expect(said).toEqual(['التَّحِيَّاتُ', 'لِلَّهِ', 'وَالصَّلَوَاتُ'])
    expect(steps).toEqual([0, 1, 2, -1])
  })
  // a fake Web Audio that "plays" at once and records which part of the clip was asked for
  const audio = (ok: boolean, played: (number | undefined)[][]) => {
    vi.stubGlobal('fetch', vi.fn(async () => ok ? { ok: true, arrayBuffer: async () => new ArrayBuffer(8) } : { ok: false, status: 404 }))
    const gain = { gain: { setValueAtTime() {}, linearRampToValueAtTime() {} }, connect: (x: unknown) => x }
    // (the audio context is made once per page: the same object is changed)
    Object.assign(getCtx(), { state: 'running', currentTime: 0, destination: {}, createGain: () => gain, decodeAudioData: async () => ({ duration: 30 }),
      createBufferSource: () => { const src = { buffer: null, onended: () => {}, connect: (x: unknown) => x, stop() {}, start: (_at?: number, from?: number, len?: number) => { played.push([from, len]); setTimeout(() => src.onended(), 60) } }; return src } })
  }
  const LINES: SeqItem[] = [{ key: 'r0', url: 'u', from: 1, to: 1.02 }, { key: 'r1', url: 'u', from: 1.02, to: 1.05, join: true }, { key: 'r2', url: 'u', from: 20, to: 21 }]
  it('reads lines that follow each other in one go, moving the highlight', async () => {
    vi.stubGlobal('AudioContext', class {})
    const played: (number | undefined)[][] = [], steps: number[] = []
    audio(true, played)
    await playSequence(LINES, i => steps.push(i), 0)
    expect(played.map(x => x.map(y => +y!.toFixed(2)))).toEqual([[1, 0.05], [20, 1]])
    expect(steps).toEqual([0, 1, 2, -1])
  })
  it('falls back to word by word when the recording cannot be loaded', async () => {
    vi.stubGlobal('AudioContext', class {})
    const played: (number | undefined)[][] = [], fallback = vi.fn()
    audio(false, played)
    await playSequence(LINES.map(x => ({ ...x, url: 'gone' }) as SeqItem), () => {}, 0, fallback)
    expect(fallback).toHaveBeenCalledOnce(); expect(played).toEqual([])
  })
})
