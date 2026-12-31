import { useMemo, useEffect, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Center, Text3D } from '@react-three/drei'
import * as T from 'three'
import { state } from '../config/fireworks'
import { Glow } from '../effects/Sparks'

// A custom set of angular, chamfered numerals. Each face and the bevel are
// separate material groups so the edges reflect the sky as the year turns.
const two = [
  0, 77, 0, 92, 10, 100, 65, 100, 77, 88, 77, 58, 64, 47, 24, 32, 24, 21, 64, 21, 77, 30, 77, 0, 0, 0, 0,
  42, 13, 52, 53, 67, 53, 79, 14, 79, 0, 69,
]
const zero = [0, 12, 0, 88, 12, 100, 65, 100, 77, 88, 77, 12, 65, 0, 12, 0]
const cutout = [25, 24, 29, 20, 48, 20, 52, 24, 52, 76, 48, 80, 29, 80, 25, 76]
const seven = [0, 100, 78, 100, 78, 81, 47, 16, 47, 0, 17, 0, 17, 12, 50, 79, 14, 79, 0, 68]
function outline(points: number[], offset: number) {
  const path = new T.Shape()
  for (let j = 0; j < points.length; j += 2) {
    const y = points[j + 1] / 100
    const x = (points[j] + offset - 168 + 8 * y) * 0.01645
    if (!j) path.moveTo(x, (y - 0.5) * 1.7)
    else path.lineTo(x, (y - 0.5) * 1.7)
  }
  path.closePath()
  return path
}
function ArmoredYear({ last = false }: { last?: boolean }) {
  const mat = useRef<T.ShaderMaterial>(null!)
  const geometry = useMemo(() => {
    const ring = outline(zero, 86)
    ring.holes.push(outline(cutout, 86))
    const shapes = last
      ? [outline(seven, 0)]
      : [outline(two, 0), ring, outline(two, 172), outline(seven, 258)]
    return new T.ExtrudeGeometry(shapes, {
      depth: 0.15,
      bevelEnabled: true,
      bevelSize: 0.031,
      bevelThickness: 0.032,
      bevelSegments: 3,
    }).center()
  }, [last])
  useEffect(() => () => geometry.dispose(), [geometry])
  useFrame(() => {
    mat.current.uniforms.time.value = state.idle
  })
  return (
    <>
      <Glow at={[0, 0, -0.32]} size={last ? 2.15 : 6.2} color="#00ff6a" alpha={0.57} />
      <mesh geometry={geometry}>
        <shaderMaterial
          ref={mat}
          attach="material-0"
          uniforms={{ time: { value: 0 } }}
          vertexShader={`varying vec2 p;
 void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`}
          fragmentShader={`varying vec2 p;
 uniform float time;
 void main(){
 float y=clamp(p.y/1.7+.5,0.,1.);
 float v=y+.048*sin(p.x*1.31);
 vec3 jade=mix(vec3(.001,.20,.055),vec3(.014,.96,.197),smoothstep(0.,.46,v));
 vec3 silver=mix(vec3(.003,.41,.126),vec3(.46,1.34,.62),smoothstep(.47,1.,v));
 vec3 color=mix(jade,silver,smoothstep(.435,.50,v));
 color+=vec3(.09,.41,.19)*pow(1.-y,10.);
 float band=p.x-.53*p.y-4.*sin(time*.94);
 color+=exp(-band*band*4.)*vec3(.18,.41,.21);
 color+=.016*sin(p.y*600.);
 gl_FragColor=vec4(color,1.);
 #include <colorspace_fragment>
 }`}
        />
        <meshStandardMaterial
          attach="material-1"
          color="#97ffc3"
          emissive="#064226"
          roughness={0.2}
          metalness={0.85}
        />
      </mesh>
    </>
  )
}

function Numerals({ digits, bbm = false, size }: { digits: string; bbm?: boolean; size: number }) {
  return (
    <Center>
      <Text3D
        key={digits}
        font={!bbm ? '/textures/serif.json' : '/textures/title.json'}
        size={size}
        height={0.18}
        bevelEnabled
        bevelThickness={0.028}
        bevelSize={0.018}
        bevelSegments={3}
      >
        {digits}
        {bbm ? (
          <>
            <shaderMaterial
              attach="material-0"
              vertexShader={`varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`}
              fragmentShader={`varying vec2 p; void main(){
    float h=p.y+.05*p.x;
    vec3 color=mix(vec3(.52,.006,.022),vec3(1.,.076,.056),smoothstep(0.,.9,h));
    color=mix(color,mix(vec3(.007,.09,.9),vec3(.08,.45,1.32),smoothstep(.9,1.68,h)),step(.9,h));
    color=mix(color,vec3(1.,.95,.73),1.-smoothstep(.022,.04,abs(h-.9)));
    gl_FragColor=vec4(color,1.);
    #include <colorspace_fragment>
    }`}
            />
            <meshStandardMaterial
              attach="material-1"
              emissive="#ff9a16"
              color="#ffcc49"
              metalness={0.68}
            />
          </>
        ) : (
          <meshStandardMaterial color="#ff935d" emissive="#e96133" metalness={0.34} roughness={0.23} />
        )}
      </Text3D>
    </Center>
  )
}
function CombinedYear() {
  return (
    <>
      <group position-x={-1.965}>
        <Numerals digits="2" bbm size={1.54} />
      </group>
      <group position-x={-0.08}>
        <Numerals digits="02" size={1.82} />
      </group>
      <group position-x={1.91} scale={0.883}>
        <ArmoredYear last />
      </group>
    </>
  )
}
export default function Year({ selected }: { selected: number }) {
  const bbm = selected === 0
  return (
    <group position-y={-0.23}>
      {selected === 3 ? (
        <CombinedYear />
      ) : selected === 2 ? (
        <ArmoredYear />
      ) : (
        <Numerals digits="2027" bbm={bbm} size={bbm ? 1.48 : 1.58} />
      )}
      {bbm &&
        [-1, 1].map((i) => (
          <group key={i} position={[2.73 * i, 0, 0]} scale={0.21}>
            {Array.from({ length: 8 }, (_, j) => (
              <mesh key={j} rotation-z={(j * Math.PI) / 8}>
                <boxGeometry args={[0.12, j % 2 ? 1.47 : 2.52, 0.11]} />
                <meshBasicMaterial color="#ffdc66" />
              </mesh>
            ))}
          </group>
        ))}
    </group>
  )
}
