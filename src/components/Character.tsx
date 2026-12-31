import * as T from 'three'
import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { ease, state, mix, random, layout } from '../config/fireworks'
import { paint, botPrint, halo } from './materials'
import { walk } from '../animations/characterTimeline'
import { Glow } from '../effects/Sparks'
type XYZ = [number, number, number]
const skin = '#b96640',
  orange = '#fd5017',
  hair = '#160f1b',
  shorts = '#141629'
function Ball({
  p,
  s,
  c,
  r = [0, 0, 0],
  shine = 0.53,
}: {
  p: XYZ
  s: XYZ
  c: string
  r?: XYZ
  shine?: number
}) {
  return (
    <mesh position={p} scale={s} rotation={r} castShadow>
      <sphereGeometry args={[1, 24, 16]} />
      <meshStandardMaterial color={c} roughness={shine} />
    </mesh>
  )
}
function Stroke({ p, c, w }: { p: XYZ[]; c: string; w: number }) {
  const curve = useMemo(() => new T.CatmullRomCurve3(p.map((v) => new T.Vector3(...v))), [p])
  return (
    <mesh>
      <tubeGeometry args={[curve, 12, w, 7, false]} />
      <meshStandardMaterial color={c} />
    </mesh>
  )
}
const print = paint(256, 256, (c) => botPrint(c, 128, 128, 20, '#fff4df'))
const jerseyPrint = () =>
  paint(640, 512, (c) => {
    c.textAlign = 'center'
    c.lineJoin = 'round'
    c.strokeStyle = '#661e16'
    c.lineWidth = 20
    c.fillStyle = '#fff6cf'
    c.font = '190px Anton'
    for (const [i, name] of ['DARIO', 'AMODEI'].entries()) {
      const y = 207 + i * 217
      c.strokeText(name, 320, y, 585)
      c.fillText(name, 320, y, 585)
    }
    c.fillRect(95, 463, 450, 13)
  })
