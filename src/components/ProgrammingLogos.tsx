import * as T from 'three'
import { useMemo, useRef, useEffect } from 'react'
import { useFrame, useLoader } from '@react-three/fiber'
import { languages } from '../config/programmingLanguages'
import { state, ease, random, mix } from '../config/fireworks'
import { paint } from './materials'
import { endPoint } from '../animations/cameraTimeline'

const columns = 8,
  rows = Math.ceil(languages.length / columns),
  tile = 192
const n = languages.length,
  inner = Math.round(n * 0.4)
// One texture and two instanced draws for the complete galaxy and its streaks.
export function iconAtlas(originals: T.Texture[]) {
  return paint(columns * tile, rows * tile, (c) => {
    originals.forEach((image, i) => {
      c.save()
      c.translate((i % columns) * tile, Math.floor(i / columns) * tile)
      const glow = c.createRadialGradient(96, 77, 3, 96, 77, 78)
      glow.addColorStop(0, '#a5b5ff9a')
      glow.addColorStop(1, '#8d8dec00')
      c.fillStyle = glow
      c.fillRect(0, 0, 192, 158)
      c.shadowColor = '#b9e5ff'
      c.shadowBlur = 6
      c.drawImage(image.image, 44, 20, 104, 104)
      c.shadowColor = '#000111'
      c.shadowBlur = 4
      c.textAlign = 'center'
      c.font = '700 28px "Outfit Variable"'
      c.strokeStyle = '#030d23'
      c.lineWidth = 5
      c.lineJoin = 'round'
      const name = languages[i][0]
      c.strokeText(name, 96, 159, 184)
      c.fillStyle = '#fff'
      c.fillText(name, 96, 159, 184)
      c.restore()
    })
  })
}
const iconVertex = `varying vec2 st;
uniform float rows;
void main(){
 float idx=float(gl_InstanceID);
 vec2 tile=vec2(mod(idx,8.),rows-1.-floor(idx/8.));
 st=(tile+uv)/vec2(8.,rows);
 gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
}`
const iconFragment = `uniform sampler2D atlas;
varying vec2 st;
void main(){
 gl_FragColor=texture2D(atlas,st);
 #include <colorspace_fragment>
}`
const arc = (v: number) => Math.sign(v) * Math.pow(Math.abs(v), 0.715)
export default function Logos() {
  const logos = useRef<T.InstancedMesh>(null!),
    trails = useRef<T.InstancedMesh>(null!)
  const atlas = useLoader(T.TextureLoader, '/textures/technologies.webp')
  atlas.colorSpace = T.SRGBColorSpace
  const uniforms = useMemo(() => ({ atlas: { value: atlas }, rows: { value: rows } }), [atlas])
  const data = useMemo(() => {
    const r = random(76322)
    return languages.map(() => ({
      phase: r() * 6.28,
      depth: r(),
      delay: r() * 1.24,
      color: new T.Color().setHSL(r(), 0.91, 0.65),
    }))
  }, [])
  const obj = useMemo(() => new T.Object3D(), [])
  const target = useMemo(() => new T.Vector3(), [])
  useEffect(() => {
    data.forEach((d, i) => trails.current.setColorAt(i, d.color))
  }, [data])
  useFrame(({ camera, size }) => {
    const { t, idle } = state
    logos.current.visible = t >= 26.37
    trails.current.visible = t >= 26.37 && t < 30
    if (!logos.current.visible) return
    const aspect = size.width / size.height,
      portrait = aspect < 1
    const expand = ease((t - 31.42) / 2.69)
    const halfView = Math.tan(((camera as T.PerspectiveCamera).fov * Math.PI) / 360)
    data.forEach(({ phase, depth, delay }, i) => {
      const a = ease((t - 26.4 - delay) / (1.85 + depth * 1.18))
      const outer = i >= inner,
        count = outer ? n - inner : inner
      const angle = ((outer ? i - inner : i) * Math.PI * 2) / count + idle * (outer ? 0.046 : -0.064)
      const distance = camera.position.z - 0.38 - depth * 0.82 - Math.sin(phase + idle * 0.66) * 0.16
      const h = halfView * distance,
        w = h * aspect
      let x = arc(Math.sin(angle)) * w * (outer ? 0.91 : mix(0.65, portrait ? 0.73 : 0.715, expand))
      const y =
        (arc(Math.cos(angle)) *
          (outer ? (portrait ? 0.702 : 0.8) : mix(0.556, portrait ? 0.54 : 0.62, expand)) +
          0.076) *
        h
      // Reserve a clear central area for the full greeting even on square displays.
      if (!outer && Math.abs(y / h - 0.063) < (portrait ? 0.41 : 0.51)) {
        const minX = Math.min(0.73, 0.47 / aspect + 0.15) * w
        if (Math.abs(x) < minX) x = mix(x, Math.sign(x) * minX, expand)
      }
      target.set(x, y, -distance).applyQuaternion(camera.quaternion).add(camera.position)
      obj.position.copy(endPoint).lerp(target, a)
      obj.position.z += Math.sin(a * Math.PI) * depth * 4.5
      obj.quaternion.copy(camera.quaternion)
      obj.rotateY((1 - a) * Math.PI * 2 + Math.sin(idle + phase) * 0.18)
      obj.rotateZ(Math.cos(idle + phase) * 0.1 * (1 - expand))
      obj.scale.setScalar(a * mix(0.99 + depth * 0.15, 0.9, expand) * Math.min(w / 4.85, h / 4.65))
      obj.updateMatrix()
      logos.current.setMatrixAt(i, obj.matrix)
      if (trails.current.visible) {
        obj.scale.set(3.2 * Math.sin(Math.PI * a), 0.016, 1)
        obj.quaternion.copy(camera.quaternion)
        obj.rotateZ(Math.atan2(target.y - endPoint.y, target.x - endPoint.x))
        obj.translateX(-obj.scale.x * 0.5)
        obj.updateMatrix()
        trails.current.setMatrixAt(i, obj.matrix)
      }
    })
    logos.current.instanceMatrix.needsUpdate = true
    if (trails.current.visible) trails.current.instanceMatrix.needsUpdate = true
  })
  return (
    <>
      <instancedMesh ref={logos} args={[undefined, undefined, n]} frustumCulled={false} renderOrder={4}>
        <planeGeometry />
        <shaderMaterial
          transparent
          depthTest={false}
          depthWrite={false}
          side={T.DoubleSide}
          forceSinglePass
          vertexShader={iconVertex}
          fragmentShader={iconFragment}
          uniforms={uniforms}
        />
      </instancedMesh>
      <instancedMesh ref={trails} args={[undefined, undefined, n]} frustumCulled={false}>
        <planeGeometry />
        <meshBasicMaterial transparent opacity={0.7} depthWrite={false} blending={T.AdditiveBlending} />
      </instancedMesh>
    </>
  )
}
