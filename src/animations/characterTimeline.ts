import { state, ease, mix, layout } from '../config/fireworks'
export function walk(aspect: number) {
  const { boyX, boyZ, boySize } = layout(aspect),
    { t } = state
  const p = ease((t - 0.55) / 3.36),
    r = ease((t - 6.14) / 1.57)
  const x = mix(boyX, -3.42, p) + 0.42 * r,
    z = mix(boyZ, 4.54, p) + 2 * r
  const scale = mix(boySize, 1, ease(t / 1.6))
  const distance = Math.hypot(boyX + 3.42, 4.54 - boyZ),
    steps = Math.round(distance / 0.476)
  const phase = (steps * p + 4 * r) * Math.PI
  const facing = Math.atan2(-3.42 - boyX, 4.54 - boyZ)
  const yaw =
    mix(mix(0.49, facing, ease((t - 0.32) / 0.52)), 2.54, ease((t - 3.38) / 0.7)) -
    2.34 * (ease((t - 5.89) / 0.47) - ease((t - 7.28) / 0.6))
  state.boy.set(x, 0, z)
  return {
    scale,
    phase,
    yaw,
    stride: t > 5 ? 0.51 : distance / steps,
    moving: Math.min(1, Math.sin(Math.PI * p) * 4 + Math.sin(Math.PI * r) * 4),
  }
}
