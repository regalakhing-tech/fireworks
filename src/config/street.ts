import { state } from './fireworks'

export const streetDuration = 20
export const drop = 16
export const launches = [0.5, 4.5, 8.5, 12.5, 15].map((start) => ({
  start,
  impact: Math.min(start + 1.5, drop),
}))
export const fountainSeconds = 18.7
let clock: AudioContext | undefined
export function beginStreet(ctx: AudioContext) {
  clock = ctx
  state.sideStart = ctx.currentTime
}
export function streetTime() {
  return clock && state.sideStart >= 0 ? clock.currentTime - state.sideStart : 100
}

// One timeline drives the paper tubes, sparks and sound of each pop.
const times = [
  1,
  2,
  3,
  3.5,
  ...Array.from({ length: 16 }, (_, i) => 4 + i * 0.5),
  ...Array.from({ length: 12 }, (_, i) => 12 + i * 0.25),
  ...Array.from({ length: 9 }, (_, i) => 15 + i * 0.125),
]
export const pops = times.map((time, i) => {
  const u = i / (times.length - 1)
  return {
    time,
    x: -0.59 + 0.84 * u,
    z: 0.07 * Math.sin(6.2 * u),
  }
})
