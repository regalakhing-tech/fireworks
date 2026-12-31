import * as T from 'three'
export const rockets = [
  {
    name: 'GOOD BYEE BBM',
    glow: '#369bff',
    body: '#1448bd',
    nose: '#ee182b',
    metal: '#ffb536',
    colors: ['#ff293e', '#338aff', '#fffdfa', '#ffbb30'],
  },
  {
    name: 'KLOD COD',
    glow: '#ff7729',
    body: '#fe6729',
    nose: '#ff5920',
    metal: '#ffe4b4',
    colors: ['#ff6b19', '#ffd76c', '#ff4913', '#fff6df'],
  },
  {
    name: 'DR BROOM',
    glow: '#00ff97',
    body: '#0c3935',
    nose: '#12604d',
    metal: '#819794',
    colors: ['#00ff86', '#caffbc', '#07ffdc', '#3bff44'],
  },
]
export const clamp = (v: number) => Math.min(1, Math.max(0, v))
export const ease = (v: number) => clamp(v) ** 2 * (3 - 2 * clamp(v))
export const mix = T.MathUtils.lerp
export const V = (...p: [number, number, number]) => new T.Vector3(...p)
export function random(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
}
export const state = {
  t: -1,
  idle: 0,
  paused: false,
  sideStart: -100,
  side: 0,
  lowPower: false,
  selected: -1,
  hover: -1,
  reduced: false,
  boy: V(0, 0, 0),
  rocket: V(0, 0, 0),
  focus: 0,
  chosen: 0,
}
export const active = (i: number) => state.selected === 3 || state.selected === i
export function layout(aspect: number) {
  const narrow = aspect < 1.18,
    h = narrow ? Math.max(7, 4.05 / aspect) : 7,
    w = h * aspect
  const s = narrow ? Math.min(0.706, w / 6.7) : Math.min(0.907, w / 10.9)
  const step = narrow ? Math.min(2.25, w * 0.296) : Math.min(2.55, w * 0.202)
  return {
    h,
    w,
    narrow,
    s,
    step,
    y: h * (narrow ? 0.147 : 0.288),
    boyX: narrow ? -w * 0.152 : -Math.min(w * 0.33, 4.85),
    boyZ: narrow ? 6.1 : 0.45,
    boySize: narrow ? Math.min(0.17, w / 23) : Math.min(s, w * 0.076),
  }
}
export const lightDevice = innerWidth < 760 || navigator.hardwareConcurrency < 6
