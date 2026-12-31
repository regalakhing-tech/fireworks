import { useLoader, useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as T from 'three'
import fragmentShader from '../shaders/atmosphere.frag?raw'

import { state } from '../config/fireworks'
export default function Earth() {
  const map = useLoader(T.TextureLoader, '/textures/archipelago.webp')
  map.colorSpace = T.SRGBColorSpace
  const material = useRef<T.ShaderMaterial>(null!)

  const uniforms = useMemo(() => ({ tex: { value: map }, time: { value: 0 } }), [map])
  useFrame(() => {
    material.current.uniforms.time.value = state.idle
  })
  return (
    <group position={[0, -13.93, -11.41]}>
      <mesh>
        <sphereGeometry args={[16.3, 144, 96]} />
        <shaderMaterial
          ref={material}
          uniforms={uniforms}
          vertexShader={`
 varying vec3 N;varying vec3 eye;
 void main(){N=normal;eye=cameraPosition-(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`}
          fragmentShader={fragmentShader}
        />
      </mesh>
      <mesh scale={1.032}>
        <sphereGeometry args={[16.3, 128, 72]} />
        <shaderMaterial
          vertexShader={`varying float rim;void main(){vec4 p=modelViewMatrix*vec4(position,1.);rim=dot(normalize(normalMatrix*normal),normalize(p.xyz));gl_Position=projectionMatrix*p;}`}
          fragmentShader={`varying float rim;void main(){gl_FragColor=vec4(.03,.33,1.,pow(min(rim*3.85,1.),3.)*.83);}`}
          transparent
          depthWrite={false}
          blending={T.AdditiveBlending}
          side={T.BackSide}
        />
      </mesh>
    </group>
  )
}
