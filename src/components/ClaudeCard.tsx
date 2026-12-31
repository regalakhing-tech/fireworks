import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as T from 'three'
import { ease, random, state } from '../config/fireworks'
import { paint, botPrint } from './materials'
import { Glow } from '../effects/Sparks'

const width = 4.04,
  height = 2.54
function face() {
  return paint(1528, 960, (c) => {
    const base = c.createLinearGradient(0, 0, 1528, 960)
    base.addColorStop(0, '#572e25')
    base.addColorStop(0.29, '#271818')
    base.addColorStop(0.5, '#24191b')
    base.addColorStop(0.83, '#913718')
    base.addColorStop(1, '#f57942')
    c.fillStyle = base
    c.fillRect(0, 0, 1528, 960)
    const r = random(721)
    for (let j = 0; j < 5300; j++) {
      c.fillStyle = j % 2 ? '#fff7db08' : '#14061313'
      c.fillRect(1528 * r(), 960 * r(), r() * 440, 0.76)
    }
    c.save()
    c.translate(1240, 607)
    c.rotate(0.44)
    for (let j = 0; j < 67; j++) {
      c.beginPath()
      c.ellipse(0, 0, 199 + j * 6, 242 + j * 11, 0.016 * j, 0, Math.PI * 2)
      c.strokeStyle = j % 6 ? '#ffb48855' : '#ffddb78c'
      c.lineWidth = j % 6 ? 1.4 : 3.3
      c.stroke()
    }
    c.restore()
    c.fillStyle = '#f48154'
    c.save()
    c.translate(143, 145)
    for (let j = 0; j < 12; j++) {
      c.rotate(Math.PI / 6)
      c.beginPath()
      c.roundRect(-9, -67 + r() * 10, 18, 72, 6)
      c.fill()
    }
    c.restore()
    c.font = 'bold 104px Georgia,serif'
    c.fillStyle = '#fff1da'
    c.fillText('Claude Code', 245, 177)
    c.lineWidth = 3
    c.strokeStyle = '#ffbf98'
    c.beginPath()
    c.roundRect(1215, 82, 218, 110, 55)
    c.stroke()
    c.font = '760 56px "Outfit Variable"'
    c.fillStyle = '#ffdebd'
    c.fillText('PRO', 1269, 157)
    // Chip inlay with etched contacts
    c.save()
    c.translate(98, 332)
    const gold = c.createLinearGradient(0, 0, 175, 145)
    for (const [t, color] of [
      [0, '#ac6a34'],
      [0.36, '#ffedab'],
      [0.58, '#d8a24b'],
      [0.8, '#fff3bc'],
      [1, '#be7940'],
    ] as const)
      gold.addColorStop(t, color)
    c.fillStyle = gold
    c.beginPath()
    c.roundRect(0, 0, 189, 146, 24)
    c.fill()
    c.lineWidth = 4
    c.strokeStyle = '#784522'
    c.stroke(
      new Path2D(
        'M0 46H60 M0 99H60 M130 46H189 M130 99H189 M50 0L73 29 M50 146L73 117 M139 0L116 29 M139 146L116 117',
      ),
    )
    c.beginPath()
    c.roundRect(60, 29, 70, 88, 14)
    c.stroke()
    c.restore()
    c.font = '600 47px "Outfit Variable"'
    c.fillStyle = '#ffb893'
    c.fillText('MONTHLY SUBSCRIPTION', 95, 641)
    c.font = '760 204px "Outfit Variable"'
    c.fillStyle = '#fff7e6'
    c.fillText('$20', 81, 841)
    c.font = '500 70px "Outfit Variable"'
    c.fillText('/ month', 477, 835)
    c.save()
    c.shadowColor = '#2d1309'
    c.shadowBlur = 35
    c.shadowOffsetY = 15
    botPrint(c, 1229, 601, 33, '#ffb284')
    c.restore()
    c.lineWidth = 4
    c.strokeStyle = '#ffe0bba3'
    c.beginPath()
    c.roundRect(13, 13, 1502, 934, 71)
    c.stroke()
  })
}
const shape = new T.Shape()
const x = width / 2,
  y = height / 2,
  r = 0.2
shape.moveTo(-x + r, -y)
shape.lineTo(x - r, -y)
shape.quadraticCurveTo(x, -y, x, -y + r)
shape.lineTo(x, y - r)
shape.quadraticCurveTo(x, y, x - r, y)
shape.lineTo(-x + r, y)
shape.quadraticCurveTo(-x, y, -x, y - r)
shape.lineTo(-x, -y + r)
shape.quadraticCurveTo(-x, -y, -x + r, -y)
const edge = { depth: 0.047, bevelThickness: 0.016, bevelSize: 0.016, bevelSegments: 3 }
let cardTexture: T.CanvasTexture | undefined
export function ClaudeCard() {
  const tex = useMemo(() => (cardTexture ??= face()), [])
  const material = useRef<T.ShaderMaterial>(null!)

  useFrame(() => {
    material.current.uniforms.clock.value = state.idle
  })
  return (
    <>
      <Glow at={[0, 0, -0.24]} size={6.2} color="#ff762d" alpha={0.48} />
      <mesh>
        <extrudeGeometry args={[shape, edge]} />
        <meshStandardMaterial metalness={0.74} roughness={0.23} color="#ffb679" />
      </mesh>
      <mesh position-z={0.065} renderOrder={7}>
        <shapeGeometry args={[shape]} />
        <shaderMaterial
          transparent
          depthWrite={false}
          ref={material}
          uniforms={{ face: { value: tex }, clock: { value: 0 } }}
          vertexShader={`varying vec2 st;
 void main(){st=position.xy/vec2(4.04,2.54)+.5;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`}
          fragmentShader={`varying vec2 st;uniform sampler2D face;uniform float clock;
 void main(){
 vec3 base=texture2D(face,st).rgb;
 float angle=st.x-.36*st.y+.13;
 float dist=angle-(.5+.95*sin(clock*1.72));
 float shine=.24*exp(-180.*dist*dist)+.055*exp(-15.*dist*dist);
 vec3 color=base+vec3(1.,.83,.68)*shine*(.29+base);
 gl_FragColor=vec4(color,1.);
 #include <colorspace_fragment>
 }`}
        />
      </mesh>
    </>
  )
}
export function GalaxyCard() {
  const group = useRef<T.Group>(null!)
  useFrame(({ camera, size }) => {
    const { t, idle, reduced } = state
    const a = ease((t - 28.98) / 0.78) * (1 - ease((t - 31.77) / 0.77))
    group.current.visible = a > 0
    if (a === 0) return
    const mobile = size.width / size.height < 1
    group.current.position.set(0, 1.55, 2.23)
    group.current.quaternion.copy(camera.quaternion)
    group.current.scale.setScalar(a * (mobile ? 0.97 : 1.04))
    if (!reduced) {
      group.current.rotateY((1 - a) * 1.2 + Math.sin(idle * 2) * 0.16)
      group.current.rotateZ(0.05 * Math.sin(idle * 1.5))
    }
  })
  return (
    <group ref={group}>
      <ClaudeCard />
    </group>
  )
}
