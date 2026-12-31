import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Suspense, useEffect, useRef } from 'react'
import * as T from 'three'
import { EffectComposer, Bloom } from '@react-three/postprocessing'
import { layout, lightDevice, state, mix } from '../config/fireworks'
import { studio } from './materials'
import FireworkRocket from './FireworkRocket'
import TapFireworks from '../effects/TapFireworks'
import NeighborhoodScene from '../scenes/NeighborhoodScene'
import Launch from '../scenes/LaunchScene'
import Flight from '../scenes/FlightScene'
import Space from '../scenes/SpaceScene'
import { updateCamera } from '../animations/cameraTimeline'
type Props = {
  selected: number
  choose: (i: number) => void
  hover: (i: number) => void
  ready: () => void
}
function World({ selected, choose, hover, ready }: Props) {
  const scene = useThree((s) => s.scene)
  const frames = useRef({ n: 0, time: 0, stable: 0 })
  const key = useRef<T.DirectionalLight>(null!)
  useEffect(() => {
    scene.environment = studio
    scene.environmentIntensity = 0.91
    ready()
  }, [scene, ready])
  useFrame(({ camera, size, gl, setDpr }, dt) => {
    if (!state.paused) state.idle += Math.min(dt, 0.12) * (state.reduced ? 0.17 : 1)
    const { h } = layout(size.width / size.height)
    gl.shadowMap.autoUpdate = state.t < 10
    const cam = camera as T.PerspectiveCamera
    cam.fov = (2 * Math.atan(h / 22) * 180) / Math.PI
    cam.updateProjectionMatrix()
    updateCamera(cam, size.width / size.height, dt)
    key.current.intensity = mix(2.15, 4, Math.exp(-((state.t - 9) ** 2) * 7))
    const sample = frames.current
    if (!document.hidden && dt < 0.6) {
      sample.n++
      sample.time += dt
      if (sample.time > 1.4) {
        const fps = sample.n / sample.time
        if (fps < 28) {
          sample.stable = 0
          state.lowPower = true
          const next = Math.max(0.875, gl.getPixelRatio() * 0.8)
          if (next < gl.getPixelRatio()) setDpr(next)
        } else if (fps > 52 && ++sample.stable > 4) {
          sample.stable = 0
          state.lowPower = false
          const next = Math.min(devicePixelRatio, lightDevice ? 1.25 : 1.5, gl.getPixelRatio() + 0.125)
          if (next > gl.getPixelRatio()) setDpr(next)
        }
        sample.n = 0
        sample.time = 0
      }
    }
  }, -2)
  return (
    <>
      <color attach="background" args={['#020520']} />
      <hemisphereLight intensity={1.19} color="#ffefff" groundColor="#b18bba" />
      <directionalLight
        ref={key}
        position={[-4, 6, 5]}
        color="#ffe2c3"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0008}
        shadow-camera-left={-6}
        shadow-camera-right={6}
        shadow-camera-top={6}
        shadow-camera-bottom={-6}
      />
      <directionalLight position={[3, 4, -4]} intensity={3.52} color="#6da3ff" />
      <directionalLight position={[-4, 2, -5]} intensity={2.65} color="#ff8535" />
      <NeighborhoodScene />
      <TapFireworks />
      <Launch />
      <Flight />
      <Suspense fallback={null}>
        <Space selected={selected} />
      </Suspense>
      {[0, 1, 2].map((i) => (
        <FireworkRocket key={i} i={i} choose={choose} hover={hover} />
      ))}
      {!lightDevice && (
        <EffectComposer multisampling={0}>
          <Bloom luminanceThreshold={0.91} mipmapBlur intensity={0.43} radius={0.58} />
        </EffectComposer>
      )}
    </>
  )
}
export default function Experience(props: Props) {
  return (
    <Canvas
      shadows={!lightDevice}
      dpr={[1, lightDevice ? 1.25 : 1.5]}
      gl={{
        alpha: false,
        antialias: true,
        powerPreference: 'high-performance',
        toneMapping: T.NoToneMapping,
      }}
      camera={{ position: [0, 2, 11], near: 0.03, far: 440 }}
    >
      <Suspense fallback={null}>
        <World {...props} />
      </Suspense>
    </Canvas>
  )
}
