import * as T from 'three'
import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import { Glow } from '../effects/Sparks'
import { state, random } from '../config/fireworks'
import { paint, star } from '../components/materials'
const facade = paint(960, 720, (c) => {
  const rnd = random(95)
  c.fillStyle = '#293152'
  c.fillRect(0, 0, 960, 720)
  for (let j = 0; j < 36; j++) {
    c.fillStyle = j % 2 ? '#182034' : '#242947'
    c.fillRect(0, j * 20, 960, 19)
  }
  for (const x of [50, 368, 685]) {
    c.fillStyle = '#0c101b'
    c.fillRect(x - 12, 95, 249, 226)
    for (let j = 0; j < 9; j++)
      for (let k = 0; k < 7; k++) {
        c.fillStyle = ['#ffbe63', '#f59545', '#d48440', '#ffcf88'][Math.floor(rnd() * 4)]
        c.fillRect(x + j * 25, 105 + k * 29, 22, 26)
      }
  }
  c.fillStyle = '#111629'
  c.fillRect(0, 344, 960, 376)
  for (let i = 0; i < 33; i++) {
    c.fillStyle = '#27253a'
    c.fillRect(30 * i, 364, 27, 356)
  }
  for (const x of [0, 302, 628, 939]) {
    c.fillStyle = '#413043'
    c.fillRect(x, 0, 19, 720)
  }
  c.fillStyle = '#321d27'
  c.fillRect(0, 312, 960, 36)
  c.fillStyle = '#ef9a48'
  c.fillRect(0, 346, 960, 5)
  c.shadowColor = '#ff8824'
  c.shadowBlur = 28
  c.fillStyle = '#ff8131'
  star(c, 470, 368, 85)
  c.fillStyle = '#fffdb3'
  star(c, 470, 368, 58)
  for (let i = 0; i < 37; i++) {
    const x = i * 27,
      y = 349 + 56 * Math.abs(Math.sin(x * 0.00654))
    c.fillStyle = ['#ffa546', '#fc7043', '#fff8bc', '#8dcfff'][i % 4]
    c.beginPath()
    c.arc(x, y, 6, 0, 7)
    c.fill()
  }
})
function House({ z, height }: { z: number; height: number }) {
  return (
    <group position={[-8.78, 0, z]} rotation-y={1.571} scale-y={height}>
      <mesh position-y={2.89}>
        <planeGeometry args={[7.52, 5.78]} />
        <meshBasicMaterial map={facade} color="#b8bbc9" />
      </mesh>
      <mesh position={[0, 6, -1.2]} rotation-x={0.33}>
        <boxGeometry args={[7.56, 0.19, 4.6]} />
        <meshStandardMaterial color="#1a1a2b" />
      </mesh>
      <mesh position={[0, 3.15, 0.32]} rotation-x={0.124}>
        <boxGeometry args={[7.6, 0.12, 1.09]} />
        <meshStandardMaterial color="#542322" />
      </mesh>
      <mesh position={[0, 0.15, 0.74]}>
        <boxGeometry args={[7.52, 0.3, 1.66]} />
        <meshStandardMaterial color="#443542" />
      </mesh>
      <Glow at={[0, 2.71, 0.19]} color="#ff7621" size={3.5} alpha={0.66} />
      {[-2.6, 0, 2.6].map((x) => (
        <Glow key={x} at={[x, 4, 0.17]} color="#ff7c22" size={4.1} alpha={0.44} />
      ))}
    </group>
  )
}
export default function Houses() {
  const group = useRef<T.Group>(null!)
  useFrame(() => {
    group.current.visible = state.t > 0.46 && state.t < 9.4
  })
  return (
    <group ref={group}>
      {[-9, -1.5, 6, 13.5].map((z, i) => (
        <House key={z} z={z} height={i % 2 ? 1 : 0.87} />
      ))}
      <mesh position={[-7.18, 2.94, 1.42]}>
        <cylinderGeometry args={[0.051, 0.093, 5.88]} />
        <meshStandardMaterial color="#192134" />
      </mesh>
      <Glow at={[-7.16, 4.26, 1.49]} size={2.43} color="#ffb232" />
      <Glow at={[-7.16, 4.26, 1.49]} size={0.64} color="#fffab5" />
    </group>
  )
}
