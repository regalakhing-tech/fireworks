import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Text3D, Center } from '@react-three/drei'
import * as T from 'three'
import { state, ease } from '../config/fireworks'
import { greetingWord } from '../audio'
import { paint, star } from '../components/materials'
import Year from '../components/Year'
import Burst from '../effects/FireworkExplosion'

const palette = [
  ['#ffba32', '#fffac3'],
  ['#f345a0', '#e497ff'],
  ['#84f9ff', '#7d8cff'],
]
const emerald = [
  ['#2aff79', '#aaffcc'],
  ['#abff5a', '#1affab'],
  ['#3affc6', '#e2fff2'],
]
const claude = [
  ['#ff7531', '#fff3d8'],
  ['#f85719', '#ffcd80'],
  ['#fba447', '#ffe8b8'],
]
const pinoy = [
  ['#ffba32', '#fffac3'],
  ['#ff2c53', '#fff3eb'],
  ['#3b82ff', '#7ecbff'],
]
const palettes = [pinoy, claude, emerald, palette]
const colors = ['#ffda77', '#ffae7b', '#6bffa4', '#ffdb86']

function welcome() {
  return paint(1400, 133, (c) => {
    c.fillStyle = '#fff'
    c.textAlign = 'center'
    c.font = '800 100px "Outfit Variable"'
    Array.from('WELCOME').forEach((ch, j) => c.fillText(ch, 700 + (j - 3) * 105, 103))
    for (const d of [-1, 1]) {
      c.save()
      c.translate(700, 66)
      c.scale(d, 1)
      star(c, 417, 0, 26, 4)
      const fade = c.createLinearGradient(457, 0, 700, 0)
      fade.addColorStop(0, '#ffffff')
      fade.addColorStop(1, '#ffffff00')
      c.fillStyle = fade
      c.fillRect(456, -2, 240, 4)
      c.restore()
    }
  })
}
function caption() {
  return paint(1400, 245, (c) => {
    c.font = '600 61px "Outfit Variable"'
    c.fillStyle = '#fff'
    c.textAlign = 'center'
    c.fillText('New Year. New Bugs. New Features.', 700, 91)
    c.font = '500 51px "Outfit Variable"'
    c.fillStyle = '#fff3df'
    c.fillText('From the Philippines, with code.', 667, 182)
    c.fillStyle = '#2372ff'
    c.fillRect(1040, 142, 69, 22)
    c.fillStyle = '#ff2644'
    c.fillRect(1040, 164, 69, 22)
    c.fillStyle = 'white'
    c.beginPath()
    c.moveTo(1040, 142)
    c.lineTo(1075, 164)
    c.lineTo(1040, 186)
    c.fill()
    c.fillStyle = '#ffd23f'
    c.beginPath()
    c.arc(1052, 164, 6, 0, 7)
    c.fill()
  })
}
export default function Finale({ selected }: { selected: number }) {
  const root = useRef<T.Group>(null!),
    title = useRef<T.Group>(null!),
    greeting = useRef<T.Group>(null!),
    msg = useRef<T.Mesh>(null!)
  const [word, message] = useMemo(() => [welcome(), caption()], [])
  useEffect(
    () => () => {
      word.dispose()
      message.dispose()
    },
    [word, message],
  )
  const palette = palettes[selected] || palettes[3]
  useFrame(({ size }) => {
    const { t, reduced } = state
    root.current.visible = t >= 32.32
    greeting.current.visible = greetingWord() < 0
    title.current.scale.setScalar(
      ease((t - 32.32) / 1.33) * Math.min(1, Math.max(0.87, (size.width / size.height) * 0.81)),
    )
    title.current.rotation.y = reduced ? 0 : (1 - ease((t - 32.32) / 1.33)) * -0.88
    msg.current.scale.setScalar(ease((t - 33.32) / 1.13))
  })
  return (
    <group ref={root}>
      {[-1, 1].map((d) => (
        <group key={d}>
          {palette.map((colors, j) => (
            <Burst
              key={j}
              at={[d * (6.25 - j * 0.63), 3.98 + j * 0.99, -2.36]}
              radius={2.04}
              offset={j * 1.58 + d * 0.3 + 1}
              theme={j}
              colors={colors}
              finale
              period={4.45}
            />
          ))}
        </group>
      ))}
      <group ref={title} position={[0, 1.86, 1.7]}>
        <group ref={greeting} position-y={1.475}>
          <Center>
            <Text3D
              font="/textures/title.json"
              size={0.281}
              height={0.072}
              bevelEnabled
              bevelThickness={0.009}
              bevelSize={0.005}
              bevelSegments={3}
            >
              HAPPY NEW YEAR, EVERYONE!
              <meshStandardMaterial
                color="#fff9ea"
                emissive={selected === 2 ? '#ccffde' : '#ffe6bc'}
                metalness={0.27}
                roughness={0.36}
              />
            </Text3D>
          </Center>
        </group>
        <mesh position-y={0.98}>
          <planeGeometry args={[5.62, 0.534]} />
          <meshBasicMaterial transparent depthWrite={false} color={colors[selected]} map={word} />
        </mesh>
        <Year selected={selected} />
        <mesh ref={msg} position-y={-1.82}>
          <planeGeometry args={[6.64, 1.16]} />
          <meshBasicMaterial transparent depthWrite={false} map={message} />
        </mesh>
      </group>
    </group>
  )
}
