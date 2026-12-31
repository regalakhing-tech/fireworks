import { useEffect, useMemo, useRef } from 'react'
import { createPortal, useFrame, useLoader, useThree } from '@react-three/fiber'
import * as T from 'three'
import { ease, state } from '../config/fireworks'
import { botPrint, paint } from '../components/materials'
import { coneX, tip } from '../components/StreetModels'
import { StreetKwitis } from './Kwitis'
import StreetStage from './StreetStage'
import { pops, streetTime, streetDuration } from '../config/street'

const colors = ['#ff9253', '#ffae6c', '#a6ceff', '#3ff1c0', '#60baff', '#ffe195', '#85cbff', '#ffaf60']
function medallion(i: number, image?: HTMLImageElement) {
  return paint(192, 192, (c) => {
    c.translate(96, 96)
    c.shadowColor = colors[i]
    c.shadowBlur = 16
    c.fillStyle = i >= 6 ? '#f4f8ff' : i === 3 ? '#02775b' : '#10142a'
    c.strokeStyle = colors[i]
    c.lineWidth = 6
    c.beginPath()
    c.arc(0, 0, 70, 0, Math.PI * 2)
    c.fill()
    c.stroke()
    c.shadowBlur = 0
    if (i === 0) botPrint(c, 0, 0, 9.5, '#ff7840')
    else if (image) c.drawImage(image, -49, -49, 98, 98)
    else {
      c.fillStyle = '#ffda85'
      c.font = 'bold 57px monospace'
      c.textAlign = 'center'
      c.fillText('</>', 0, 18)
    }
  })
}
export default function StreetIcons() {
  const scene = useThree((s) => s.scene)
  const logos = useLoader(
    T.ImageLoader,
    ['claude-color', 'codex-color', 'openai', 'vscode', 'gemini-color', 'antigravity-color'].map(
      (s) => '/logos/' + s + '.svg',
    ),
  )
  const [claude, codex, chat, code, gemini, anti] = logos
  const badges = useMemo(
    () =>
      colors.map((_, i) => medallion(i, [claude, codex, chat, code, undefined, gemini, anti][i - 1])),
    [claude, codex, chat, code, gemini, anti],
  )
  useEffect(() => () => badges.forEach((t) => t.dispose()), [badges])
  const stream = useRef<T.Group>(null!),
    belt = useRef<T.Sprite>(null!)
  useFrame(({ size }) => {
    if (state.selected !== -1 || state.t >= 0) return
    const t = streetTime()
    const strip = state.side === 0
    const small = size.width < size.height
    belt.current.visible = !strip || t < pops[19].time || t > 19.81
    stream.current.visible = state.side !== 2 && t < streetDuration
    if (!stream.current.visible) return
    stream.current.children.forEach((child, i) => {
      const source = pops[Math.min(i * 4 + 1, pops.length - 1)]
      const age = strip ? t - source.time : (t - 0.31 - i * 0.5) % 5
      const life = strip ? 1.04 : 1.56
      child.visible = age > 0 && age < life && t - age < 18.5 && (!state.reduced || i % 2 === 0)
      if (!child.visible) return
      const u = age / life
      const sprite = child as T.Sprite
      const tex = badges[strip ? i % 2 : 2 + (i % 4)]
      if (sprite.material.map !== tex) sprite.material.map = tex
      const phase = state.reduced ? 0 : Math.sin(u * 4.4 + i * 1.98)
      const height = state.reduced ? 0.3 : strip ? 0.51 : 0.89
      const x = strip ? source.x : coneX
      sprite.position.set(
        x + phase * u * (strip ? 0.11 : 0.22),
        (strip ? 0.05 : tip) + height * (1.6 * u - 0.6 * u * u),
        0.18,
      )
      sprite.material.rotation = phase * 0.17
      sprite.material.opacity = 1 - ease((u - 0.69) / 0.31)
      sprite.scale.setScalar((small ? 0.242 : 0.192) * ease(u / 0.13) * (1 - 0.17 * u))
    })
  })
  return (
    <>
      {createPortal(<StreetStage badges={badges} />, scene)}
      <StreetKwitis badge={badges[7]} />
      <sprite ref={belt} position={[-0.18, 0.064, 0.142]} scale={0.176}>
        <spriteMaterial map={badges[0]} transparent depthWrite={false} />
      </sprite>
      <sprite position={[coneX, 0.099, 0.087]} scale={0.122}>
        <spriteMaterial map={badges[2]} transparent depthWrite={false} />
      </sprite>
      <group ref={stream}>
        {Array.from({ length: 10 }, (_, i) => (
          <sprite key={i} renderOrder={4}>
            <spriteMaterial transparent depthWrite={false} map={badges[0]} />
          </sprite>
        ))}
      </group>
    </>
  )
}
