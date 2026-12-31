import * as T from 'three'
import { useFrame } from '@react-three/fiber'
import { Suspense, useMemo, useRef } from 'react'
import StreetIcons from './StreetIcons'
import { layout, random, state, ease, mix } from '../config/fireworks'
import { pops, drop, streetTime, streetDuration, fountainSeconds } from '../config/street'
import { coneX, FirecrackerBelt, FountainCone, tip } from '../components/StreetModels'
import { halo } from '../components/materials'
import { Glow } from './Sparks'

// Generate a short trail per ember. The shader animates the entire spray in one draw.
const trail = 6
const count = 2520
function particles() {
  const rng = random(442)
  const seed = [],
    origin = []
  for (let i = 0; i < count; i++) {
    const p = pops[i % pops.length]
    const a = rng(),
      v = rng(),
      hue = rng(),
      t = rng()
    for (let j = 0; j < trail; j++) {
      seed.push(a, v, hue, j / trail)
      origin.push(p.x, p.time, p.z, t)
    }
  }
  return [new Float32Array(seed), new Float32Array(origin)]
}
const vertex = `
attribute vec4 origin;
attribute vec4 seed;
uniform float elapsed, fountain, density;
varying vec4 tint;
void main(){
  float tail=seed.w;
  float cycle=floor((elapsed-.12-origin.w*3.)/3.);
  float born=mix(origin.y, .12+origin.w*3.+3.*cycle,fountain);
  if(fountain>.5 && (cycle<0.||born>${fountainSeconds})) {gl_Position=vec4(2.,2.,2.,1.);return;}
  float age=elapsed-born-tail*.032;
  float angle=seed.x*6.283;
  float speed=.42+.58*seed.y;
  float width=mix(.97,.15+.42*seed.z,fountain)*speed;
  float plume=(.54+.43*smoothstep(.2,4.,born)+.28*exp(-fract(born*2.)*6.)+.10*cos(born*4.))*(1.-.45*smoothstep(17.,18.7,born));
  float vertical=mix(.55+1.65*seed.z,3.74*plume,fountain)*speed;
  vec3 p=mix(vec3(origin.x,.042,origin.z),vec3(${coneX},${tip},0.),fountain);
  p+=vec3(cos(angle)*width,vertical,sin(angle)*width)*age;
  p.y-=3.7*age*age;
  float life=mix(.52,1.18,fountain);
  float lit=step(0.,age)*step(.004,p.y)*(1.-smoothstep(.15,life,age));
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
  gl_PointSize=clamp(density*(1.8+2.5*seed.y)*(1.-tail*.64),1.,7.);
  vec3 gold=mix(vec3(1.,.25,.02),vec3(1.,.88,.48),seed.z);
  vec3 color=mix(gold,vec3(.58,.85,1.),fountain*smoothstep(.83,.92,seed.z));
  color=mix(color,vec3(1.,.98,.88),max(0.,1.-age*4.));
  tint=vec4(color,lit*(1.-tail)*(.82+.18*sin(65.*age+angle)));
  if(lit<=0.) gl_Position=vec4(2.,2.,2.,1.);
}`
const fragment = `
varying vec4 tint;
void main(){
 float d=length(gl_PointCoord-.5);
 gl_FragColor=vec4(tint.rgb,tint.a*(1.-smoothstep(.10,.5,d)));
}`
function Smoke() {
  const clouds = useRef<T.Group>(null!)
  useFrame(() => {
    const elapsed = streetTime()
    clouds.current.visible = elapsed < streetDuration && state.t < 0 && state.side !== 2
    if (!clouds.current.visible) return
    const belt = state.side === 0
    clouds.current.children.forEach((obj, i) => {
      const p = pops[i * 3]
      const a = elapsed - (belt ? p.time : 0.28 + i * 1.36)
      obj.visible = a > 0 && a < 1.68
      if (!obj.visible) return
      obj.position.set(
        (belt ? p.x : coneX) + 0.16 * a * Math.sin(i * 13),
        (belt ? 0.08 : tip) + a * 0.39,
        -0.08,
      )
      obj.scale.setScalar(0.25 + a * 0.56)
      ;(obj as T.Sprite).material.opacity = 0.24 * ease(a * 6) * (1 - ease(a / 1.68))
    })
  })
  return (
    <group ref={clouds}>
      {Array.from({ length: 14 }, (_, i) => (
        <sprite key={i}>
          <spriteMaterial transparent depthWrite={false} map={halo} color="#c8c4df" />
        </sprite>
      ))}
    </group>
  )
}
export default function StreetFireworks() {
  const root = useRef<T.Group>(null!),
    flash = useRef<T.Group>(null!),
    reflection = useRef<T.Mesh>(null!),
    sparks = useRef<T.Points>(null!)
  const [seed, origin] = useMemo(particles, [])
  const uniforms = useMemo(
    () => ({ elapsed: { value: 10 }, fountain: { value: 0 }, density: { value: 1 } }),
    [],
  )
  useFrame(({ size, gl }) => {
    root.current.visible = state.t < 0 && state.selected === -1
    if (!root.current.visible) return
    const { w, h, narrow } = layout(size.width / size.height)
    const k = narrow ? 0.683 : 0.818
    root.current.position.set(0, 0.005, 11 * (1 - k))
    root.current.scale.setScalar(k * Math.min(w * 0.4, h * 0.49))
    const t = streetTime()
    const belt = state.side === 0
    const active = t < streetDuration && state.side !== 2
    sparks.current.visible = active
    flash.current.visible = reflection.current.visible =
      active && t < (belt ? drop + 0.42 : fountainSeconds + 0.2)
    if (!active) return
    sparks.current.geometry.setDrawRange(
      0,
      trail * (state.reduced ? 420 : state.lowPower ? 1260 : count),
    )
    const live = (sparks.current.material as T.ShaderMaterial).uniforms
    live.elapsed.value = t
    live.fountain.value = belt ? 0 : 1
    live.density.value = gl.getPixelRatio() * Math.min(1.36, Math.max(1.08, size.height / 710))
    let x = coneX,
      z = 0,
      y = tip
    let power =
      (0.55 + 0.35 * Math.exp(-(t % 0.5) * 12) + 0.07 * Math.sin(t * 55)) *
      ease(t / 0.27) *
      (1 - ease((t - fountainSeconds + 0.09) * 4))
    if (belt) {
      let i = 0
      while (i < pops.length - 1 && pops[i + 1].time <= t) i++
      const p = pops[i]
      x = mix(-0.69, p.x, ease(t))
      z = p.z
      y = 0.046
      const last = i === pops.length - 1
      power = t < p.time ? 0.16 : 0.26 + (last ? 1.39 : 0.49) * Math.exp(-(t - p.time) * 19)
      if (last) power *= 1 - ease((t - p.time) * 3)
    }
    flash.current.position.set(x, y, z)
    flash.current.scale.setScalar(power * (state.reduced ? 0.43 : 1))
    reflection.current.position.set(x, 0.007, z + 0.16)
    ;(reflection.current.material as T.MeshBasicMaterial).opacity = power * 0.81
  })
  return (
    <group ref={root}>
      <FirecrackerBelt />
      <FountainCone />
      <Suspense fallback={null}>
        <StreetIcons />
      </Suspense>
      <Smoke />
      <mesh ref={reflection} rotation-x={-Math.PI / 2}>
        <planeGeometry args={[0.71, 1.49]} />
        <meshBasicMaterial
          transparent
          map={halo}
          color="#ff7417"
          blending={T.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
      <group ref={flash}>
        <Glow at={[0, 0, 0]} size={1.26} color="#ff640a" />
        <Glow at={[0, 0.024, 0.01]} size={0.44} color="#fff3a0" />
        <Glow at={[0, 0.024, 0.02]} size={0.18} color="#ffffff" />
      </group>
      <points ref={sparks} renderOrder={6} frustumCulled={false}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-seed" args={[seed, 4]} />
          <bufferAttribute attach="attributes-origin" args={[origin, 4]} />
        </bufferGeometry>
        <shaderMaterial
          transparent
          depthWrite={false}
          blending={T.AdditiveBlending}
          uniforms={uniforms}
          vertexShader={vertex}
          fragmentShader={fragment}
        />
      </points>
    </group>
  )
}
