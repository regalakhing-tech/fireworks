import { random } from './fireworks'

// One timeline drives the paper tubes, sparks and sound of each pop.
const rand = random(951)
export const pops = Array.from({ length: 42 }, (_, i) => {
  const u = i / 41
  return {
    time: 0.4 + 3.4 * u - 0.64 * u * u + (rand() - 0.5) * 0.038,
    x: -0.59 + 0.84 * u,
    z: 0.07 * Math.sin(6.2 * u),
  }
})
export const fountainSeconds = 4.8
