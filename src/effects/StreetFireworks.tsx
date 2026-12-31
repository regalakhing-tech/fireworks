import * as T from 'three'
import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { layout, random, state } from '../config/fireworks'
import { Glow } from './Sparks'
import { playSide } from '../audio'

const count = 20
export default function StreetFireworks() {
  const strip = useRef<T.InstancedMesh>(null!),
    root = useRef<T.Group>(null!),
    flash = useRef<T.Group>(null!),
    sparks = useRef<T.Points>(null!)
  const obj = useMemo(() => new T.Object3D(), [])
  const data = useMemo(() => {
    const rand = random(442)
    return new Float32Array(Array.from({ length: 880 * 3 }, rand))
  }, [])
  useFrame(({ size }) => {
    const { w, narrow, h } = layout(size.width / size.height)
    root.current.visible = state.t < 0 && state.selected === -1
    if (!root.current.visible) return
    const elapsed = performance.now() / 1000 - state.sideStart
    const belt = state.side === 0
    const z = narrow ? 5.23 : 1.76
    const k = (11 - z) / 11
    root.current.position.set(0, 0.064, z)
    root.current.scale.setScalar(k * Math.min(w * 0.236, h * 0.37))
    strip.current.visible = belt || elapsed > 3
    for (let i = 0; i < count; i++) {
      const u = i / (count - 1)
      const lit = elapsed < 2.7 && elapsed > 0.22 + u * 1.87 && belt
      obj.position.set(u - 0.5, 0.007, Math.sin(u * 5) * 0.055 + (i % 2 ? 0.057 : -0.057))
      obj.rotation.set(1.57, i % 2 ? 0.41 : -0.41, 0)
      obj.scale.setScalar(lit ? 0 : 1)
      obj.updateMatrix()
      strip.current.setMatrixAt(i, obj.matrix)
    }
    strip.current.instanceMatrix.needsUpdate = true
    sparks.current.visible = elapsed < 3.2
    flash.current.visible = elapsed < 2.3
    flash.current.position.x = belt ? Math.min(1, Math.max(0, (elapsed - 0.22) / 1.87)) - 0.5 : 0
    flash.current.scale.setScalar((state.reduced ? 0.22 : 0.53) + 0.16 * Math.sin(elapsed * 45))
    const mat = sparks.current.material as T.ShaderMaterial
    mat.uniforms.elapsed.value = elapsed
    mat.uniforms.belt.value = belt ? 1 : 0
  })
  return (
    <group ref={root}>
      <instancedMesh ref={strip} args={[undefined, undefined, count]} frustumCulled={false}>
        <cylinderGeometry args={[0.027, 0.027, 0.148, 10]} />
        <shaderMaterial
          vertexShader={`varying vec2 tex;void main(){tex=uv;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`}
          fragmentShader={`varying vec2 tex;void main(){float b=abs(tex.y-.5);vec3 c=b>.36||b<.045?vec3(1.,.6,.06):vec3(.99,.026,.014);gl_FragColor=vec4(c*(.67+.31*cos(6.28*tex.x)),1.);
 #include <colorspace_fragment>
 }`}
        />
      </instancedMesh>
      <mesh
        onClick={(e) => {
          e.stopPropagation()
          playSide(0)
        }}
      >
        <boxGeometry args={[1.1, 0.13, 0.33]} />
        <meshBasicMaterial visible={false} />
      </mesh>
      <group ref={flash}>
        <Glow at={[0, 0.01, 0.03]} color="#ff7b12" size={1.33} />
        <Glow at={[0, 0.02, 0.04]} color="#fffcd2" size={0.49} />
      </group>
      <points ref={sparks} frustumCulled={false}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[data, 3]} />
        </bufferGeometry>
        <shaderMaterial
          transparent
          depthWrite={false}
          blending={T.AdditiveBlending}
          uniforms={{ elapsed: { value: 10 }, belt: { value: 1 } }}
          vertexShader={`uniform float elapsed;uniform float belt;varying vec4 tint;
 void main(){
 float slot=floor(position.x*20.)/19.;
 float a=elapsed-.22-1.87*slot;
 float angle=position.y*6.283;
 float speed=.22+position.z;
 float dx=cos(angle)*a*speed*.61;
 vec3 p=vec3(dx+belt*(slot-.5),a*(1.87-belt*.72)*speed-1.86*a*a,sin(angle)*speed*a);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
 gl_PointSize=2.2+2.1*position.z;
 tint=vec4(mix(vec3(1.,.17,.015),vec3(1.,.94,.43),position.y),float(a>=0.&&p.y>0.)*(1.-smoothstep(.08,.92,a)));
 }`}
          fragmentShader={`varying vec4 tint;void main(){gl_FragColor=vec4(tint.rgb,tint.a*(1.-smoothstep(0.,.5,length(gl_PointCoord-.5))));}`}
        />
      </points>
    </group>
  )
}
