import * as T from 'three'
import { useFrame } from '@react-three/fiber'
import { useRef, useMemo } from 'react'
import { active, layout, random, rockets, state } from '../config/fireworks'
import { Glow } from './Sparks'
import { halo } from '../components/materials'
export default function Trail({ i }: { i: number }) {
  const group = useRef<T.Group>(null!),
    sparks = useRef<T.Points>(null!)
  const n = 1200
  const [xyz, params] = useMemo(() => {
    const r = random(201)
    return [
      new Float32Array(n * 3),
      Array.from({ length: n }, () => [r() * 6.28, r(), r(), r()]),
    ] as const
  }, [])
  useFrame(({ size }) => {
    const { t, rocket } = state,
      { step, s } = layout(size.width / size.height)
    group.current.visible = active(i) && t >= 9 && t < 16.35
    if (!group.current.visible) return
    group.current.position.set((i - 1) * step, rocket.y, 0)
    group.current.scale.set(s, 1, s)
    const time = Math.min(2, t - 9) + Math.max(0, t - 11) * 0.15
    for (let j = 0; j < n; j++) {
      const [a, b, c, d] = params[j]
      const u = (b + time * (1 + d)) % 1,
        r = 0.31 * c + u * (0.71 + d * 1.52)
      xyz[j * 3] = Math.sin(a) * r
      xyz[j * 3 + 1] = -u * u * 22
      xyz[j * 3 + 2] = Math.cos(a) * r
    }
    sparks.current.geometry.attributes.position.needsUpdate = true
  })
  return (
    <group ref={group}>
      <points ref={sparks} frustumCulled={false}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[xyz, 3]} />
        </bufferGeometry>
        <pointsMaterial
          size={0.189}
          transparent
          map={halo}
          opacity={0.87}
          color="#ffb53a"
          depthWrite={false}
          blending={T.AdditiveBlending}
        />
      </points>
      <mesh position-y={-2.54}>
        <cylinderGeometry args={[0.257, 0.001, 5.28, 16]} />
        <meshBasicMaterial
          transparent
          opacity={0.42}
          color="#ffda86"
          blending={T.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
      {Array.from({ length: 16 }, (_, j) => (
        <Glow
          key={j}
          at={[0, -j * 0.504, 0]}
          color={j < 3 ? '#fff9cd' : rockets[i].glow}
          size={2.2 + j * 0.09}
          alpha={1 - j / 17}
        />
      ))}
    </group>
  )
}
