import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as T from 'three'
import { clamp, lightDevice, random, state } from '../config/fireworks'
import { tapFirework } from '../audio'

// Positions are in screen space so the sky stays tappable during camera moves.
// One point cloud per live shell draws the launch, hot core and ember trails.
const vertex = `
 uniform float age,flight,aspect,pixels,motion;
 uniform vec2 target;
 uniform vec3 hue,accent;
 varying vec4 ink;
 void main(){
   float a=position.x,k=position.y,f=position.z;
   float time=age-flight;
   float scale=min(1.,aspect*1.36);
   vec2 p;
   vec3 color=mix(hue,accent,step(.62,k));
   float alpha;
   float size;
   if(time<0.){
     f+=fract(a*11.)/12.;
     float u=clamp(age/flight-f*.31,0.,1.);
     float x=mix(target.x*.72,target.x,u);
     float y=mix(-.52,target.y,u*(1.6-.6*u));
     p=vec2(x*aspect,y)+vec2(sin(a),cos(a))*f*f*k*.035*scale;
     color=mix(vec3(1.,.92,.65),color,f*1.3);
     alpha=(1.-f)*(.45+.55*k);
     size=f<.055?11.:4.6;
   }else{
     float t=time/1.73;
     float lag=max(0.,t-f*(.035+.17*t));
     float r=(1.-exp(-5.*lag))*(.55+.49*sqrt(k))*.17*scale;
     vec2 ray=vec2(cos(a),sin(a));
     p=vec2(target.x*aspect,target.y)+r*ray;
     p.y-=lag*lag*.13*scale;
     float white=exp(-time*11.);
     color=mix(color,vec3(1.,.94,.73),white+.25*(1.-f));
     alpha=(1.-smoothstep(.36+k*.24,1.,t))*(1.-f)*(.82+.18*sin(37.*time+110.*k));
     size=mix(4.8,1.9,f)+white*5.;
     if(a<0.){p=vec2(target.x*aspect,target.y);size=78.;alpha=.92*exp(-time*6.);}
   }
   gl_Position=vec4(p.x/aspect,p.y,0.,.5);
   gl_PointSize=max(1.,pixels*size);
   ink=vec4(color,alpha*motion);
 }
`
const fragment = `
 varying vec4 ink;
 void main(){
  float d=length(gl_PointCoord-.5)*2.;
  gl_FragColor=vec4(ink.rgb,ink.a*(1.-smoothstep(.02,1.,d)));
 }`
const pairs = [
  [0xff9624, 0xff374c],
  [0x298aff, 0x55ffff],
  [0xff68b8, 0xbf63ff],
  [0x21ff9a, 0xffc945],
  [0xff4648, 0xfff3be],
]
const capacity = lightDevice ? 4 : 6
const samples = 12
function newShell() {
  return {
    active: false,
    exploded: false,
    uniforms: {
      age: { value: 0 },
      flight: { value: 0 },
      target: { value: new T.Vector2() },
      hue: { value: new T.Color() },
      accent: { value: new T.Color() },
      aspect: { value: 1 },
      pixels: { value: 1 },
      motion: { value: 1 },
    },
  }
}
export default function TapFireworks() {
  const pool = useMemo(() => Array.from({ length: capacity }, newShell), [])
  const root = useRef<T.Group>(null!)
  const points = useMemo(() => {
    const rng = random(789),
      vertices = [-1, 1, 0]
    for (let i = 0; i < 108; i++) {
      const angle = (i * 0.381966 + rng() * 0.012) * Math.PI * 2,
        k = rng()
      for (let j = 0; j < samples; j++) vertices.push(angle, k, j / samples)
    }
    return new Float32Array(vertices)
  }, [])
  useEffect(() => {
    // React Three Fiber copies scalar uniforms into the material on mount.
    pool.forEach((shell, i) => {
      const obj = root.current.children[i] as T.Points<T.BufferGeometry, T.ShaderMaterial>
      shell.uniforms = obj.material.uniforms as typeof shell.uniforms
    })
    let count = 0,
      last = -Infinity
    function launch(e: MouseEvent) {
      if (state.paused || document.hidden || e.button !== 0 || e.detail === 0) return
      if (e.target instanceof Element && e.target.closest('button,dialog,a,input,select,textarea'))
        return
      const now = performance.now()
      if (now - last < (state.reduced ? 700 : state.lowPower ? 240 : 125)) return
      const limit = state.reduced ? 1 : state.lowPower ? 3 : capacity
      // Recycle the oldest fading shell, never a rocket still climbing.
      let shell = pool[0]
      for (let i = 0; i < limit; i++) {
        if (!pool[i].active) {
          shell = pool[i]
          break
        }
        if (pool[i].uniforms.age.value > shell.uniforms.age.value) shell = pool[i]
      }
      const u = shell.uniforms
      if (shell.active && u.age.value < u.flight.value + 0.16) return
      shell.active = true
      shell.exploded = false
      last = now
      const colors = pairs[count++ % pairs.length]
      u.age.value = 0
      u.flight.value = state.reduced ? 0.45 : 0.64 + Math.random() * 0.2
      u.hue.value.setHex(colors[0])
      u.accent.value.setHex(colors[1])
      const margin = Math.min(0.19, (0.13 * innerHeight) / innerWidth)
      u.target.value.set(
        margin + (1 - 2 * margin) * clamp(e.clientX / innerWidth) - 0.5,
        0.32 - 0.14 * clamp(e.clientY / innerHeight) + 0.04 * (Math.random() - 0.5),
      )
      tapFirework(false)
    }
    // Inspect the original target before controls swap their SVG or unmount.
    window.addEventListener('click', launch, true)
    return () => window.removeEventListener('click', launch, true)
  }, [pool])
  useFrame(({ size, gl }, dt) => {
    pool.forEach((shell, i) => {
      const obj = root.current.children[i] as T.Points
      if (!shell.active) {
        obj.visible = false
        return
      }
      const u = shell.uniforms
      if (!state.paused) u.age.value += Math.min(dt, 0.08)
      const time = u.age.value - u.flight.value
      if (time >= 0 && !shell.exploded) {
        shell.exploded = true
        tapFirework(true)
      }
      shell.active = obj.visible = time < 1.73
      obj.geometry.setDrawRange(
        0,
        time < 0
          ? 1 + samples * 8
          : 1 + samples * (state.reduced ? 24 : state.lowPower ? 50 : lightDevice ? 78 : 108),
      )
      u.motion.value = state.reduced ? 0.4 : 1
      u.aspect.value = size.width / size.height
      u.pixels.value = gl.getPixelRatio() * Math.min(1.26, Math.max(0.76, size.height / 840))
    })
  })
  return (
    <group ref={root}>
      {pool.map(({ uniforms }, i) => (
        <points key={i} visible={false} frustumCulled={false} renderOrder={15}>
          <bufferGeometry>
            <bufferAttribute attach="attributes-position" args={[points, 3]} />
          </bufferGeometry>
          <shaderMaterial
            vertexShader={vertex}
            fragmentShader={fragment}
            uniforms={uniforms}
            depthTest={false}
            depthWrite={false}
            transparent
            blending={T.AdditiveBlending}
          />
        </points>
      ))}
    </group>
  )
}
