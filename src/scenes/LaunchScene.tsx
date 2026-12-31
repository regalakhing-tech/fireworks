import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import * as T from 'three'
import { state, layout, ease, V } from '../config/fireworks'
import { Glow, Sparks } from '../effects/Sparks'
import { Smoke } from '../effects/Smoke'
export default function Launch() {
  const root = useRef<T.Group>(null!),
    magic = useRef<T.Group>(null!),
    light = useRef<T.PointLight>(null!),
    glow = useRef<T.Group>(null!)
  useFrame(({ size }) => {
    const { t, rocket, boy } = state,
      { s } = layout(size.width / size.height)
    root.current.visible = t > 4.58 && t < 10.55
    root.current.position.x = rocket.x
    light.current.intensity = 4 * ease((t - 5.61) / 2) + 65 * Math.exp(-((t - 9.09) ** 2) * 44)
    glow.current.scale.setScalar(
      0.001 + 3.2 * ease((t - 5.6) / 3) + 8 * Math.exp(-((t - 9.08) ** 2) * 49),
    )
    const p = ease((t - 4.64) / 1.34)
    magic.current.visible = t < 6
    magic.current.position
      .copy(boy)
      .add(V(-rocket.x + 0.13, 1.79, -0.81))
      .lerp(V(0.87 * s, 0.53 * s, 0.36), p)
    magic.current.position.y += Math.sin(p * Math.PI) * 1.57
  })
  return (
    <group ref={root}>
      <pointLight ref={light} position={[0, 0.68, 1.15]} color="#ff8325" distance={10} />
      <group ref={magic}>
        <Glow color="#ffa235" size={1.36} at={[0, 0, 0]} />
        <Glow color="white" size={0.4} at={[0, 0, 0]} />
        <Sparks width={0.62} height={0.46} />
      </group>
      <group ref={glow}>
        <Glow color="#ff992c" size={1.1} at={[0, 0.24, 0]} />
      </group>
      <Smoke start={6.17} color="#ffdab5" />
      <Smoke start={8.73} color="#fff0e2" />
    </group>
  )
}
