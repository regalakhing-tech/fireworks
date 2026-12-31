import { useTexture } from '@react-three/drei'
import { useEffect, useMemo } from 'react'
import { paint } from './materials'
import { Glow } from '../effects/Sparks'

export default function BroomPortrait() {
  const image = useTexture('/textures/broom.webp')
  const texture = useMemo(
    () =>
      paint(960, 960, (c) => {
        c.translate(480, 430)
        function shield(s: number, fill: string | CanvasGradient) {
          c.save()
          c.scale(s, s)
          c.beginPath()
          for (const [x, y] of [
            [0, -390],
            [280, -292],
            [350, -135],
            [313, 183],
            [208, 307],
            [0, 391],
            [-208, 307],
            [-313, 183],
            [-350, -135],
            [-280, -292],
          ])
            c.lineTo(x, y)
          c.closePath()
          c.fillStyle = fill
          c.fill()
          c.restore()
        }
        const steel = c.createLinearGradient(-270, -310, 243, 330)
        for (const [p, col] of [
          [0, '#f2fffb'],
          [0.17, '#457062'],
          [0.33, '#dcfff6'],
          [0.55, '#184b43'],
          [0.78, '#f1fff9'],
          [1, '#35ff98'],
        ] as const)
          steel.addColorStop(p, col)
        c.shadowColor = '#00ff8a'
        c.shadowBlur = 54
        shield(1.03, '#00ff82')
        c.shadowBlur = 0
        shield(1.02, '#062520')
        shield(0.997, steel)
        shield(0.964, '#00261a')
        shield(0.935, '#5fff97')
        c.save()
        shield(0.923, '#001a0f')
        c.clip()
        c.drawImage(image.image, -360, -370, 720, 736)
        c.restore()
        c.textAlign = 'center'
        c.lineJoin = 'round'
        c.font = '174px Anton'
        c.shadowBlur = 32
        c.strokeStyle = '#002118'
        c.lineWidth = 27
        c.strokeText('DR BROOM', 0, 453)
        c.shadowBlur = 0
        const ink = c.createLinearGradient(0, 286, 0, 454)
        ink.addColorStop(0, '#f3fff5')
        ink.addColorStop(0.58, '#69ff97')
        ink.addColorStop(1, '#12ce66')
        c.fillStyle = ink
        c.fillText('DR BROOM', 0, 453)
      }),
    [image],
  )
  useEffect(() => () => texture.dispose(), [texture])
  return (
    <>
      <Glow at={[0, 0.3, -0.08]} size={5.4} color="#00ff80" alpha={0.66} />
      <mesh renderOrder={7}>
        <planeGeometry args={[4.28, 4.28]} />
        <meshBasicMaterial map={texture} transparent depthWrite={false} />
      </mesh>
    </>
  )
}
