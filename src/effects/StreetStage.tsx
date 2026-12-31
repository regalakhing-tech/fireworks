import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as T from 'three'
import { KwitisFlight } from './Kwitis'
import { ClaudeCard } from '../components/ClaudeCard'
import { ease, layout, random, state } from '../config/fireworks'
import { streetTime, streetDuration, drop } from '../config/street'

// Each point gets its own speed and sparkle phase. Shape and motion run on the GPU.
const vertex = `
uniform float shape, age, clock, energy, pixels, finale, motion;
uniform vec3 primary, secondary;
varying vec4 ink;
const float TAU=6.2831853;
vec2 polar(float a){return vec2(sin(a),cos(a));}
vec2 star(float u,float points,float inner){
  float segment=u*points*2.;
  float a=floor(segment);
  float f=mod(a,2.);
  return mix(polar(a*TAU/(2.*points))*mix(1.,inner,f),polar((a+1.)*TAU/(2.*points))*mix(inner,1.,f),fract(segment));
}
void main(){
 float u=position.x, v=position.y, w=position.z, a=u*TAU;
 float s=sin(a), c=cos(a);
 vec2 xy=polar(a);
 if(shape<.5) xy=star(u,5.,.48);
 else if(shape<1.5) xy=polar(a)*(.73+.24*cos(6.*a));
 else if(shape<2.5) xy=vec2(s*s*s,(13.*c-5.*cos(a*2.)-2.*cos(a*3.)-cos(a*4.)+2.)/16.);
 else if(shape<3.5) xy=vec2(1.24*s,.65*sin(a*2.));
 else if(shape<4.5) xy=star(u,8.,.59);
 else if(shape<5.5) xy=polar(3.*a+clock*motion)*(.14+.89*fract(u*2.));
 else if(shape<6.5) xy=vec2(s,c)*(.60+.46*cos(4.*a)) * mat2(.85,.53,-.53,.85);
 else if(shape<7.5) xy=star(u,4.,.57);
 else if(shape<8.5) xy=polar(a)*vec2(1.06,.85);
 else if(shape<9.5) xy=vec2(s*s*s,c*c*c)*1.22;
 else xy=vec2(s,c*.57)*mat2(.90,.44,-.44,.90)*vec2(1.,sign(v-.37));
 float bloom=1.-pow(1.-clamp(age/.56,0.,1.),3.);
 float fall=smoothstep(1.38,2.,age)*(1.-finale);
 float pulse=exp(-fract(clock*2.)*5.);
 xy*=mix(.86,bloom,motion)*(1.+.055*pulse*motion+.18*fall*v);
 // A dense outline, a scattered fringe, then long radial embers.
 vec2 ray=polar(a+v*.12);
 if(v>.74) {
   xy=ray*(.18+1.25*w)*bloom*(1.+.07*pulse);
   xy*=1.+finale*.46*motion;
 }
 else xy+=polar(w*TAU)*(.022+.095*pow(v/.74,6.));
 xy.y-=fall*(.25+.38*w)*motion;
 vec3 p=vec3(xy,(w-.5)*.16);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
 gl_PointSize=pixels*(v>.74?2.8:4.65)*(1.+.23*pulse+.48*w);
 vec3 hue=mix(primary,secondary,.5+.5*cos(a*3.+clock*1.7));
 float flash=pow(max(0.,sin(clock*14.+w*60.)),8.);
 ink=vec4(mix(hue,vec3(1.),.74*flash),energy*(.72+.28*flash)*(1.-fall)*(v>.74?.72:1.));
}`
const fragment = `
varying vec4 ink;
void main(){
 float d=length(gl_PointCoord-.5);
 gl_FragColor=vec4(ink.rgb,ink.a*(1.-smoothstep(.035,.5,d)));
}`
const palette = [
  [0xffb130, 0xff5b42],
  [0x66eeff, 0xba81ff],
  [0xff4387, 0xffaf5e],
  [0x32facc, 0x68aaff],
  [0xffdc70, 0xff6422],
  [0x8ce7ff, 0xee6cff],
  [0xff73cd, 0xe9dfff],
  [0x43ffcf, 0x82c3ff],
  [0xff7b3c, 0xffed9c],
  [0x44bfff, 0xec66ff],
  [0x47fabc, 0xffae44],
].map((pair) => pair.map((color) => new T.Color(color).convertLinearToSRGB()))

