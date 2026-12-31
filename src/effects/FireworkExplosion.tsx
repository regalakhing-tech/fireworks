import { useMemo, useRef, useEffect } from 'react'
import { useFrame } from '@react-three/fiber'
import * as T from 'three'
import { lightDevice, rockets, random, state } from '../config/fireworks'
import vertexShader from '../shaders/fireworks.vert?raw'
import fragmentShader from '../shaders/fireworks.frag?raw'
import { distantBurst } from '../audio'
import { Glow } from './Sparks'
type Props = {
  at: [number, number, number]
  radius: number
  offset: number
  theme: number
  major?: boolean
  space?: boolean
  finale?: boolean
  colors?: string[]
  period?: number
}
export default function Burst({
  at,
  radius,
  offset,
  theme,
  major = false,
  space = false,
  finale = false,
  colors,
  period = 4.6,
}: Props) {
  const last = useRef(0)
  const mat = useRef<T.ShaderMaterial>(null!)
  const root = useRef<T.Group>(null!),
    core = useRef<T.Group>(null!)
  const { geometry, uniforms } = useMemo(() => {
    const rnd = random(3079 + Math.floor(Math.abs(offset) * 421) + theme)
    const g = new T.BufferGeometry(),
      pos = [],
      launch = [],
      origin = [],
      tint = []
    const count = major ? (lightDevice ? 355 : 1080) : 128
    const samples = major ? (lightDevice ? 17 : 28) : 21
    const palette = (colors || rockets[theme].colors).map((c) => new T.Color(c))
    for (let i = 0; i < count; i++) {
      let angle = rnd() * Math.PI * 2,
        z = rnd() * 2 - 1,
        speed = 0.44 + 0.59 * rnd() ** 0.38
      const k = rnd(),
        satellite = major && i % 4 === 0,
        cluster = (i / 4) % 8
      const angle2 = cluster * Math.PI * 0.25 + 0.31
      const delay = satellite ? 0.46 + cluster * 0.315 : major && i % 7 === 0 ? 0.42 : 0
      let color = palette[Math.floor(rnd() * palette.length)]
      if (major && theme === 0 && i % 5 === 1) {
        angle = ((i % 16) * Math.PI) / 8 + rnd() * 0.022
        z = 0
        color = palette[3]
      }
      if (major && theme === 2 && i % 3 === 0) {
        z = 0.08 * Math.sin(angle * 5)
        speed = 0.932
      }
      if (major && theme === 1 && i % 4 === 2) {
        angle = ((Math.floor(i / 4) % 8) * Math.PI) / 4 + rnd() * 0.092
        z = rnd() * 0.2
      }
      const r = Math.sqrt(1 - z * z)
      for (let j = 0; j < samples; j++) {
        const f = j / samples
        pos.push(r * Math.cos(angle), r * Math.sin(angle), z)
        origin.push(
          satellite ? 0.61 * Math.cos(angle2) : 0,
          satellite ? 0.53 * Math.sin(angle2) : 0,
          satellite ? 1 : 0,
        )
        launch.push(speed, k, f, delay)
        tint.push(color.r, color.g, color.b)
      }
    }
    g.setAttribute('origin', new T.Float32BufferAttribute(origin, 3))
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    g.setAttribute('launch', new T.Float32BufferAttribute(launch, 4))
    g.setAttribute('tint', new T.Float32BufferAttribute(tint, 3))
    return {
      geometry: g,
      uniforms: {
        clock: { value: 0 },
        duration: { value: major ? 5 : 3.9 },
        scale: { value: radius },
        pattern: { value: major ? theme : 0 },
        pixels: { value: 1 },
      },
    }
  }, [theme, offset, major, radius, colors])
  useEffect(() => () => geometry.dispose(), [geometry])
  useFrame(({ gl, size }) => {
    const t = major ? state.t - offset : (state.idle + offset) % period
    if (!major && t < last.current && (finale ? state.t >= 32.32 : state.t < 9.4)) distantBurst(theme)
    last.current = t
    root.current.visible = t >= 0 && t < (major ? 6.4 : 3.9)
    if (!root.current.visible) return
    const triple = major && state.selected === 3
    if (major)
      geometry.setDrawRange(
        0,
        Math.floor(
          geometry.attributes.position.count * (triple ? 0.43 : 1) * (state.lowPower ? 0.68 : 1),
        ),
      )
    mat.current.uniforms.clock.value = t
    mat.current.uniforms.pixels.value =
      gl.getPixelRatio() * Math.min(1.25, size.height / 830) * (triple ? 1.04 : major ? 1.35 : 1.02)
    core.current.scale.setScalar(radius * (0.19 + Math.exp(-t * 4) * 1.5) * Math.max(0.01, 1 - t / 4))
  })
  return (
    <group ref={root} position={at}>
      <points geometry={geometry} frustumCulled={false}>
        <shaderMaterial
          ref={mat}
          vertexShader={vertexShader}
          fragmentShader={fragmentShader}
          uniforms={uniforms}
          transparent
          blending={T.AdditiveBlending}
          depthWrite={false}
        />
      </points>
      <group ref={core}>
        <Glow
          color={colors?.[0] || rockets[theme].glow}
          at={[0, 0, 0]}
          size={1.4}
          alpha={space ? 1 : 0.65}
        />
      </group>
    </group>
  )
}
