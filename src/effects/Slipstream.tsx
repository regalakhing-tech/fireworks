import { useRef, useMemo } from 'react'
import * as T from 'three'
import { useFrame } from '@react-three/fiber'
import { state, random, lightDevice } from '../config/fireworks'
import fragmentShader from '../shaders/clouds.frag?raw'
const count = 380
export default function Slipstream() {
  const root = useRef<T.Group>(null!),
    dust = useRef<T.InstancedMesh>(null!),
    sky = useRef<T.Mesh>(null!),
    mat = useRef<T.ShaderMaterial>(null!)
  const params = useMemo(() => {
    const r = random(177)
    return Array.from({ length: count }, () => [r() * 6.28, r() * 14 + 1.73, r(), r()])
  }, [])
  const object = useMemo(() => new T.Object3D(), [])
  useFrame(({ camera }) => {
    const { t, rocket } = state
    root.current.visible = t > 9.35 && t < 16.35
    if (!root.current.visible) return
    sky.current.position.copy(camera.position)
    mat.current.uniforms.clock.value = state.idle
    mat.current.uniforms.altitude.value = rocket.y
    dust.current.position.copy(rocket)
    for (let i = 0; i < count; i++) {
      const [a, d, h, r] = params[i]
      const y = ((h * 32 + 64 - rocket.y) % 32) - 16
      object.position.set(Math.cos(a) * d, y, Math.sin(a) * d)
      object.scale.set(0.006 + r * 0.008, (t < 11 ? 0.63 : 0.12) * r + 0.047, 0.012)
      object.updateMatrix()
      dust.current.setMatrixAt(i, object.matrix)
    }
    dust.current.instanceMatrix.needsUpdate = true
  })
  return (
    <group ref={root}>
      <mesh ref={sky} renderOrder={-10} visible={!lightDevice}>
        <sphereGeometry args={[62, 32, 24]} />
        <shaderMaterial
          ref={mat}
          uniforms={{ clock: { value: 0 }, altitude: { value: 0 } }}
          side={T.BackSide}
          transparent
          depthWrite={false}
          vertexShader={`varying vec3 direction;void main(){direction=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`}
          fragmentShader={fragmentShader}
        />
      </mesh>
      <instancedMesh ref={dust} args={[undefined, undefined, count]} frustumCulled={false}>
        <sphereGeometry args={[1, 5, 4]} />
        <meshBasicMaterial
          color="#ffdd88"
          transparent
          opacity={0.83}
          blending={T.AdditiveBlending}
          depthWrite={false}
        />
      </instancedMesh>
    </group>
  )
}
