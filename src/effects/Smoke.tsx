import * as T from 'three'
import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { state, random, clamp } from '../config/fireworks'
import { paint } from '../components/materials'
const cloud = paint(256, 256, (c) => {
  const r = random(617)
  for (let j = 0; j < 124; j++) {
    const a = r() * 6.28,
      d = r() * 84,
      x = 128 + Math.cos(a) * d,
      y = 128 + Math.sin(a) * d,
      w = 14 + r() * 31
    const grad = c.createRadialGradient(x, y, 0, x, y, w)
    grad.addColorStop(0, '#ffffff47')
    grad.addColorStop(1, '#ffffff00')
    c.fillStyle = grad
    c.fillRect(x - w, y - w, w * 2, w * 2)
  }
})
export function Smoke({ start, color, high = false }: { start: number; color: string; high?: boolean }) {
  const g = useRef<T.Group>(null!)
  const bits = useMemo(() => {
    const r = random(51)
    return Array.from({ length: high ? 40 : 24 }, () => [r() * 6.28, r(), r(), r()])
  }, [high])
  useFrame(() => {
    const t = state.t - start
    g.current.visible = t > 0 && t < 7
    if (!g.current.visible) return
    g.current.children.forEach((child, i) => {
      const [a, q, k, b] = bits[i],
        age = clamp((t - k * 1.97) / 4.09)
      const r = high ? 3.51 + b * 12 : (0.11 + age * 5) * q
      const w = high ? 7 + 6 * q : 0.41 + age * 3.65
      child.scale.setScalar(w)
      child.position.set(
        Math.cos(a + t * 0.05) * r,
        high ? b * 24 + 29 - t * 0.88 : age * 2.43 * b,
        Math.sin(a + t * 0.05) * r,
      )
      const sprite = child as T.Sprite
      sprite.material.rotation = t * 0.17 + a
      sprite.material.opacity = high ? 0.217 : (start < 8 ? 0.193 : 0.52) * Math.sin(age * Math.PI)
    })
  })
  return (
    <group ref={g}>
      {bits.map((_, i) => (
        <sprite key={i}>
          <spriteMaterial color={color} depthWrite={false} transparent map={cloud} />
        </sprite>
      ))}
    </group>
  )
}
