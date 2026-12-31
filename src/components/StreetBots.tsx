import { useFrame } from '@react-three/fiber'
import { useTexture } from '@react-three/drei'
import { useMemo, useRef } from 'react'
import * as T from 'three'
import { layout, state } from '../config/fireworks'
import { streetDuration, streetTime } from '../config/street'
import { halo } from './materials'

const friends = [
  { body: '#ff6d31', feet: '#ed5325', left: '#ff692d', right: '#ff692d', side: 0 },
  { body: '#3a83ff', feet: '#384bbb', left: '#6bcbff', right: '#6bcbff', side: 1 },
  { body: '#fffaff', feet: '#9b6ce4', left: '#49beff', right: '#ff719d', side: 2 },
]
const toes = [-0.39, -0.19, 0.19, 0.39]
const parts = 9
// The bodies, articulated feet, ears and blinking eyes share one draw call.
export default function StreetBots() {
  const boxes = useRef<T.InstancedMesh>(null!)
  const faces = useRef<T.Group>(null!)
  const shadows = useRef<T.Group>(null!)
  const badges = useTexture(['/logos/codex-color.svg', '/logos/gemini-color.svg'])
  const [base, body, block] = useMemo(() => [new T.Object3D(), new T.Object3D(), new T.Object3D()], [])
  const colors = useMemo(
    () =>
      friends.flatMap(({ body, feet, left, right }) =>
        [feet, feet, feet, feet, body, left, right, '#140e24', '#140e24'].map((c) => new T.Color(c)),
      ),
    [],
  )
  function box(
    id: number,
    parent: T.Object3D,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    tilt = 0,
  ) {
    block.position.set(x, y, z)
    block.scale.set(w, h, d)
    block.rotation.x = tilt
    block.updateMatrix()
    block.matrix.premultiply(parent.matrix)
    boxes.current.setMatrixAt(id, block.matrix)
  }
  useFrame(({ size }) => {
    if (state.t >= 10) return
    const { w, narrow } = layout(size.width / size.height)
    const time = streetTime()
    const mesh = boxes.current
    if (!mesh.instanceColor) colors.forEach((color, i) => mesh.setColorAt(i, color))
    friends.forEach(({ side }, i) => {
      const t = state.idle * (1 + i * 0.065) + i * 2.34
      const move = Math.sin(0.84 * t)
      const dance = time < streetDuration && state.side === side && !state.reduced
      const hop = dance ? 0.155 * Math.abs(Math.sin(time * Math.PI * 2)) : 0
      const scale = narrow ? Math.min(0.326, w * 0.053) : Math.min(0.72, w * 0.054)
      // Row across the foreground on phones, staggered trio by the curb on desktop.
      const depth = narrow ? 5.92 : i === 0 ? -0.45 : 1.25
      const lane = narrow ? [0.093, -0.122, 0.307][i] : [0.847, 0.774, 0.919][i] - 0.5
      const shift = (narrow ? 0.019 : 0.009) * move
      const z = depth + Math.sin(0.77 * t) * 0.108
      const x = state.chosen + (lane + shift) * w * (1 - state.focus - z / 11)
      base.position.set(x, 0.012, z)
      base.rotation.y = (narrow ? -0.1 : -0.34) + 0.25 * Math.cos(0.84 * t)
      base.scale.setScalar(scale)
      base.updateMatrix()
      const shadow = shadows.current.children[i]
      shadow.position.set(x, 0.013, z)
      shadow.scale.setScalar(scale)
      const start = parts * i
      toes.forEach((toe, j) => {
        const phase = t * 11.2 + j * Math.PI
        box(
          start + j,
          base,
          toe,
          0.115 + hop + 0.08 * Math.max(0, Math.sin(phase)),
          0,
          0.113,
          0.257,
          0.29,
          0.46 * Math.cos(phase),
        )
      })
      body.position.set(0, 0.46 + hop + Math.sin(11.2 * t) * 0.022, 0)
      body.rotation.z = (dance ? 0.09 : 0.025) * Math.sin(5.6 * t)
      body.updateMatrix()
      body.matrix.premultiply(base.matrix)
      box(start + 4, body, 0, 0, 0, 1.018, 0.512, 0.477)
      const blink = Math.cos(t * 1.87) > 0.994 ? 0.035 : 0.18
      for (let j = 0; j < 2; j++) {
        const sign = j * 2 - 1
        box(start + 5 + j, body, sign * 0.581, -0.058, 0, 0.16, 0.213, 0.356)
        box(start + 7 + j, body, sign * (i ? 0.342 : 0.247), 0.024, 0.245, 0.079, blink, 0.022)
      }
      if (i > 0) {
        const face = faces.current.children[i - 1]
        face.matrix.copy(body.matrix)
        face.matrixWorldNeedsUpdate = true
      }
    })
    mesh.instanceMatrix.needsUpdate = true
  })
  return (
    <>
      <instancedMesh
        ref={boxes}
        args={[undefined, undefined, parts * friends.length]}
        frustumCulled={false}
      >
        <boxGeometry />
        <meshStandardMaterial roughness={0.58} emissive="#160a14" />
      </instancedMesh>
      <group ref={faces}>
        {badges.map((map, i) => (
          <group key={i} matrixAutoUpdate={false}>
            <mesh position={[0, 0, 0.242]}>
              <planeGeometry args={[0.425, 0.425]} />
              <meshBasicMaterial
                map={map}
                map-colorSpace={T.SRGBColorSpace}
                transparent
                depthWrite={false}
              />
            </mesh>
          </group>
        ))}
      </group>
      <group ref={shadows}>
        {friends.map(({ side }) => (
          <mesh key={side} rotation-x={-Math.PI / 2}>
            <planeGeometry args={[2.15, 1.05]} />
            <meshBasicMaterial color="#100615" map={halo} transparent depthWrite={false} />
          </mesh>
        ))}
      </group>
    </>
  )
}
