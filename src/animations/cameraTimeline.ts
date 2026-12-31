import * as T from 'three'
import { layout, state, mix, V, ease, clamp } from '../config/fireworks'
import { walk } from './characterTimeline'
const cameraPath = new T.CatmullRomCurve3([
  V(-3.7, 1.52, 8.5),
  V(-3.35, 1.07, 7.75),
  V(-2.84, 1.34, 8.61),
  V(-3.74, 1.55, 7.93),
  V(-4.94, 1.64, 7.98),
  V(-5.45, 1.68, 7.27),
])
const orbitPath = new T.CatmullRomCurve3([
  V(0, -2.5, 7.2),
  V(4, -1, 4),
  V(5, 0, -2),
  V(0, 1, -6),
  V(-5, 0.44, -3),
  V(-4, -0.2, 3),
  V(1.55, 0.06, 2.54),
  V(2.36, 0, 2.85),
  V(4, 2.14, 9.12),
])
const orient = new T.Quaternion(),
  matrix = new T.Matrix4(),
  up = V(0, 1, 0)
export const startPoint = V(-0.29, -0.03, -2.89)
export const endPoint = V(2.51, 2.13, 1.15)
export const flightPath = new T.CatmullRomCurve3([
  startPoint,
  V(0.03, 0.6, -2.45),
  V(0.85, 1.36, -1.74),
  V(1.81, 1.95, -0.6),
  endPoint,
])
export function updateCamera(cam: T.PerspectiveCamera, aspect: number, dt: number) {
  const { y, step, s, h, narrow } = layout(aspect)
  const { hover, selected, t, reduced } = state
  const f = selected >= 0 ? selected : hover,
    x = f < 0 || f === 3 ? 0 : (f - 1) * step
  const k = (selected >= 0 ? 0.065 : hover >= 0 ? 0.021 : 0) * (narrow ? 0.38 : 1)
  const a = 1 - Math.exp(-dt * 6)
  state.focus = mix(state.focus, k, a)
  state.chosen = mix(state.chosen, x * k * 1.52, a)
  const eye = V(state.chosen, y - state.focus * 0.45, 11 * (1 - state.focus)),
    look = V(state.chosen, y - state.focus * 0.45, 0)
  const rocket = state.rocket,
    all = selected === 3
  const u = clamp((t - 9) / 2)
  rocket.set(x, 24 * u * u + Math.max(0, t - 11) * 3.6, 0)
  walk(aspect)
  const mobile = aspect < 0.95
  if (t >= 0 && t < 16.35) {
    const boy = state.boy.clone().add(V(0, 1.46 + 0.04 * ease((t - 3.64) / 0.76), 0))
    const track = cameraPath.getPoint(ease((t - 0.76) / 3.8))
    if (mobile)
      track
        .sub(boy)
        .multiplyScalar(1.28)
        .add(boy)
        .lerp(boy.clone().add(V(1.48, 0.33, 4.61)), 1 - ease((t - 2.43) / 1.36))
    const start = ease(t / (mobile ? 0.83 : 1.19))
    eye.lerp(track, start)
    look.lerp(boy, start)
    const aim = ease((t - 4.67) / 1.21)
    const dist =
      (all ? Math.max(9.84, ((2 * step + 2.7 * s) * 1.72) / aspect) : (mobile ? 7.23 : 6.24) * s) *
      (7 / h)
    const offset = V(0.12, 1.72 * s, dist)
    eye.lerp(rocket.clone().add(offset), aim)
    look.lerp(rocket.clone().add(V(0, 1.65 * s, 0)), aim)
    const retreat = ease((t - 6.02) / 0.76) - ease((t - 7.82) / 0.98)
    eye.lerp(mobile ? V(-0.69, 2.35, 12) : V(0.4, 2.24, 10.47), retreat)
    look.lerp(mobile ? V(-3.07, 1.55, 6.2) : V(-2.43, 1.52, 4.51), retreat)
    const launch = ease((t - 8.53) / 2.47)
    eye.lerp(
      rocket
        .clone()
        .add(
          V(
            0,
            1.61 * s - 2.5,
            all ? Math.max(10, (((2 * step + 2.7 * s) * 1.74) / aspect) * (7 / h)) : 7.2,
          ),
        ),
      launch,
    )
    look.lerp(rocket.clone().add(V(0, 1.61 * s, 0)), launch)
    if (t >= 11) {
      const q = clamp((t - 11) / 5.35)
      const orbit = reduced ? V(1, 0.12, 7.2) : orbitPath.getPoint(q)
      orbit.applyAxisAngle(up, 0.15 * (t - 9) * ease(q * 3))
      if (mobile && !all) orbit.multiplyScalar(1 + 0.15 * ease(q * 5))
      if (all)
        orbit.set(0, -2.5 + q * 4, Math.max(10, (((2 * step + 2.7 * s) * 1.74) / aspect) * (7 / h)))
      eye
        .copy(rocket)
        .add(V(0, 1.61 * s, 0))
        .add(orbit)
      look.copy(rocket).add(V(0, 1.61 * s, 0))
    }
    if (!reduced && t > 6 && t < 9.5) {
      const shake = 0.009 * ease((t - 6) / 3) + 0.053 * Math.exp(-((t - 9.07) ** 2) * 35)
      eye.x += shake * Math.sin(t * 113)
      eye.y += shake * Math.cos(t * 99)
    }
  } else if (t >= 16.35) {
    const reveal = ease((t - 16.35) / 4.65),
      wide = ease((t - 21.4) / 3.3),
      galaxy = ease((t - 25) / 5),
      end = ease((t - 31.8) / 5.6)
    const ratio = (Math.max(1, 1 / aspect) * 7) / h
    eye.set(
      -1.6 * (1 - reveal),
      7.84 - 5.66 * reveal,
      6.65 + 3.61 * reveal + 1.3 * wide + 2 * galaxy + 1.1 * end,
    )
    look
      .set(0, -0.84, -2.41)
      .lerp(V(1.04, 0.81, -0.8), reveal)
      .lerp(V(2.31, 1.82, 1), wide)
      .lerp(V(0, 1.08, 0), galaxy)
    // Center the three portraits before they open, then ease back into the logo orbit.
    const trio = all ? ease((t - 19.6) / 2.7) * (1 - ease((t - 26) / 4)) : 0
    look.x = mix(look.x, endPoint.x, trio)
    eye.x = mix(2.16 * wide * (1 - galaxy), endPoint.x, trio)
    eye
      .sub(look)
      .multiplyScalar(ratio * (1 + (all ? 0.22 : 0) * (1 - galaxy) + 0.15 * trio))
      .add(look)
  }
  matrix.lookAt(eye, look, up)
  orient.setFromRotationMatrix(matrix)
  if ((t >= 11 && t < 16.35) || t < 0.04 || (t >= 16.35 && t < 16.6) || dt > 0.18)
    cam.quaternion.copy(orient)
  else cam.quaternion.slerp(orient, 1 - Math.exp(-dt * 42))
  cam.position.copy(eye)
}
