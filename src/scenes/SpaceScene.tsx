import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as T from 'three'
import { active, rockets, state, V, ease, clamp } from '../config/fireworks'
import Earth from '../components/Earth'
import { RocketModel } from '../components/FireworkRocket'
import { flightPath, endPoint } from '../animations/cameraTimeline'
import Burst from '../effects/FireworkExplosion'
import Shockwave from '../effects/Shockwave'
import { Glow } from '../effects/Sparks'
import { GalaxyCard } from '../components/ClaudeCard'
import Logos from '../components/ProgrammingLogos'
import Finale from './FinaleScene'
const up = V(0, 1, 0)
function AerialRocket({ i }: { i: number }) {
  const root = useRef<T.Group>(null!),
    model = useRef<T.Group>(null!),
    light = useRef<T.Group>(null!),
    explosion = useRef<T.Group>(null!),
    trail = useRef<T.Mesh>(null!)
  const paths = useMemo(() => {
    const spread = flightPath.clone()
    spread.points.forEach((p, j) => {
      p.x += ((i - 1) * 2.84 * j) / (spread.points.length - 1)
    })
    return [flightPath, spread].map((curve) => ({
      curve,
      tube: new T.TubeGeometry(curve, 100, 0.018, 6, false),
    }))
  }, [i])
  useFrame(() => {
    const { t } = state
    root.current.visible = active(i) && t > 16.34 && t < 28
    if (!root.current.visible) return
    const path = paths[state.selected === 3 ? 1 : 0]
    trail.current.geometry = path.tube
    explosion.current.position.copy(path.curve.getPoint(1))
    const p = clamp((t - 16.34) / 4.66)
    const u = 1 - (1 - p) ** 1.32
    model.current.visible = t < 21.4
    model.current.position.copy(path.curve.getPointAt(u))
    model.current.quaternion.setFromUnitVectors(up, path.curve.getTangentAt(u))
    model.current.scale.setScalar(0.13 - 0.035 * u)
    light.current.scale.setScalar(1 + ease((t - 20.65) / 0.74) * 5)
    trail.current.geometry.setDrawRange(0, Math.floor(u * 100) * 36)
    trail.current.visible = t < 22.1
    explosion.current.scale.setScalar(state.selected === 3 ? 0.54 : 1)
  })
  return (
    <group ref={root}>
      <mesh ref={trail} geometry={paths[0].tube}>
        <meshBasicMaterial color={rockets[i].glow} />
      </mesh>
      <group ref={model}>
        <group position-y={-1.3}>
          <RocketModel i={i} />
        </group>
        <group ref={light}>
          <Glow color={rockets[i].glow} size={6} at={[0, -1.3, 0]} />
          <Glow color="#fffdda" size={2.57} at={[0, -1.48, 0]} />
        </group>
      </group>
      <group ref={explosion} position={endPoint}>
        <Burst at={[0, 0, 0]} radius={4.8} major space theme={i} offset={21.4} />
        <Shockwave i={i} />
      </group>
    </group>
  )
}
export default function Space({ selected }: { selected: number }) {
  const root = useRef<T.Group>(null!),
    eclipse = useRef<T.Mesh>(null!),
    shade = useRef<T.MeshBasicMaterial>(null!)
  useFrame(({ camera }) => {
    const { t } = state
    root.current.visible = t >= 16.35
    eclipse.current.position.copy(camera.position)
    eclipse.current.quaternion.copy(camera.quaternion)
    eclipse.current.translateZ(-0.24)
    shade.current.opacity =
      0.67 * ease((t - 20.56) / 0.61) * (1 - ease((t - 21.38) / 0.1)) + 0.33 * ease((t - 21.7) / 3)
  })
  return (
    <group ref={root}>
      <Earth />
      <mesh ref={eclipse} frustumCulled={false} renderOrder={-3}>
        <planeGeometry args={[3, 3]} />
        <meshBasicMaterial ref={shade} transparent depthWrite={false} color="#01041d" />
      </mesh>
      {[0, 1, 2].map((i) => (
        <AerialRocket i={i} key={i} />
      ))}
      <Logos />
      <GalaxyCard />
      <Finale selected={selected} />
    </group>
  )
}
