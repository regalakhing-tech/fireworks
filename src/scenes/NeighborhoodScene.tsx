import { useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { useTexture } from '@react-three/drei'
import * as T from 'three'
import { layout, state, random, clamp } from '../config/fireworks'
import Burst from '../effects/FireworkExplosion'
import { Sparks, Glow } from '../effects/Sparks'
import StreetFireworks from '../effects/StreetFireworks'
import Houses from './Houses'
import Character from '../components/Character'
import FestiveTrees from '../components/FestiveTrees'
import StreetBots from '../components/StreetBots'
const shades = [
  ['#ffad40', '#ffe3a1', '#ff772d'],
  ['#ed447d', '#ff99bb', '#ff513e'],
  ['#27a9ff', '#8193ff', '#8df6ff'],
  ['#bb76ff', '#f1bcff', '#5494ff'],
]
function narrowHeight(w: number, h: number) {
  return Math.min(h, w * 1.24)
}
function Street() {
  const map = useTexture('/textures/street.webp')
  map.colorSpace = T.SRGBColorSpace
  const { y, h, w, step } = useThree((st) => layout(st.size.width / st.size.height))
  const depth = (11 * y) / (h * 0.119),
    k = depth / 11
  const mat = useMemo(
    () => ({
      tex: { value: map },
      eye: { value: y },
      wh: { value: new T.Vector2(w, h) },
      stepX: { value: step },
      clk: { value: 0 },
      hi: { value: -1 },
      blur: { value: 0 },
    }),
    [map, w, h, y, step],
  )
  const ground = useRef<T.ShaderMaterial>(null!)
  const back = useRef<T.MeshBasicMaterial>(null!)
  useFrame(() => {
    ground.current.uniforms.clk.value = state.idle
    ground.current.uniforms.hi.value = state.selected
    mat.blur.value = clamp(state.t - 1) * 2.32
    back.current.opacity = 1 - Math.min(1, Math.max(0, (state.t - 9.13) * 1.25))
  })
  return (
    <>
      <mesh position={[0, y + (narrowHeight(w, h) - h) * k * 0.119, 11 - depth]} renderOrder={-9}>
        <planeGeometry args={[w * k * 1.65, narrowHeight(w, h) * k, 1, 1]} />
        <meshBasicMaterial
          ref={back}
          map={map}
          color="#c8cce5"
          transparent
          onBeforeCompile={(s) => {
            s.uniforms.bgBlur = mat.blur
            s.fragmentShader =
              'uniform float bgBlur;' +
              s.fragmentShader.replace(
                '#include <map_fragment>',
                'vec2 st=vec2((vMapUv.x-.5)*1.65+.5,vMapUv.y);st.x=abs(mod(st.x-1.,2.)-1.);diffuseColor*=texture2D(map,st, bgBlur);diffuseColor.a*=1.-smoothstep(.9,1.,st.y);',
              )
          }}
        />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0, (11 - depth + 22) * 0.5]} receiveShadow>
        <planeGeometry args={[80, depth + 11]} />
        <shaderMaterial
          ref={ground}
          uniforms={mat}
          vertexShader={`varying vec3 wp;
 void main(){vec4 p=modelMatrix*vec4(position,1.);wp=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`}
          fragmentShader={`
 varying vec3 wp;uniform sampler2D tex;uniform float eye,stepX,clk,hi;uniform vec2 wh;
 float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*4375.5453);}
 void main(){
 vec2 uv=.5+vec2(wp.x,-eye)*11./max(3.,11.-wp.z)/wh;
 uv=abs(mod(uv-1.,2.)-1.);
 float nearSide=smoothstep(4.8,7.,abs(wp.x))+smoothstep(3.6,6.4,wp.z);
 vec2 tile=vec2(wp.x*.105,wp.z*.24);
 vec3 ground=texture2D(tex,vec2(abs(mod(tile.x,2.)-1.),.09+.21*abs(mod(tile.y,2.)-1.))).rgb;
 vec3 base=mix(texture2D(tex,uv).rgb,ground*.62,min(1.,nearSide))*vec3(.58,.605,.78);
 float n=hash(floor(wp.xz*vec2(45.,112.)));
 float noise=hash(floor(wp.zx*vec2(91.,3.)));
 for(int i=0;i<3;i++){
 vec2 d=wp.xz-vec2((float(i)-1.)*stepX,0.);
 vec3 tint=i==0?vec3(.026,.215,1.):i==1?vec3(1.,.19,.014):vec3(.0,.92,.35);
 float shine=exp(-pow(abs(d.x+(noise-.5)*.18)*2.1,1.55))*exp(-abs(d.y)*.42)*smoothstep(-.42,.41,d.y);
 base+=tint*(shine*(.043+.5*n*noise)+.16*exp(-length(d)*1.9))*(hi==float(i)?2.:1.)*(1.+.07*sin(clk*12.));
 base*=.27+.73*smoothstep(.29,.96,length(d));
 }
 gl_FragColor=vec4(base,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`}
        />
      </mesh>
    </>
  )
}
function Lanterns() {
  const { w, h, y, narrow } = useThree((st) => layout(st.size.width / st.size.height))
  const lights = useMemo(() => {
    const rnd = random(673)
    return Array.from({ length: 27 }, (_, i) => [i / 27, rnd()])
  }, [])
  return (
    <>
      {[-1, 1].map((d) => (
        <group key={d}>
          {lights.map(([t, r], j) => {
            const z = -0.2 - 12 * t,
              k = (11 - z) / 11
            const x = w * (0.5 - 0.247 * t) * d * k
            return (
              <Glow
                key={j}
                at={[x, y + (0.068 - 0.159 * t - 0.029 * Math.sin(t * 9.42)) * h * k, z]}
                color={['#ff9633', '#ffed7a', '#ffa64a', '#fb535a', '#8ed1ff'][j % 5]}
                size={k * (narrow ? 0.1 : 0.19) * (0.7 + r)}
                alpha={0.73}
              />
            )
          })}
        </group>
      ))}
    </>
  )
}
export default function NeighborhoodScene() {
  const { w, h, y, narrow } = useThree((st) => layout(st.size.width / st.size.height))
  const root = useRef<T.Group>(null!),
    station = useRef<T.Group>(null!)
  useFrame(() => {
    root.current.visible = state.t < 10
    station.current.visible = state.t > 7.16
    station.current.scale.y = 0.02 + 0.98 * clamp((state.t - 7.16) * 2)
    station.current.position.y = 0.39 * station.current.scale.y
  })
  const k = narrow ? 1.18 : 2
  return (
    <group ref={root}>
      <Street />
      <FestiveTrees />
      <StreetFireworks />
      <Houses />
      <Lanterns />
      {[
        [0.201, 0.254, 0.134, 0.4, 0],
        [0.797, 0.23, 0.141, 1.95, 1],
        [0.266, 0.343, 0.067, 2.78, 3],
        [0.729, 0.37, 0.078, 0.53, 2],
        [0.133, 0.33, 0.061, 3.65, 1],
        [0.868, 0.295, 0.079, 3.21, 0],
      ].map(([x, v, r, o, i], j) => (
        <Burst
          key={j}
          at={[(x - 0.5) * w * k, y + (0.5 - v - (narrow ? 0.048 : 0)) * h * k, 11 - 11 * k]}
          radius={r * h * k * (narrow ? 0.53 : 1)}
          theme={0}
          offset={o}
          period={3.8 + j * 0.044}
          colors={shades[i]}
        />
      ))}
      <group position={[0, 0, -3.7]}>
        <Sparks amount={130} float width={w * 1.24} height={h * 0.81} />
      </group>
      <mesh position-y={0.003} rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[27, 21]} />
        <shadowMaterial transparent opacity={0.46} depthWrite={false} />
      </mesh>
      <Character />
      <StreetBots />
      <group ref={station} position={[-3, 0.39, 5.71]} rotation-y={-0.41}>
        <mesh>
          <boxGeometry args={[2.4, 0.75, 0.114]} />
          <meshStandardMaterial color="#46adff" transparent opacity={0.24} metalness={0.26} />
        </mesh>
        {[-1, 1].map((d) => (
          <mesh key={d} position-x={1.2 * d}>
            <cylinderGeometry args={[0.065, 0.089, 0.92]} />
            <meshStandardMaterial color="#132847" />
          </mesh>
        ))}
        <mesh position-y={0.38}>
          <boxGeometry args={[2.5, 0.036, 0.132]} />
          <meshBasicMaterial color="#9bdeff" />
        </mesh>
      </group>
    </group>
  )
}
