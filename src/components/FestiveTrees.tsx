import { useFrame, useLoader } from '@react-three/fiber'
import { useMemo, useEffect, useRef } from 'react'
import * as T from 'three'
import { layout, random, state } from '../config/fireworks'
import { paint, botPrint, star } from './materials'

// Bake branches, ornaments and circuit garlands once. Only the light shimmer
// changes per frame, so each decorated tree is a single transparent plane.
function tree(cool: boolean, logo: HTMLImageElement, gemini: HTMLImageElement) {
  return paint(448, 800, (c) => {
    const rand = random(cool ? 246 : 975)
    const trim = cool ? '#63e9ff' : '#ffb331'
    const bulbs = cool
      ? ['#67eeff', '#ff83ce', '#baa7ff', '#ffda75']
      : ['#ffb22d', '#ed424d', '#fff478', '#37ffac']
    function glow(x: number, y: number, size: number, color: string) {
      const g = c.createRadialGradient(x, y, 0, x, y, size)
      g.addColorStop(0, color)
      g.addColorStop(1, color + '00')
      c.fillStyle = g
      c.fillRect(x - size, y - size, size * 2, size * 2)
    }
    function dot(x: number, y: number, r: number, color: string) {
      c.fillStyle = color
      c.beginPath()
      c.arc(x, y, r, 0, Math.PI * 2)
      c.fill()
    }
    c.translate(224, 0)
    c.save()
    c.translate(0, 732)
    c.scale(1, 0.23)
    glow(0, 0, 216, '#050315')
    c.restore()
    c.fillStyle = '#401c18'
    c.fillRect(-40, 632, 80, 97)
    for (let row = 5; row >= 0; row--) {
      const y = 190 + row * 95
      const r = 48 + row * 30
      const g = c.createLinearGradient(0, y - 154, 0, y + 40)
      g.addColorStop(0, '#0a171a')
      g.addColorStop(0.7, cool ? '#164860' : '#126044')
      g.addColorStop(1, '#041a25')
      c.fillStyle = g
      c.beginPath()
      c.moveTo(0, y - 144)
      for (let i = 0; i <= 58; i++) {
        const x = i / 29 - 1
        c.lineTo(x * r, y + 28 * (1 - x * x) - rand() * 26)
      }
      c.closePath()
      c.fill()
      for (let i = 0; i < 180; i++) {
        const f = rand(),
          x = (2 * rand() - 1) * r * (1 - 0.75 * f)
        const y0 = y - 115 * f - 28 * Math.abs(x / r) + 12
        c.strokeStyle = i % 5 === 0 ? '#50997899' : i % 2 ? '#001f2caa' : '#277d6b99'
        c.lineWidth = 1 + rand() * 5
        c.beginPath()
        c.moveTo(x, y0)
        c.lineTo(x + (x / r) * 26, y0 + 16 + rand() * 14)
        c.stroke()
      }
      // Stepped gold traces loop from branch to branch like a circuit board.
      const n = row + 3
      for (const dir of [-1, 1]) {
        let prev = y + 10
        for (let j = 1; j <= n; j++) {
          const x = (dir * j * r * 0.95) / n
          const next = y + 10 - 56 * (j / n) ** 2
          c.beginPath()
          c.moveTo((x * (j - 1)) / j, prev)
          c.lineTo(x, prev)
          c.lineTo(x, next)
          c.strokeStyle = trim
          c.lineWidth = 3
          c.stroke()
          const color = bulbs[Math.floor(rand() * 4)]
          glow(x, next, 22, color)
          dot(x, next, 6, color)
          dot(x, next, 3, '#fffbd6')
          prev = next
          if (j % 2 === 1 && row > 0) {
            const oy = next - 31
            dot(x, oy, 12, color)
            glow(x - 3, oy - 5, 7, '#ffffff')
          }
        }
      }
    }
    // Robot ornaments topped with a tilted Santa cap.
    c.save()
    c.translate(0, 349)
    c.shadowColor = trim
    c.shadowBlur = 25
    botPrint(c, 0, 0, 16, cool ? '#549dff' : '#ff742c')
    c.shadowBlur = 0
    if (cool) c.drawImage(logo, -27, -38, 54, 54)
    c.rotate(-0.13)
    c.fillStyle = '#e01f34'
    c.beginPath()
    c.moveTo(-78, -58)
    c.quadraticCurveTo(-6, -200, 105, -92)
    c.lineTo(57, -95)
    c.lineTo(74, -58)
    c.fill()
    c.fillStyle = '#fff6dc'
    c.beginPath()
    c.roundRect(-85, -74, 169, 26, 13)
    c.fill()
    dot(101, -89, 17, '#fff6dc')
    c.restore()
    // Parol topper, illuminated logo bauble and wrapped presents.
    glow(0, 85, 86, trim)
    c.shadowColor = trim
    c.shadowBlur = 20
    c.fillStyle = '#ffbd28'
    star(c, 0, 86, 65)
    c.fillStyle = '#fff9b4'
    star(c, 0, 86, 47)
    c.shadowBlur = 0
    glow(0, 526, 77, trim)
    dot(0, 526, 52, trim)
    dot(0, 526, 46, '#fff9e8')
    c.drawImage(cool ? gemini : logo, -36, 490, 72, 72)
    for (const [x, y, w, col] of [
      [-124, 651, 92, 0],
      [51, 663, 82, 1],
      [-60, 683, 72, 2],
      [2, 702, 51, 3],
    ]) {
      c.fillStyle = bulbs[col]
      c.fillRect(x, y, w, w * 0.78)
      c.fillStyle = '#18082377'
      c.fillRect(x, y, w * 0.24, w * 0.78)
      c.fillStyle = '#ffdfa2'
      c.fillRect(x + w * 0.51, y, w * 0.14, w * 0.78)
      c.fillRect(x - 2, y + 6, w + 4, 9)
    }
  })
}
export default function FestiveTrees() {
  const [claude, codex, gemini] = useLoader(
    T.ImageLoader,
    ['claude', 'codex', 'gemini'].map((name) => '/logos/' + name + '-color.svg'),
  )
  const trees = useMemo(
    () => [tree(false, claude, gemini), tree(true, codex, gemini)],
    [claude, codex, gemini],
  )
  useEffect(() => () => trees.forEach((tex) => tex.dispose()), [trees])
  const root = useRef<T.Group>(null!)
  useFrame(({ size }) => {
    const { y, w, h, narrow } = layout(size.width / size.height)
    const depth = y / (h * (narrow ? 0.12 : 0.167))
    const height = Math.min(h * (narrow ? 0.29 : 0.39), w * (narrow ? 0.402 : 0.255)) * depth
    root.current.children.forEach((node, i) => {
      const sign = i ? 1 : -1
      node.position.set(
        sign * w * depth * (narrow ? 0.45 : i ? 0.414 : 0.447),
        height * 0.425,
        11 * (1 - depth),
      )
      node.scale.set(height * 0.56, height, 1)
      const m = (node as T.Mesh<T.PlaneGeometry, T.ShaderMaterial>).material
      m.uniforms.time.value = state.idle + i
      m.uniforms.fade.value = 1 - T.MathUtils.smoothstep(state.t, 0.45, 1.65)
    })
    root.current.visible = state.t < 1.65
  })
  return (
    <group ref={root}>
      {trees.map((map, i) => (
        <mesh key={i} renderOrder={-7}>
          <planeGeometry />
          <shaderMaterial
            transparent
            depthWrite={false}
            uniforms={{ art: { value: map }, time: { value: 0 }, fade: { value: 1 } }}
            vertexShader={`varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`}
            fragmentShader={`varying vec2 st;uniform sampler2D art;uniform float time,fade;
 void main(){
  vec4 c=texture2D(art,st);
  float light=smoothstep(.36,.90,max(c.r,max(c.g,c.b)));
  float sparkle=pow(max(0.,sin(52.*st.x+st.y*80.+time*3.)),6.);
  c.rgb*=.86+light*(.18+.54*sparkle);
  gl_FragColor=vec4(c.rgb,c.a*fade);
  #include <colorspace_fragment>
 }`}
          />
        </mesh>
      ))}
    </group>
  )
}
