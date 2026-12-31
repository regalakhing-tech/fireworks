import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as T from 'three'
import { state, random } from '../config/fireworks'
import { halo } from '../components/materials'
export function Glow({
  at,
  color,
  size,
  alpha = 1,
}: {
  at: [number, number, number]
  color: string
  size: number
  alpha?: number
}) {
  return (
    <sprite position={at} scale={[size, size, 1]}>
      <spriteMaterial
        map={halo}
        opacity={alpha}
        color={color}
        blending={T.AdditiveBlending}
        transparent
        depthWrite={false}
      />
    </sprite>
  )
}
export function Sparks({ amount = 48, width = 1, height = 1, color = '#ffb52e', float = false }) {
  const mesh = useRef<T.Points>(null!)
  const [p, data] = useMemo(() => {
    const rnd = random(amount + 1)
    return [
      new Float32Array(amount * 3),
      Array.from({ length: amount }, () => [rnd(), rnd() * 6.28, rnd(), rnd()]),
    ] as const
  }, [amount])
  useFrame(() => {
    if (state.t > 10) return
    const time = state.idle
    data.forEach(([a, b, d, e], i) => {
      const f = (a + time * (float ? 0.09 : 1.23) * (1 + e)) % 1
      p[i * 3] = (float ? d - 0.5 : Math.sin(b) * f * d) * width
      p[i * 3 + 1] = (float ? f : f * (1.7 - f) * Math.cos(b)) * height
      p[i * 3 + 2] = float ? e * 4 : Math.cos(b) * f * 0.36
    })
    mesh.current.geometry.attributes.position.needsUpdate = true
  })
  return (
    <points ref={mesh} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[p, 3]} />
      </bufferGeometry>
      <pointsMaterial
        color={color}
        size={float ? 0.036 : 0.026}
        transparent
        opacity={float ? 0.69 : 1}
        depthWrite={false}
        blending={T.AdditiveBlending}
      />
    </points>
  )
}