export default function StreetStage({ badges }: { badges: T.CanvasTexture[] }) {
  const group = useRef<T.Group>(null!),
    sky = useRef<T.ShaderMaterial>(null!),
    stars = useRef<T.Points>(null!),
    card = useRef<T.Group>(null!),
    icons = useRef<T.Group>(null!)
  const seed = useMemo(() => {
    const rnd = random(2017)
    return Float32Array.from({ length: 1680 * 3 }, rnd)
  }, [])
  const params = useMemo(
    () => ({
      shape: { value: 0 },
      age: { value: 0 },
      clock: { value: 0 },
      energy: { value: 1 },
      pixels: { value: 1 },
      motion: { value: 1 },
      finale: { value: 0 },
      primary: { value: new T.Color() },
      secondary: { value: new T.Color() },
    }),
    [],
  )
  useFrame(({ camera, gl, size }) => {
    const t = streetTime()
    const live = t < streetDuration && state.t < 0 && state.selected === -1
    if (live !== group.current.visible) {
      if (live) document.body.dataset.street = 'active'
      else delete document.body.dataset.street
    }
    group.current.visible = live
    if (!live) return
    const aspect = size.width / size.height
    const { h } = layout(aspect)
    group.current.position.copy(camera.position)
    group.current.quaternion.copy(camera.quaternion)
    group.current.translateZ(-2.8)
    group.current.scale.setScalar((2.8 * h) / 11)
    const power = ease(t / 0.45) * (1 - ease((t - 19.12) / 0.86))
    const n = Math.min(8, Math.floor(t / 2)),
      age = t - n * 2
    const belt = state.side === 0,
      kwitis = state.side === 2,
      final = t >= drop
    const span = Math.min(0.5, aspect * 0.62)
    const pulse = state.reduced ? 0 : Math.exp(-(t % 0.5) * 11)
    sky.current.uniforms.energy.value = power
    const ring = final ? 0.68 : 0.44
    stars.current.scale.set(
      span * ring * (final && belt && aspect > 1.1 ? 1.43 : 1),
      span * ring,
      span * ring,
    )
    stars.current.geometry.setDrawRange(0, state.reduced ? 460 : state.lowPower ? 1000 : 1680)
    const u = (stars.current.material as T.ShaderMaterial).uniforms
    u.clock.value = t
    const shape = kwitis ? [9, 9, 3, 10, 5, 9, 4, 10, 8][n] : n
    stars.current.visible = !kwitis || n !== 0
    u.shape.value = shape
    u.age.value = age
    u.finale.value = final ? 1 : 0
    u.motion.value = state.reduced ? 0 : 1
    u.energy.value = power
    u.pixels.value =
      gl.getPixelRatio() * Math.min(1.35, Math.max(0.78, Math.min(size.width, size.height) / 740))
    u.primary.value.copy(palette[kwitis && final ? 9 : shape][0])
    u.secondary.value.copy(palette[kwitis && final ? 10 : shape][1])
    const show = final && belt
    card.current.visible = show
    if (show) {
      const open = ease(age / 0.5)
      card.current.scale.setScalar(Math.min(0.194, aspect * 0.18) * power * open * (1 + 0.034 * pulse))
      card.current.rotation.set(
        -0.06,
        state.reduced ? 0 : (1 - open) * 1.32 + 0.12 * Math.sin(age * 3),
        -0.034,
      )
    }
    icons.current.visible = !show && (!kwitis || n % 2 === 1 || final)
    if (!show) {
      icons.current.children.forEach((child, i) => {
        const sprite = child as T.Sprite
        sprite.visible = final ? !kwitis || i < 2 : i === 0
        if (!sprite.visible) return
        const idx = kwitis
          ? 6 + (final ? i : Math.floor(n / 2) % 2)
          : belt
            ? n % 2
            : 2 + (final ? i : n % 4)
        sprite.material.map = badges[idx]
        const a = i * Math.PI * 0.5 + Math.PI * 0.25 + (state.reduced ? 0 : age * 0.57)
        const rad = final ? span * 0.29 : 0
        sprite.position.set(Math.cos(a) * rad, Math.sin(a) * rad, 0.04)
        if (kwitis && final)
          sprite.position.set(
            (i - 0.5) * span * 0.52,
            state.reduced ? 0 : 0.032 * span * Math.sin(age * 4 + i * Math.PI),
            0.04,
          )
        sprite.material.opacity = power
        sprite.scale.setScalar(
          span *
            (kwitis ? 0.46 : final ? 0.35 : 0.32) *
            power *
            (1 + 0.18 * pulse) *
            ease(age / 0.28) *
            (final ? 1 : 1 - ease((age - 1.65) / 0.35)),
        )
      })
    }
  })
  return (
    <group ref={group} visible={false}>
      <mesh position-z={-0.22} renderOrder={5}>
        <planeGeometry args={[5, 1.6]} />
        <shaderMaterial
          ref={sky}
          transparent
          depthWrite={false}
          uniforms={{ energy: { value: 0 } }}
          vertexShader={`varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`}
          fragmentShader={`varying vec2 p;uniform float energy;void main(){
         float mask=1.-smoothstep(.14,.48,length(p*vec2(.54,1.)));
         mask*=smoothstep(-.28,-.10,p.y);
         gl_FragColor=vec4(.009,.014,.082,energy*mask*.89);
       }`}
        />
      </mesh>
      <points ref={stars} renderOrder={6} frustumCulled={false}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[seed, 3]} />
        </bufferGeometry>
        <shaderMaterial
          transparent
          depthWrite={false}
          blending={T.AdditiveBlending}
          uniforms={params}
          vertexShader={vertex}
          fragmentShader={fragment}
        />
      </points>
      <KwitisFlight badge={badges[7]} />
      <group ref={icons}>
        {[0, 1, 2, 3].map((i) => (
          <sprite key={i} renderOrder={8}>
            <spriteMaterial map={badges[0]} transparent depthWrite={false} />
          </sprite>
        ))}
      </group>
      <group ref={card} position-z={0.065}>
        <ClaudeCard />
      </group>
    </group>
  )
}
