import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as T from 'three'
import { state, random, ease, rockets } from '../config/fireworks'
import { useTexture } from '@react-three/drei'
import BroomPortrait from '../components/BroomPortrait'
import { ClaudeCard } from '../components/ClaudeCard'
import { paint, star } from '../components/materials'
import { Glow } from './Sparks'
const rnd = random(18)
const bolts = Array.from({ length: 9 }, (_, i) => {
  const a = (i * Math.PI * 2) / 9
  const curve = new T.CatmullRomCurve3(
    Array.from({ length: 24 }, (_, j) => {
      const r = j * 0.21,
        b = a + (rnd() - 0.5) * 0.22
      return new T.Vector3(r * Math.cos(b), r * Math.sin(b), rnd() * 0.47)
    }),
  )
  return new T.TubeGeometry(curve, 38, 0.018, 4, false)
})
function BBMPortrait() {
  const photo = useTexture('/textures/bbm.png')
  const tex = useMemo(
    () =>
      paint(960, 780, (c) => {
        c.textAlign = 'center'

        c.fillStyle = '#ffcf45'
        for (const [x, y] of [
          [480, 59],
          [155, 268],
          [805, 268],
        ])
          star(c, x, y, 63)
        c.beginPath()
        c.arc(480, 342, 215, 0, 6.29)
        c.fill()
        c.save()
        c.clip()
        c.drawImage(photo.image, 38, 45, 252, 252, 280, 142, 400, 400)
        c.restore()
        c.strokeStyle = '#061426'
        c.lineWidth = 20
        c.font = '126px Anton'
        c.strokeText('GOOD BYEE BBM', 480, 715, 872)
        c.fillStyle = '#fff5bc'
        c.fillText('GOOD BYEE BBM', 480, 715, 872)
      }),
    [photo],
  )
  return (
    <mesh renderOrder={7}>
      <planeGeometry args={[4.43, 3.6]} />
      <meshBasicMaterial transparent depthWrite={false} map={tex} />
    </mesh>
  )
}
function ImageBurst({ i }: { i: number }) {
  const group = useRef<T.Group>(null!)
  useFrame(({ camera }) => {
    const t = state.t - 22.21
    const a = ease(t / 0.84) * (1 - ease((t - 3.09) / 0.88))
    group.current.visible = a > 0
    if (!a) return
    group.current.scale.setScalar(a * (1 + Math.sin(t * 3) * 0.032))
    group.current.quaternion.copy(camera.quaternion)
    if (state.reduced) return
    group.current.rotateY(Math.sin(t * 3) * 0.17 + (1 - a) * 0.96)
    group.current.rotateZ(Math.cos(t * 4) * 0.043)
  })
  return (
    <group ref={group} position-z={1.66}>
      {i === 0 ? <BBMPortrait /> : i === 1 ? <ClaudeCard /> : <BroomPortrait />}
    </group>
  )
}
export default function Shockwave({ i }: { i: number }) {
  const wave = useRef<T.Group>(null!),
    mat = useRef<T.MeshBasicMaterial>(null!),
    energy = useRef<T.Group>(null!),
    flash = useRef<T.Group>(null!)
  useFrame(() => {
    const t = state.t - 21.4,
      r = ease(t / 2.21)
    wave.current.visible = t > 0 && t < 2.8
    wave.current.scale.setScalar(0.1 + 7.28 * Math.sqrt(r))
    mat.current.opacity = 1 - r
    flash.current.scale.setScalar(t > 0 ? Math.exp(-t * 5.8) * (state.reduced ? 1.1 : 19) : 0)
    energy.current.visible = t > 0 && t < 3.49
    energy.current.rotation.z = Math.floor(t * 14) * 0.34
    energy.current.scale.setScalar(Math.sqrt(r) * (1 - ease((t - 2) / 1.5)))
  })
  return (
    <>
      <group ref={wave}>
        <mesh rotation-x={i === 2 ? -1.16 : 0.12}>
          <torusGeometry args={[1, 0.011, 10, 100]} />
          <meshBasicMaterial
            ref={mat}
            color={rockets[i].glow}
            transparent
            depthWrite={false}
            blending={T.AdditiveBlending}
          />
        </mesh>
      </group>
      <group ref={flash}>
        <Glow color="#fffce0" size={2} at={[0, 0, 0.08]} />
      </group>
      <group ref={energy}>
        {i === 2 &&
          bolts.map((geometry, j) => (
            <mesh key={j} geometry={geometry}>
              <meshBasicMaterial color="#35ffa2" />
            </mesh>
          ))}
        <Glow at={[0, 0, 0]} size={5} color={rockets[i].glow} alpha={0.55} />
      </group>
      <ImageBurst i={i} />
    </>
  )
}
