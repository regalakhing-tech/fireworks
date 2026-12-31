import gsap from 'gsap'
import { state } from '../config/fireworks'
import { cue } from '../audio'
// Keep the countdown synced to the audio clock if a slow device drops a frame.
gsap.ticker.lagSmoothing(0)
export let current: gsap.core.Timeline
export const duration = 37.4
export function play(count: (n: number) => void, end: () => void) {
  state.t = 0
  const tl = gsap.timeline({ onComplete: end })
  tl.to(state, { t: duration, duration, ease: 'none' }, 0)
  for (const t of [6, 7, 8, 9]) tl.call(() => count(9 - t), [], t)
  for (const t of [
    0.95, 1.42, 1.87, 2.24, 2.66, 3.19, 4.6, 4.92, 5.9, 6, 7, 8, 9, 11, 15.6, 20.6, 21.4, 21.86, 22.32,
    22.43, 23, 23.74, 24.43, 26.4, 27.1, 28.3, 29.1, 29.48, 30.4, 32.4, 33.3, 34.7, 35.6, 36.7,
  ])
    tl.call(() => cue(t), [], t)
  current = tl
  return tl
}
