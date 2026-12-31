import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { canSay, playSequence, registerClips, sayWord, setLessonQuiet } from './audio'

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
})
