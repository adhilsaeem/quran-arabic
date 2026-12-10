// Feedback sounds made with WebAudio (no files to download), plus haptics and Arabic text-to-speech.
import { getCtx } from './audio'
import { getState } from './store'

function tone(freq: number, at: number, dur: number, type: OscillatorType = 'sine', vol = 0.18) {
  const ctx = getCtx()
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + at
  o.type = type; o.frequency.value = freq
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t + dur)
  o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + dur + 0.02)
}
const SOUNDS = {
  right: () => { tone(660, 0, 0.12); tone(990, 0.08, 0.18) },
  wrong: () => { tone(200, 0, 0.18, 'square', 0.08); tone(150, 0.1, 0.22, 'square', 0.08) },
  combo: () => { tone(784, 0, 0.1); tone(988, 0.07, 0.1); tone(1319, 0.14, 0.2) },
  done: () => { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.1, 0.3)) },
  tap: () => tone(500, 0, 0.04, 'triangle', 0.06),
}
const BUZZ: Record<keyof typeof SOUNDS, number | number[]> = { right: 15, wrong: [40, 40, 40], combo: [15, 30, 15], done: [20, 40, 60], tap: 5 }

export function feedback(kind: keyof typeof SOUNDS) {
  const { sound, haptics, muted } = getState().settings
  try { if (sound && !muted) SOUNDS[kind]() } catch { /* audio blocked */ }
  try { if (haptics) navigator.vibrate?.(BUZZ[kind]) } catch { /* no vibration */ }
}

// ---- Arabic speech for letters and syllables (uses the device's Arabic voice if it has one)
let voice: SpeechSynthesisVoice | null | undefined
function arVoice() {
  if (typeof speechSynthesis === 'undefined') return null
  if (voice === undefined || voice === null) voice = speechSynthesis.getVoices().find(v => v.lang.toLowerCase().startsWith('ar')) ?? null
  return voice
}
if (typeof speechSynthesis !== 'undefined') speechSynthesis.addEventListener?.('voiceschanged', () => { voice = undefined })
export const canSpeak = () => !!arVoice()
export function speak(text: string) {
  const v = arVoice(); if (!v || getState().settings.muted) return false
  speechSynthesis.cancel()
  const u = new SpeechSynthesisUtterance(text); u.voice = v; u.lang = v.lang; u.rate = 0.8
  speechSynthesis.speak(u)
  return true
}
