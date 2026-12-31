import * as T from 'three'
import { useMemo, useRef, useEffect } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { useTexture } from '@react-three/drei'
import { active, rockets, state, layout, ease, mix } from '../config/fireworks'
import { label, halo } from './materials'
import { Glow, Sparks } from '../effects/Sparks'
const fin = new T.Shape()
fin.moveTo(0.45, 1.13)
fin.lineTo(0.71, 0.87)
fin.lineTo(0.9, 0.2)
fin.lineTo(0.88, 0.05)
fin.lineTo(0.73, 0.05)
fin.lineTo(0.47, 0.38)
const ignition = new T.CatmullRomCurve3([
  new T.Vector3(0.3, 0.41, 0),
  new T.Vector3(0.68, 0.31, 0.25),
  new T.Vector3(0.88, 0.46, 0.36),
  new T.Vector3(0.96, 0.59, 0.43),
])
function Band({
  y,
  r,
  h,
  c,
  glow = false,
}: {
  y: number
  r: number
  h: number
  c: string
  glow?: boolean
}) {
  return (
    <mesh position-y={y}>
      <cylinderGeometry args={[r, r, h, 64]} />
      {glow ? (
        <meshBasicMaterial color={c} toneMapped={false} />
      ) : (
        <meshStandardMaterial color={c} metalness={0.65} roughness={0.225} />
      )}
    </mesh>
  )
}
// The full-scale and high-altitude models share the same GPU texture.
const labels: T.CanvasTexture[] = []
export function RocketModel({ i, portrait = false }: { i: number; portrait?: boolean }) {
  const photo = useTexture(i === 2 ? '/textures/broom.webp' : '/textures/bbm.png')
  const texture = useMemo(() => (labels[i] ??= label(i, photo.image)), [i, photo])
  const { nose, metal, glow, body } = rockets[i],
    doom = i === 2
  const portraitGroup = useRef<T.Group>(null!)
  const image = useMemo(() => {
    if (i !== 0) return
    const map = photo.clone()
    map.colorSpace = T.SRGBColorSpace
    map.repeat.set(0.72, 0.81)
    map.offset.set(0.1, 0.035)
    map.needsUpdate = true
    return map
  }, [photo, i])
  useEffect(() => () => image?.dispose(), [image])
  useFrame(() => {
    if (!portraitGroup.current) return
    const show = active(0) && state.t < 5.5
    const a = 1 - Math.exp(-0.12)
    const k = mix((portraitGroup.current.position.z - 0.59) / 0.12, show ? 1 : 0, a)
    portraitGroup.current.visible = show
    portraitGroup.current.scale.setScalar(1.04 + 0.04 * Math.sin(state.idle * 5))
    portraitGroup.current.position.z = 0.59 + k * 0.12
    portraitGroup.current.rotation.set(
      0,
      Math.sin(state.idle * 4) * 0.21,
      Math.sin(state.idle * 5) * 0.085,
    )
  })
  return (
    <group>
      <mesh castShadow position-y={1.565}>
        <cylinderGeometry args={[0.59, 0.59, 1.98, 80, 1, true, Math.PI]} />
        <meshStandardMaterial
          map={texture}
          emissiveMap={texture}
          emissive="white"
          emissiveIntensity={0.23}
          metalness={0.08}
          roughness={0.43}
        />
      </mesh>
      {portrait && i === 0 && (
        <group ref={portraitGroup} position={[0, 1.949, 0.59]} scale={0}>
          <mesh>
            <circleGeometry args={[0.415, 64]} />
            <meshBasicMaterial map={image} />
          </mesh>
          <mesh>
            <torusGeometry args={[0.422, 0.026, 8, 64]} />
            <meshStandardMaterial color="#ffcb3a" metalness={0.67} roughness={0.18} />
          </mesh>
        </group>
      )}
      <mesh position-y={3.042} castShadow>
        <cylinderGeometry args={[0.04, 0.765, 0.995, doom ? 12 : 64]} />
        <meshStandardMaterial
          color={nose}
          metalness={doom ? 0.73 : 0.45}
          roughness={0.245}
          flatShading={doom}
        />
      </mesh>
      <mesh position-y={3.47}>
        <cylinderGeometry args={[0.028, 0.158, 0.176, 36]} />
        <meshStandardMaterial metalness={0.64} roughness={0.22} color={metal} />
      </mesh>
      <mesh position-y={3.558}>
        <sphereGeometry args={[0.036, 16, 8]} />
        <meshStandardMaterial color={metal} />
      </mesh>
      {doom &&
        [2.78, 2.92, 3.06].map((y) => (
          <Band key={y} y={y} r={0.775 - (y - 2.545) * 0.73} h={0.03} c={glow} glow />
        ))}
      {!doom && (
        <mesh position-y={2.703}>
          <cylinderGeometry args={[0.628, 0.684, 0.074, 64]} />
          <meshStandardMaterial color={metal} metalness={0.36} roughness={0.25} />
        </mesh>
      )}
      <Band y={2.55} r={0.779} h={0.085} c={metal} />
      <Band y={2.488} r={0.685} h={0.057} c="#20212a" />
      <Band y={2.45} r={0.62} h={0.025} c={doom ? glow : metal} glow />
      <Band y={0.585} r={0.625} h={0.098} c={metal} />
      <Band y={0.48} r={0.582} h={0.126} c={doom ? '#18272d' : body} />
      <Band y={0.43} r={0.574} h={0.035} c={glow} glow />
      <mesh position-y={0.29}>
        <cylinderGeometry args={[0.34, 0.419, 0.33, 32]} />
        <meshStandardMaterial metalness={0.7} color="#3d4153" />
      </mesh>
      <Band y={0.13} r={0.432} h={0.061} c={metal} />
      {[0, 1, 2, 3].map((j) => (
        <group key={j} rotation-y={j * Math.PI * 0.5 + 0.784}>
          <mesh position-z={-0.067} castShadow>
            <extrudeGeometry
              args={[fin, { depth: 0.134, bevelSegments: 3, bevelThickness: 0.022, bevelSize: 0.025 }]}
            />
            <meshStandardMaterial color={i === 1 ? '#24212a' : nose} metalness={0.45} roughness={0.27} />
          </mesh>
          <mesh position={[0.778, 0.53, 0]} rotation-z={0.274}>
            <boxGeometry args={[0.035, 0.588, 0.158]} />
            <meshStandardMaterial emissive={doom ? glow : '#6b3b10'} color={doom ? glow : metal} />
          </mesh>
        </group>
      ))}
    </group>
  )
}
type Props = { i: number; choose: (i: number) => void; hover: (i: number) => void }
export default function FireworkRocket({ i, choose, hover }: Props) {
  const { s, step } = useThree((st) => layout(st.size.width / st.size.height))
  const highlight = useRef<T.ShaderMaterial>(null!),
    stem = useRef<T.Mesh>(null!),
    root = useRef<T.Group>(null!),
    model = useRef<T.Group>(null!),
    fuse = useRef<T.Group>(null!),
    pool = useRef<T.MeshBasicMaterial>(null!),
    dim = useRef<T.MeshBasicMaterial>(null!),
    rim = useRef<T.MeshBasicMaterial>(null!)
  const { glow } = rockets[i]
  useFrame((_, dt) => {
    const { t, idle } = state,
      on = active(i),
      over = state.hover === i && t < 0,
      burn = on && t >= 5.88
    root.current.position.set((i - 1) * step, 0, 0)
    if (t >= 9 && on) root.current.position.y = state.rocket.y
    root.current.visible = t < 16.35 && (on || t < 10)
    const a = 1 - Math.exp(-dt * 9),
      hi = over || on
    model.current.position.y = mix(
      model.current.position.y,
      hi && t < 0 && !state.reduced ? 0.058 + Math.sin(idle * 3) * 0.045 : 0,
      a,
    )
    model.current.rotation.y =
      t > 9 && on ? -(i - 1) * 0.145 * (1 - ease((t - 9) / 2)) + (t - 9) * 0.15 : -(i - 1) * 0.145
    model.current.scale.setScalar(mix(model.current.scale.x, hi && t < 0 ? 1.022 : 1, a))
    pool.current.visible = t < 9
    rim.current.visible = t < 9
    pool.current.opacity = mix(pool.current.opacity, hi ? 0.99 : 0.55, a)
    dim.current.opacity = mix(dim.current.opacity, !on && state.selected !== -1 ? 0.62 : 0, a)
    highlight.current.uniforms.fade.value = hi && t < 0 ? 1 : 0
    rim.current.opacity = mix(rim.current.opacity, hi ? 0.88 : 0.085, a)
    fuse.current.visible = t < 9
    stem.current.visible = t < 9
    fuse.current.scale.setScalar(
      (burn ? 1.1 + ease((t - 6) / 3) : hi ? 0.9 : 0.57) * (1 + Math.sin(idle * 39) * 0.097),
    )
  })
  return (
    <group ref={root} scale={s}>
      <mesh position-y={0.005} rotation-x={-Math.PI / 2}>
        <planeGeometry args={[3.8, 3.8]} />
        <meshBasicMaterial
          ref={pool}
          map={halo}
          color={glow}
          transparent
          blending={T.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
      <mesh position-y={0.01} rotation-x={-Math.PI / 2}>
        <ringGeometry args={[1.059, 1.077, 80]} />
        <meshBasicMaterial ref={rim} color={glow} transparent depthWrite={false} />
      </mesh>
      <group ref={model}>
        <RocketModel i={i} portrait />
        <mesh position-y={1.547}>
          <cylinderGeometry args={[0.613, 0.613, 1.865, 64, 1, true]} />
          <shaderMaterial
            ref={highlight}
            uniforms={{ tint: { value: new T.Color(glow) }, fade: { value: 0 } }}
            transparent
            depthWrite={false}
            blending={T.AdditiveBlending}
            vertexShader={`varying float edge;void main(){vec4 view=modelViewMatrix*vec4(position,1.);
 edge=pow(1.-max(0.,dot(normalMatrix*normal,normalize(-view.xyz))),4.);
 gl_Position=projectionMatrix*view;}`}
            fragmentShader={`varying float edge;uniform vec3 tint;uniform float fade;
 void main(){gl_FragColor=vec4(tint*2.,edge*fade);}`}
          />
        </mesh>
        <mesh ref={stem}>
          <tubeGeometry args={[ignition, 20, 0.026, 8, false]} />
          <meshStandardMaterial color="#dca15e" />
        </mesh>
        <group position={[0.96, 0.59, 0.43]} ref={fuse}>
          <Glow at={[0, 0, 0]} size={0.91} color="#ff721d" />
          <Glow at={[0, 0, 0]} size={0.32} color="#fff5a8" />
          <Sparks width={0.58} height={0.61} />
        </group>
        <mesh
          position-y={1.81}
          onPointerEnter={(e) => {
            e.stopPropagation()
            hover(i)
          }}
          onPointerLeave={() => hover(-1)}
          onClick={(e) => {
            e.stopPropagation()
            choose(i)
          }}
        >
          <boxGeometry args={[1.75, 3.65, 1.47]} />
          <meshBasicMaterial visible={false} />
        </mesh>
        <mesh position-y={1.54}>
          <cylinderGeometry args={[0.603, 0.603, 1.95, 48]} />
          <meshBasicMaterial ref={dim} color="#03051a" transparent depthWrite={false} />
        </mesh>
      </group>
    </group>
  )
}
