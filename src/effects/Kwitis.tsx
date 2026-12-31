import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as T from 'three'
import { layout, random, state } from '../config/fireworks'
import { launches, streetTime } from '../config/street'
import { playSide } from '../audio'
import { halo } from '../components/materials'

type Badge = { badge: T.CanvasTexture }
const standX = -0.365
// The origin is the nozzle, shared by the display rocket and the flight trail.
function Kwitis({ badge }: Badge) {
  return (
    <group>
      <mesh position={[0.018, -0.082, -0.015]}>
        <cylinderGeometry args={[0.006, 0.007, 0.238, 8]} />
        <meshStandardMaterial color="#ffd084" />
      </mesh>
      <mesh position-y={0.085}>
        <cylinderGeometry args={[0.041, 0.041, 0.17, 20]} />
        <meshStandardMaterial color="#2150d6" roughness={0.27} metalness={0.2} />
      </mesh>
      <mesh position-y={0.214}>
        <coneGeometry args={[0.056, 0.095, 24]} />
        <meshStandardMaterial color="#ff3438" roughness={0.3} />
      </mesh>
      {['#f7b52a', '#00dc80', '#ffd649', '#ff4c3b', '#66beff', '#ffcf46'].map((color, i) => (
        <mesh key={i} position-y={[0.006, 0.024, 0.034, 0.044, 0.15, 0.167][i]}>
          <cylinderGeometry args={[i === 5 ? 0.057 : 0.042, i === 5 ? 0.057 : 0.042, 0.01, 20]} />
          <meshStandardMaterial
            color={color}
            emissive={color}
            emissiveIntensity={0.42}
            metalness={0.34}
          />
        </mesh>
      ))}
      <sprite position={[0, 0.096, 0.046]} scale={0.121} renderOrder={8}>
        <spriteMaterial map={badge} transparent depthWrite={false} />
      </sprite>
    </group>
  )
}
export function StreetKwitis({ badge }: Badge) {
  const model = useRef<T.Group>(null!)
  useFrame(() => {
    const t = streetTime()
    model.current.visible = state.side !== 2 || t < launches[0].start || t > 19.78
  })
  return (
    <group
      ref={model}
      position={[standX, 0.2, -0.09]}
      rotation-z={0.09}
      onClick={(e) => {
        if (!model.current.visible || state.selected !== -1 || state.t >= 0) return
        e.stopPropagation()
        playSide(2)
      }}
    >
      <Kwitis badge={badge} />
      <mesh position-y={0.094}>
        <boxGeometry args={[0.17, 0.35, 0.1]} />
        <meshBasicMaterial visible={false} />
      </mesh>
    </group>
  )
}

export function KwitisFlight({ badge }: Badge) {
  const group = useRef<T.Group>(null!),
    rocket = useRef<T.Group>(null!),
    tail = useRef<T.Points>(null!)
  const particles = useMemo(() => {
    const rand = random(427)
    return Array.from({ length: 210 }, (_, i) => ({ lag: i / 210, dx: rand() - 0.5, dy: rand() - 0.5 }))
  }, [])
  const positions = useMemo(() => new Float32Array(particles.length * 3), [particles])
  const colors = useMemo(
    () =>
      Float32Array.from(
        particles.flatMap(({ lag }, i) => {
          const c = new T.Color([0xffb036, 0x41ddff, 0xff6944, 0x77ffc3, 0xffffff][i % 5])
          return c.multiplyScalar(1 - lag).toArray()
        }),
      ),
    [particles],
  )
  useFrame(({ size, gl }) => {
    const t = streetTime()
    const index =
      state.side === 2 ? launches.findIndex(({ start, impact }) => t >= start && t < impact) : -1
    group.current.visible = index >= 0
    if (index < 0) return
    const { start, impact } = launches[index]
    const aspect = size.width / size.height
    const { narrow } = layout(aspect)
    const unit = Math.min(0.4 * aspect, 0.49)
    const x0 = standX * unit,
      y0 = -(narrow ? 0.215 : 0.352) + 0.2 * unit
    const u = (t - start) / (impact - start)
    const arc = state.reduced ? 0 : unit * (index % 2 ? 0.53 : -0.28)
    const x = (v: number) => x0 * (1 - v) + Math.sin(Math.PI * v) * arc
    rocket.current.position.set(x(u), y0 * (1 - u), 0)
    rocket.current.rotation.z = -Math.atan2(-x0 + Math.PI * arc * Math.cos(Math.PI * u), -y0)
    rocket.current.scale.setScalar(unit * (0.97 - 0.45 * u) * Math.min(1, (1 - u) * 10))
    const attr = tail.current.geometry.attributes.position
    particles.forEach(({ lag, dx, dy }, i) => {
      const v = Math.max(0, u - lag * 0.38)
      const spread = unit * (0.025 + 0.22 * lag) * Math.min(1, u * 7)
      attr.setXYZ(i, x(v) + dx * spread, y0 * (1 - v) + dy * spread, 0.002)
    })
    attr.needsUpdate = true
    tail.current.geometry.setDrawRange(0, state.reduced ? 40 : particles.length)
    ;(tail.current.material as T.PointsMaterial).size =
      gl.getPixelRatio() * Math.max(7, unit * size.height * 0.042)
  })
  return (
    <group ref={group} visible={false}>
      <group ref={rocket}>
        <Kwitis badge={badge} />
        <sprite scale={0.32} renderOrder={9}>
          <spriteMaterial
            map={halo}
            color="#ffb03e"
            transparent
            blending={T.AdditiveBlending}
            depthWrite={false}
          />
        </sprite>
      </group>
      <points ref={tail} renderOrder={7} frustumCulled={false}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[positions, 3]} />
          <bufferAttribute attach="attributes-color" args={[colors, 3]} />
        </bufferGeometry>
        <pointsMaterial
          sizeAttenuation={false}
          vertexColors
          map={halo}
          transparent
          blending={T.AdditiveBlending}
          depthWrite={false}
        />
      </points>
    </group>
  )
}
