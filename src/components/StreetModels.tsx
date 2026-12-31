import * as T from 'three'
import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { state, ease, V } from '../config/fireworks'
import { pops, streetTime, streetDuration } from '../config/street'
import { paint, star, halo } from './materials'
import { playSide } from '../audio'
import { Glow } from '../effects/Sparks'

function Shadow({ width, depth }: { width: number; depth: number }) {
  return (
    <mesh position-y={0.002} rotation-x={-Math.PI / 2}>
      <planeGeometry args={[width, depth]} />
      <meshBasicMaterial transparent color="black" opacity={0.93} map={halo} depthWrite={false} />
    </mesh>
  )
}
export function FirecrackerBelt() {
  const rolls = useRef<T.InstancedMesh>(null!),
    cord = useRef<T.Mesh>(null!)
  const d = useMemo(() => new T.Object3D(), [])
  const curve = useMemo(
    () => new T.CatmullRomCurve3([V(-0.69, 0.036, 0.045), ...pops.map((p) => V(p.x, 0.038, p.z))]),
    [],
  )
  const previous = useRef(-1)
  useFrame(() => {
    if (state.t >= 0 || state.selected !== -1) return
    const t = state.side === 0 ? streetTime() : 100
    const elapsed = t >= streetDuration ? -2 : t
    if (previous.current === elapsed) return
    previous.current = elapsed
    const draw = cord.current.geometry.index!.count
    const reset = ease((elapsed - 19.35) / 0.6)
    const spent = reset ? 0 : pops.filter((p) => elapsed > p.time).length
    const start = Math.floor((draw * spent) / pops.length / 3) * 3
    cord.current.geometry.setDrawRange(start, draw - start)
    pops.forEach(({ time, x, z }, i) => {
      const side = i % 2 ? 1 : -1
      d.position.set(x, 0.022, z + side * 0.066)
      d.rotation.set(Math.PI / 2, -0.35 * side + Math.sin(i * 7.3) * 0.1, 0)
      d.scale.setScalar(elapsed > time ? reset : 1)
      d.updateMatrix()
      rolls.current.setMatrixAt(i, d.matrix)
    })
    rolls.current.instanceMatrix.needsUpdate = true
  })
  return (
    <group
      onClick={(e) => {
        if (state.t >= 0 || state.selected !== -1) return
        e.stopPropagation()
        playSide(0)
      }}
    >
      <group position-x={-0.17}>
        <Shadow width={1.46} depth={0.61} />
      </group>
      <mesh ref={cord}>
        <tubeGeometry args={[curve, 80, 0.013, 6, false]} />
        <meshStandardMaterial color="#ffbd53" roughness={0.76} />
      </mesh>
      <instancedMesh ref={rolls} args={[undefined, undefined, pops.length]} frustumCulled={false}>
        <cylinderGeometry args={[0.019, 0.019, 0.154, 12]} />
        <shaderMaterial
          vertexShader={`
        varying vec2 st;varying vec3 n;
        void main(){
          st=uv; n=normalize(mat3(instanceMatrix)*normal);
          gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
        }`}
          fragmentShader={`
        varying vec2 st; varying vec3 n;
        void main(){
          float y=abs(st.y-.5);
          float band=step(.30,y)*step(y,.39);
          vec3 c=mix(vec3(.9,.009,.02),vec3(1.,.61,.086),band);
          if(abs(n.z)>.8) c=length(st-.5)<.31?vec3(.085,.022,.007):vec3(1.,.48,.21);
          float light=.42+.71*max(0.,dot(n,normalize(vec3(-.45,.88,.4))));
          gl_FragColor=vec4(c*light+pow(max(0.,dot(n,normalize(vec3(-.2,1.,.12)))),18.)*.33,1.);
          #include <colorspace_fragment>
        }`}
        />
      </instancedMesh>
      <mesh position={[-0.18, 0.035, 0]}>
        <boxGeometry args={[0.94, 0.135, 0.41]} />
        <meshBasicMaterial visible={false} />
      </mesh>
      <Glow at={[-0.69, 0.038, 0.045]} size={0.108} color="#ffac31" />
    </group>
  )
}
function foil() {
  return paint(512, 256, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 256)
    g.addColorStop(0, '#5417b7')
    g.addColorStop(0.6, '#7022d4')
    g.addColorStop(1, '#19166a')
    c.fillStyle = g
    c.fillRect(0, 0, 512, 256)
    c.fillStyle = '#ffcb46'
    for (let i = -1; i < 9; i++) {
      c.beginPath()
      c.moveTo(i * 64, 256)
      c.lineTo(i * 64 + 39, 118)
      c.lineTo(i * 64 + 22, 256)
      c.fill()
      star(c, i * 64 + 32, 86, 17)
    }
    for (const y of [12, 44, 217, 238]) c.fillRect(0, y, 512, 9)
    c.fillStyle = '#ff321c'
    c.fillRect(0, 226, 512, 12)
  })
}
export const coneX = 0.435
export const tip = 0.26
export function FountainCone() {
  const texture = useMemo(foil, [])
  useEffect(() => () => texture.dispose(), [texture])
  return (
    <group
      position-x={coneX}
      onClick={(e) => {
        if (state.t >= 0 || state.selected !== -1) return
        e.stopPropagation()
        playSide(1)
      }}
    >
      <Shadow width={0.49} depth={0.43} />
      <mesh position-y={0.018}>
        <cylinderGeometry args={[0.103, 0.11, 0.032, 32]} />
        <meshStandardMaterial color="#d9220c" roughness={0.35} />
      </mesh>
      <mesh position-y={0.138}>
        <cylinderGeometry args={[0.015, 0.094, 0.223, 32]} />
        <meshStandardMaterial
          map={texture}
          metalness={0.19}
          roughness={0.31}
          emissiveMap={texture}
          emissive="#81508a"
        />
      </mesh>
      <mesh position-y={0.251}>
        <cylinderGeometry args={[0.014, 0.021, 0.022, 20]} />
        <meshStandardMaterial color="#ffbc38" metalness={0.5} />
      </mesh>
      <Glow at={[0, tip, 0]} size={0.096} color="#ffb833" />
      <mesh position-y={0.135}>
        <boxGeometry args={[0.233, 0.286, 0.205]} />
        <meshBasicMaterial visible={false} />
      </mesh>
    </group>
  )
}
