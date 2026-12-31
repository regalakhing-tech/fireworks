import * as T from 'three'
import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { state, random, clamp } from '../config/fireworks'
import { Smoke } from '../effects/Smoke'
import Slipstream from '../effects/Slipstream'
import Trail from '../effects/RocketTrail'
import { halo } from '../components/materials'
export function Sky() {
  const stars = useMemo(() => {
    const a = [],
      r = random(627)
    for (let i = 0; i < 6200; i++) {
      const z = r() * 2 - 1,
        t = r() * 6.28,
        d = Math.sqrt(1 - z * z)
      a.push(89 * d * Math.sin(t), 89 * z, 89 * d * Math.cos(t))
    }
    return new Float32Array(a)
  }, [])
  return (
    <points>
      <bufferGeometry>
        <bufferAttribute args={[stars, 3]} attach="attributes-position" />
      </bufferGeometry>
      <pointsMaterial
        size={0.271}
        map={halo}
        transparent
        color="#c1deff"
        opacity={0.87}
        depthWrite={false}
      />
    </points>
  )
}
export default function Flight() {
  const sky = useRef<T.Group>(null!),
    transition = useRef<T.Mesh>(null!),
    shade = useRef<T.MeshBasicMaterial>(null!)
  useFrame(({ camera }) => {
    const { t } = state
    sky.current.visible = t > 9.3
    transition.current.position.copy(camera.position)
    transition.current.quaternion.copy(camera.quaternion)
    transition.current.translateZ(-0.13)
    const opacity = clamp(1.22 - Math.abs(t - 16.35) * 1.75)
    transition.current.visible = opacity > 0
    shade.current.opacity = opacity
  })
  return (
    <>
      <Slipstream />
      <group ref={sky}>
        <Sky />
        <Smoke start={9.66} color="#6d8ab5" high />
      </group>
      {[0, 1, 2].map((i) => (
        <Trail key={i} i={i} />
      ))}
      <mesh ref={transition} renderOrder={500} frustumCulled={false}>
        <planeGeometry args={[3, 3]} />
        <meshBasicMaterial
          ref={shade}
          color="#d8efff"
          transparent
          depthTest={false}
          depthWrite={false}
        />
      </mesh>
    </>
  )
}
