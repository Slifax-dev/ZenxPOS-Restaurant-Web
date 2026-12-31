// The tick heard when a dish is added, as in the mobile app. The choice stays on this computer.
import { useState } from 'react'
import tick from '../../../assets/ticksound.wav'

const KEY = 'orderSound'
const DEFAULTS = { enabled: true, volume: 40 }
const audio = typeof Audio === 'undefined' ? null : new Audio(tick)

const saved = () => {
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY)) }
  } catch {
    return DEFAULTS
  }
}

const playAt = (volume) => {
  if (!audio) return
  audio.volume = volume / 100
  audio.currentTime = 0 // restart, so quick taps are all heard
  audio.play().catch(() => {}) // the browser may refuse; the order still works
}

export default function useOrderSound() {
  const [sound, setSound] = useState(saved)

  const set = (change) => {
    const next = { ...sound, ...change }
    setSound(next)
    try {
      localStorage.setItem(KEY, JSON.stringify(next))
    } catch { /* private window: the choice is just not remembered */ }
    if (next.enabled) playAt(next.volume) // a sample of the new setting
  }

  return { ...sound, set, play: () => sound.enabled && playAt(sound.volume) }
}
