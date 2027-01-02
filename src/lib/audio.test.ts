import { afterEach, describe, expect, it, vi } from 'vitest'
import { getCtx, playSequence, playWord, registerClips, setLessonQuiet, type SeqItem } from './audio'

afterEach(() => { vi.unstubAllGlobals(); setLessonQuiet(false) })

describe('only recordings are played', () => {
  it('a word with no recording is silent: no phone voice, no download', async () => {
    const speak = vi.fn(), fetch = vi.fn()
    vi.stubGlobal('speechSynthesis', { getVoices: () => [{ lang: 'ar-SA' }], cancel: () => {}, speak }); vi.stubGlobal('fetch', fetch)
    await playWord(100999)
    expect(speak).not.toHaveBeenCalled(); expect(fetch).not.toHaveBeenCalled()
  })
  it('uses the recitation clip when there is one', async () => {
    const fetch = vi.fn(async () => ({ ok: false, status: 404 }))
    vi.stubGlobal('fetch', fetch)
    vi.stubGlobal('AudioContext', class { state = 'running'; decodeAudioData() { return Promise.reject(new Error('no')) } })
    registerClips([[100001, 'wbw/001_002_001.mp3']])
    await playWord(100001)
    expect(fetch).toHaveBeenCalledWith('https://audio.qurancdn.com/wbw/001_002_001.mp3', expect.anything())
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
  it('says so and stops when the recording cannot be loaded', async () => {
    vi.stubGlobal('AudioContext', class {})
    const played: (number | undefined)[][] = [], onFail = vi.fn()
    audio(false, played)
    await playSequence(LINES.map(x => ({ ...x, url: 'gone' })), () => {}, 0, onFail)
    expect(onFail).toHaveBeenCalledOnce(); expect(played).toEqual([])
  })
})