const locks = Array.from({ length: 15 }, (_, j) => {
  const rnd = random(5001 + j * 684)
  return [rnd(), rnd(), rnd(), rnd()]
})
function Head() {
  const eyes = useRef<T.Group>(null!),
    head = useRef<T.Group>(null!)
  useFrame((_, dt) => {
    if (state.t >= 10) return
    const { t, idle, hover, selected } = state
    const aim = hover < 0 ? selected : hover
    const look = t >= 0 ? -0.12 : aim < 0 ? Math.sin(idle * 0.65) * 0.19 : aim * 0.155 + 0.11
    head.current.rotation.y = mix(head.current.rotation.y, look, 1 - Math.exp(-dt * 6))
    head.current.rotation.x =
      -0.064 -
      Math.sin(idle * 1.7) * 0.035 +
      0.39 * (ease(t - 3.4) - ease(t - 4.84)) -
      0.65 * ease(t - 8.61)
    head.current.rotation.z = 0.04 * Math.cos(idle * 1.42) + (aim >= 0 && t < 0 ? 0.095 : 0)
    eyes.current.scale.y = 1 - 0.96 * Math.pow(Math.max(0, Math.cos(idle * 1.84)), 280)
  })
  return (
    <group position-y={1.71} ref={head}>
      <group position-y={0.405}>
        <Ball p={[0, 0, 0]} s={[0.619, 0.62, 0.586]} c={skin} />

        {[-1, 1].map((d) => (
          <group key={d}>
            <Ball p={[d * 0.59, -0.09, -0.01]} s={[0.132, 0.164, 0.111]} c={skin} />
            <Ball p={[d * 0.639, -0.087, 0.067]} s={[0.067, 0.084, 0.042]} c="#a3492c" />
            <Stroke
              p={[
                [d * 0.11, 0.158, 0.55],
                [d * 0.227, 0.204, 0.514],
                [d * 0.35, 0.161, 0.446],
              ]}
              w={0.026}
              c={hair}
            />
          </group>
        ))}
        <group ref={eyes} position-y={-0.041}>
          {[-1, 1].map((d) => (
            <group key={d} position={[d * 0.236, 0, 0.521]} rotation-y={d * 0.32}>
              <Ball p={[0, 0, 0]} s={[0.126, 0.159, 0.064]} c="#fff2de" />
              <Ball p={[0.01, 0.006, 0.044]} s={[0.098, 0.138, 0.054]} c="#32191c" shine={0.17} />
              <Ball p={[0.019, 0.018, 0.065]} s={[0.078, 0.11, 0.042]} c="#100c19" shine={0.22} />
              <Ball p={[-0.014, 0.074, 0.104]} s={[0.028, 0.029, 0.009]} c="#fff" />
              <Ball p={[0.045, -0.031, 0.104]} s={[0.012, 0.012, 0.006]} c="#fff" />
            </group>
          ))}
        </group>
        <Ball p={[0, -0.15, 0.568]} s={[0.073, 0.055, 0.055]} c="#c77349" />
        <Stroke
          p={[
            [0.139, -0.26, 0.511],
            [0, -0.32, 0.522],
            [-0.139, -0.26, 0.511],
          ]}
          c="#471c21"
          w={0.016}
        />
        <Ball p={[0, -0.309, 0.514]} s={[0.123, 0.061, 0.023]} c="#421520" r={[0.35, 0, 0]} />
        <Ball p={[0, -0.33, 0.516]} s={[0.075, 0.026, 0.016]} c="#f26a62" />
        <Stroke
          c="#fff0dc"
          w={0.015}
          p={[
            [-0.098, -0.276, 0.519],
            [0, -0.288, 0.534],
            [0.098, -0.276, 0.519],
          ]}
        />
        <Ball p={[0, 0.297, -0.036]} s={[0.64, 0.404, 0.564]} c={hair} />
        <mesh scale={[0.659, 0.668, 0.625]} castShadow>
          <sphereGeometry args={[1, 36, 20, Math.PI - 0.04, Math.PI + 0.08, 0, 2.13]} />
          <meshStandardMaterial color={hair} roughness={0.46} />
        </mesh>
        {locks.slice(0, 10).map(([a, b], i) => {
          const angle = (i - 4.5) * 0.3
          return (
            <Ball
              key={i}
              p={[0.535 * Math.sin(angle), -0.225 - 0.03 * b, -0.504 * Math.cos(angle)]}
              s={[0.133, 0.168 + 0.05 * a, 0.119]}
              c={hair}
              r={[-0.21, -angle, 0.26]}
            />
          )
        })}
        {[-1, 1].map((d) => (
          <Ball
            key={d}
            p={[d * 0.561, 0.212, 0.03]}
            s={[0.095, 0.284, 0.3]}
            c={hair}
            r={[0, 0, 0.2 * d]}
          />
        ))}
        {locks.map(([a, b, h, k], j) => {
          const x = (j / 14 - 0.5) * 1.14
          return (
            <Ball
              key={j}
              p={[x, 0.46 - 0.213 * (x * x * 3) + h * 0.088, 0.486 - 0.99 * x * x]}
              s={[0.13 + 0.061 * k, 0.26 + a * 0.12, 0.146 + b * 0.06]}
              c={j % 3 ? '#14101a' : '#1e1520'}
              r={[0.22, a * 0.5, x > 0.31 ? 0.62 : -0.37 - b * 0.62]}
              shine={0.34}
            />
          )
        })}
        <Ball p={[-0.09, 0.725, -0.056]} s={[0.09, 0.27, 0.109]} c={hair} r={[0.37, 0, 0.86]} />
      </group>
    </group>
  )
}
function Limb({ side, leg }: { side: number; leg?: boolean }) {
  const top = useRef<T.Bone>(null!),
    bottom = useRef<T.Bone>(null!),
    foot = useRef<T.Group>(null!),
    remote = useRef<T.Group>(null!)
  useFrame(({ size }) => {
    if (state.t >= 10) return
    const { phase, stride, moving } = walk(size.width / size.height)
    const { idle, t } = state
    const a = phase + (side < 0 ? Math.PI : 0)
    if (leg) {
      // Two-bone solve with a linear stance phase and a lifted return arc.
      const u = (a / Math.PI) % 2,
        dz = stride * moving * (u < 1 ? 0.5 - u : ease(u - 1) - 0.5)
      const lift = u < 1 ? 0 : Math.sin((u - 1) * Math.PI) * 0.16 * moving
      const dy = 0.65 + moving * 0.035 * Math.sin(phase) ** 2 - lift
      const bend = Math.acos(Math.min(1, Math.hypot(dy, dz) / 0.732))
      top.current.rotation.x = -Math.atan2(dz, dy) - bend
      bottom.current.rotation.x = 2 * bend
      foot.current.rotation.x = -top.current.rotation.x - 2 * bend + lift
    } else {
      const scratch = side === -1 && t < 0 ? ease((Math.sin(idle * 0.71) - 0.85) / 0.15) : 0
      const ears = ease((t - 7.24) / 0.58) - ease((t - 9.61) / 0.48)
      const press = side === 1 ? ease((t - 3.71) / 0.57) - ease((t - 5.47) / 0.45) : 0
      const raise = ears + scratch + ease((t - 10) / 0.46)
      top.current.rotation.z = side * (0.25 + 0.054 * Math.cos(idle * 2) + raise * 1.85)
      top.current.rotation.x = side * Math.cos(phase) * 0.68 * moving - 0.12 - press * 1.22
      bottom.current.rotation.z = side * (raise * 1.69 + scratch * 0.17)
      bottom.current.rotation.x = -0.19 - press * (0.69 - 0.4 * Math.exp(-((t - 4.67) ** 2) * 100))
      if (remote.current) remote.current.visible = t > 3.7 && t < 5.9
    }
  })
  return (
    <bone ref={top} position={[side * (leg ? 0.168 : 0.347), leg ? 0.78 : 1.447, 0]}>
      {leg ? (
        <>
          <Ball p={[0, -0.226, 0]} s={[0.102, 0.239, 0.101]} c={skin} />
          <mesh position-y={-0.127}>
            <cylinderGeometry args={[0.166, 0.178, 0.376, 24]} />
            <meshStandardMaterial color={shorts} />
          </mesh>
        </>
      ) : (
        <>
          <Ball p={[0, -0.204, 0]} s={[0.091, 0.224, 0.092]} c={skin} />
          <Ball p={[0, -0.065, 0]} s={[0.152, 0.171, 0.18]} c={orange} />
          <mesh position-y={-0.16}>
            <cylinderGeometry args={[0.15, 0.161, 0.178, 24]} />
            <meshStandardMaterial color={orange} />
          </mesh>
        </>
      )}
      <bone ref={bottom} position-y={leg ? -0.366 : -0.353}>
        <Ball p={[0, -0.143, 0]} s={leg ? [0.1, 0.233, 0.104] : [0.088, 0.223, 0.089]} c={skin} />
        {leg ? (
          <group position-y={-0.366} ref={foot}>
            <Ball p={[0, -0.034, 0.056]} s={[0.127, 0.073, 0.201]} c={skin} />
            <Ball p={[0, -0.095, 0.067]} s={[0.145, 0.039, 0.23]} c="#112441" />
            <Stroke
              p={[
                [-0.126, -0.063, 0.05],
                [0, 0.032, 0.13],
                [0.124, -0.065, 0.054],
              ]}
              c="#2b98e6"
              w={0.025}
            />
          </group>
        ) : (
          <>
            <Ball p={[0, -0.312, 0]} s={[0.105, 0.135, 0.107]} c={skin} />
            <Ball p={[-side * 0.07, -0.301, 0.075]} s={[0.051, 0.069, 0.051]} c={skin} />
            {side > 0 && (
              <group ref={remote} position={[0, -0.355, 0.098]}>
                <mesh>
                  <boxGeometry args={[0.18, 0.295, 0.118]} />
                  <meshStandardMaterial color="#21365c" />
                </mesh>
                <Ball p={[0, -0.07, 0.066]} s={[0.069, 0.069, 0.04]} c="#ff6012" />
                <Glow at={[0, -0.069, 0.097]} color="#ff8722" size={0.58} />
              </group>
            )}
          </>
        )}
      </bone>
    </bone>
  )
}
export default function Character() {
  const jersey = useMemo(jerseyPrint, [])
  const root = useRef<T.Group>(null!),
    torso = useRef<T.Bone>(null!),
    skeleton = useRef<T.Group>(null!)
  useFrame(({ size }) => {
    const { scale, phase, moving, yaw } = walk(size.width / size.height)
    const { idle, t } = state
    root.current.position.copy(state.boy)
    root.current.rotation.y = yaw
    root.current.scale.setScalar(scale)
    skeleton.current.position.y =
      moving * 0.035 * Math.sin(phase) ** 2 + (t > 9.6 ? 0.41 * Math.abs(Math.sin((t - 9.6) * 5)) : 0)
    torso.current.rotation.z = Math.sin(idle * 1.62) * 0.019 + Math.sin(phase) * 0.044 * moving
    torso.current.scale.y = 1 + Math.sin(idle * 2.3) * 0.008
  })
  return (
    <group ref={root}>
      <mesh position-y={0.012} rotation-x={-Math.PI / 2}>
        <planeGeometry args={[2.17, 1.32]} />
        <meshBasicMaterial transparent map={halo} color="#000008" opacity={0.94} depthWrite={false} />
      </mesh>
      <group ref={skeleton}>
        <Limb side={1} leg />
        <Limb side={-1} leg />
        <bone ref={torso}>
          <Ball p={[0, 1.58, 0]} s={[0.175, 0.225, 0.17]} c={skin} />
          <Ball p={[0, 0.82, 0]} s={[0.346, 0.222, 0.247]} c={shorts} />
          <mesh position-y={1.17} scale-z={0.784} castShadow>
            <cylinderGeometry args={[0.342, 0.435, 0.749, 40]} />
            <meshStandardMaterial color={orange} />
          </mesh>
          <Ball p={[0, 1.47, 0]} s={[0.36, 0.147, 0.27]} c={orange} />
          <mesh position-y={1.165} scale-z={0.784}>
            <cylinderGeometry args={[0.365, 0.428, 0.506, 28, 1, true, Math.PI - 0.835, 1.67]} />
            <meshBasicMaterial map={jersey} transparent depthWrite={false} />
          </mesh>

          <mesh position={[0, 1.165, 0.317]} rotation-x={0.095}>
            <planeGeometry args={[0.46, 0.46]} />
            <meshBasicMaterial map={print} transparent depthWrite={false} />
          </mesh>
          <Limb side={1} />
          <Limb side={-1} />
          <Head />
        </bone>
      </group>
    </group>
  )
}
export function Bot() {
  const root = useRef<T.Group>(null!),
    feet = useRef<T.Group>(null!)
  useFrame(({ size }) => {
    if (state.t >= 10) return
    const { idle: t } = state,
      a = size.width / size.height
    const { w, narrow } = layout(a)
    const step = Math.sin(t * 0.585),
      sc = narrow ? Math.min(0.32, w * 0.064) : Math.min(0.77, w * 0.063)
    root.current.position.set(
      narrow ? w * 0.135 + step * 0.112 : Math.min(w * 0.34, 4.56) + step * 0.262,
      0.012,
      narrow ? 6.08 : 0.51 + Math.sin(0.87 * t) * 0.24,
    )
    root.current.rotation.y = -0.41 + 0.35 * Math.cos(0.585 * t)
    root.current.scale.setScalar(sc)
    feet.current.children.forEach((f, i) => {
      f.position.y = 0.115 + 0.076 * Math.max(0, Math.sin(t * 12 + i * Math.PI))
      f.rotation.x = Math.cos(t * 12 + i * Math.PI) * 0.46
    })
    root.current.children[1].position.y = 0.46 + Math.sin(12 * t) * 0.021
  })
  return (
    <group ref={root}>
      <group ref={feet}>
        {[-0.39, -0.19, 0.19, 0.39].map((x) => (
          <mesh position-x={x} key={x}>
            <boxGeometry args={[0.113, 0.257, 0.29]} />
            <meshStandardMaterial color="#e65226" />
          </mesh>
        ))}
      </group>
      <group>
        <mesh>
          <boxGeometry args={[1.018, 0.512, 0.477]} />
          <meshStandardMaterial color="#ff6c35" emissive="#8f2c08" />
        </mesh>
        {[-1, 1].map((d) => (
          <group key={d}>
            <mesh position={[d * 0.247, 0.024, 0.245]}>
              <boxGeometry args={[0.079, 0.18, 0.022]} />
              <meshBasicMaterial color="#180f1b" />
            </mesh>
            <mesh position={[d * 0.581, -0.058, 0]}>
              <boxGeometry args={[0.16, 0.213, 0.356]} />
              <meshStandardMaterial color="#fc6c2c" />
            </mesh>
          </group>
        ))}
      </group>
      <mesh position-y={0.001} rotation-x={-1.57}>
        <planeGeometry args={[2.15, 1.05]} />
        <meshBasicMaterial color="#100615" map={halo} transparent depthWrite={false} />
      </mesh>
    </group>
  )
}
