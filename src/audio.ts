import { state } from './config/fireworks'
import { beginStreet, drop, fountainSeconds, pops, streetDuration, streetTime } from './config/street'

let recording: AudioBuffer | undefined
let loading = false
function prepareClip(ctx: AudioContext) {
  if (recording || loading) return
  loading = true
  fetch('/paputok.m4a')
    .then((r) => r.arrayBuffer())
    .then((bytes) => ctx.decodeAudioData(bytes))
    .then((buffer) => {
      recording = buffer
    })
    .catch(() => {
      loading = false
    }) // Live effects still work offline.
}

let recordingEnd = 0
let recordingStart = 0
// Only the last greeting includes "Everyone". Follow the same clock as the audio.
const onsets = [9.57, 9.91, 10.12, 10.43]
export function greetingWord() {
  if (!audio || !recordingEnd || audio.currentTime >= recordingEnd) return -1
  const t = audio.currentTime - recordingStart
  if (t >= 11.94) return -1
  for (let i = onsets.length - 1; i >= 0; i--) if (t >= onsets[i]) return i
  return -1
}
function playRecording(volume: number) {
  if (!audio || !recording) return
  const src = audio.createBufferSource()
  const level = audio.createGain()
  src.buffer = recording
  const t = Math.max(audio.currentTime, recordingEnd)
  recordingStart = t
  recordingEnd = t + recording.duration
  src.connect(level).connect(master)
  level.gain.setValueAtTime(volume, t)
  schedule(src, t)
}

const playing = new Set<AudioScheduledSourceNode>()
function schedule(source: AudioScheduledSourceNode, start: number, duration?: number) {
  playing.add(source)
  source.onended = () => {
    playing.delete(source)
    source.disconnect()
  }
  source.start(start)
  if (duration !== undefined) source.stop(start + duration + 0.01)
}
export function stopEffects() {
  if (state.sideStart >= 0) {
    state.sideStart = -100
    syncBeat()
  }
  recordingEnd = 0
  for (const voice of playing) voice.stop()
  playing.clear()
}
let paused = false
export function pauseAudio(value: boolean) {
  paused = value
  if (!audio) return
  if (value) audio.suspend()
  else audio.resume()
}
let audio: AudioContext | undefined,
  master: GainNode,
  noise: AudioBuffer,
  muted = false

// Keep the street loop separate so relighting a fountain only resets the effects.
let musicEnabled = true
let onStreet = true
let musicBuffer: AudioBuffer | undefined
let loadingMusic = false
let loop: { source: AudioBufferSourceNode; level: GainNode } | undefined
const homeLevel = 0.72
let dance: AudioBuffer | undefined
let beat: AudioBufferSourceNode | undefined
let loadingBeat = false
function loadBeat(ctx: AudioContext) {
  if (dance || loadingBeat) return
  loadingBeat = true
  fetch('/street-parade.mp3')
    .then((r) => r.arrayBuffer())
    .then((data) => ctx.decodeAudioData(data))
    .then((buffer) => {
      dance = buffer
      syncBeat()
    })
    .catch(() => {
      loadingBeat = false
    })
}
function syncBeat() {
  const ctx = audio
  if (!ctx) return
  const t = streetTime()
  const active = onStreet && musicEnabled && !muted && !document.hidden && t < streetDuration
  if (!active && beat) {
    beat.stop()
    beat = undefined
  }
  const now = ctx.currentTime
  if (loop) {
    const gain = loop.level.gain
    gain.cancelScheduledValues(now)
    gain.setTargetAtTime(active && dance ? 0 : homeLevel, now, 0.09)
    if (active) gain.setTargetAtTime(homeLevel, now + Math.max(0, 19.45 - t), 0.29)
  }
  if (!active || !dance || beat || t >= dance.duration) return
  const src = ctx.createBufferSource()
  const gain = ctx.createGain()
  gain.gain.value = 0.97
  src.buffer = dance
  src.connect(gain).connect(master)
  src.onended = () => {
    src.disconnect()
    gain.disconnect()
    if (beat === src) beat = undefined
  }
  src.start(now, t)
  beat = src
}
function syncMusic() {
  const ctx = audio
  if (!ctx) return
  const now = ctx.currentTime
  if (!musicEnabled || !onStreet || muted || document.hidden) {
    if (loop) {
      const { source, level } = loop
      level.gain.cancelScheduledValues(now)
      level.gain.setTargetAtTime(0, now, 0.08)
      source.stop(now + 0.45)
      loop = undefined
    }
    syncBeat()
    return
  }
  if (loop || loadingMusic) return
  if (!musicBuffer) {
    loadingMusic = true
    fetch('/midnight-fiesta.mp3')
      .then((r) => r.arrayBuffer())
      .then((data) => ctx.decodeAudioData(data))
      .then((buffer) => {
        musicBuffer = buffer
        loadingMusic = false
        syncMusic()
      })
      .catch(() => {
        loadingMusic = false
      })
    return
  }
  if (ctx.state !== 'running') return
  const source = ctx.createBufferSource()
  const level = ctx.createGain()
  source.buffer = musicBuffer
  source.loop = true
  source.connect(level).connect(master)
  level.gain.setValueAtTime(0, now)
  level.gain.linearRampToValueAtTime(homeLevel, now + 0.65)
  source.onended = () => {
    source.disconnect()
    level.disconnect()
  }
  source.start()
  loop = { source, level }
  loadBeat(ctx)
  if (streetTime() < streetDuration) syncBeat()
}
export function setStreetMusic(home: boolean, enabled: boolean) {
  onStreet = home
  musicEnabled = enabled
  syncMusic()
}
function sound(
  hz: number,
  end: number,
  time: number,
  gain: number,
  type: OscillatorType | 'noise' = 'sine',
  delay = 0,
) {
  if (!audio || muted) return
  const start = audio.currentTime + delay
  const amp = audio.createGain(),
    source = type === 'noise' ? audio.createBufferSource() : audio.createOscillator()
  let param: AudioParam
  if (source instanceof OscillatorNode) {
    source.type = type as OscillatorType
    param = source.frequency
    source.connect(amp)
  } else {
    source.buffer = noise
    source.loop = true
    const filter = audio.createBiquadFilter()
    filter.type = 'lowpass'
    source.connect(filter).connect(amp)
    param = filter.frequency
  }
  param.setValueAtTime(hz, start)
  param.exponentialRampToValueAtTime(end, start + time)
  amp.gain.setValueAtTime(0, start)
  amp.gain.linearRampToValueAtTime(gain, start + Math.min(0.028, time * 0.11))
  amp.gain.exponentialRampToValueAtTime(0.00001, start + time)
  amp.connect(master)
  schedule(source, start, time)
}
export function startHomeAudio() {
  unlock(muted, false)
  // Some browsers suspend Web Audio until a user gesture. Never queue sky
  // bursts while suspended, or they will all play on the first interaction.
  function resume() {
    if (audio && !paused && audio.state !== 'running') {
      void audio.resume().catch(() => {})
    }
  }
  const gestures = ['pointerdown', 'pointerup', 'click', 'keydown']
  for (const event of gestures) window.addEventListener(event, resume, true)
  return () => {
    for (const event of gestures) window.removeEventListener(event, resume, true)
  }
}
export function unlock(mute = muted, click = true) {
  muted = mute
  if (!audio) {
    audio = new AudioContext()
    master = audio.createGain()
    const compressor = audio.createDynamicsCompressor()
    compressor.threshold.value = -11
    compressor.ratio.value = 6
    master.connect(compressor).connect(audio.destination)
    document.addEventListener('visibilitychange', syncMusic)
    audio.addEventListener('statechange', syncMusic)
    noise = audio.createBuffer(1, audio.sampleRate * 3, audio.sampleRate)
    const d = noise.getChannelData(0)
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
    setInterval(() => {
      if (document.hidden || audio?.state !== 'running' || document.body.dataset.mode === 'play') return
      sound(440, 280, 6, 0.05, 'noise')
      for (let j = 0; j < 4; j++) sound(3450, 3780, 0.108, 0.009, 'sine', 0.145 * j)
      if (Math.random() > 0.5) sound(230, 56, 1.75, 0.16, 'noise', 1.2)
    }, 3100)
  }
  if (!paused && audio.state !== 'running') void audio.resume().catch(() => {})
  if (click) prepareClip(audio)
  master.gain.value = muted ? 0 : 0.65
  syncMusic()
  if (click) sound(810, 468, 0.117, 0.097, 'triangle')
}
// A bright, continuous fuse hiss with independently timed grains of crackle.
function fuse(duration: number) {
  if (!audio || muted) return
  const now = audio.currentTime,
    src = audio.createBufferSource(),
    gain = audio.createGain()
  const hp = audio.createBiquadFilter(),
    lp = audio.createBiquadFilter()
  src.buffer = noise
  src.loop = true
  src.playbackRate.value = 1.27
  hp.type = 'highpass'
  hp.frequency.value = 1490
  lp.type = 'lowpass'
  lp.frequency.setValueAtTime(3300, now)
  lp.frequency.exponentialRampToValueAtTime(10600, now + duration)
  src.connect(hp).connect(lp).connect(gain).connect(master)
  gain.gain.setValueAtTime(0.001, now)
  for (let i = 1; i <= 50; i++)
    gain.gain.linearRampToValueAtTime(
      (0.092 + (0.32 * i) / 50) * (0.65 + Math.random() * 0.45),
      now + (duration * i) / 51,
    )
  gain.gain.linearRampToValueAtTime(0, now + duration)
  schedule(src, now, duration)
}
function whistle(delay: number, pitch: number) {
  if (!audio || muted) return
  const start = audio.currentTime + delay,
    gain = audio.createGain(),
    src = audio.createOscillator()
  src.frequency.setValueAtTime(410 * pitch, start)
  src.frequency.exponentialRampToValueAtTime(2240 * pitch, start + 0.51)
  src.frequency.exponentialRampToValueAtTime(1120 * pitch, start + 1.53)
  gain.gain.setValueAtTime(0.001, start)
  gain.gain.linearRampToValueAtTime(0.107, start + 0.26)
  gain.gain.exponentialRampToValueAtTime(0.001, start + 1.7)
  src.connect(gain).connect(master)
  schedule(src, start, 1.7)
}
function reveal() {
  if (state.selected === 0 || state.selected === 3) {
    for (const [i, n] of [392, 494, 587, 784, 988].entries()) sound(n, n, 1.17, 0.083, 'sine', i * 0.107)
  }
  if (state.selected === 1 || state.selected === 3) {
    for (const [i, n] of [392, 523, 784, 1046].entries()) sound(n, n, 0.18, 0.041, 'square', i * 0.073)
  }
  if (state.selected === 2 || state.selected === 3) {
    sound(90, 32, 2.47, 0.2, 'triangle')
    for (const [i, n] of [102, 222, 355, 557, 792].entries())
      sound(n, n * 0.92, 1.78, 0.072, 'sine', 0.04 * i)
    for (const delay of [0, 0.05, 0.12, 0.45, 0.58]) sound(7200, 67, 0.43, 0.29, 'noise', delay)
  }
}
export function playSide(side: number) {
  if (state.t >= 0 || state.selected !== -1) return
  stopEffects()
  unlock()
  if (!audio) return
  state.side = side
  beginStreet(audio)
  loadBeat(audio)
  syncBeat()
  for (const delay of [2, 4, 6, 8, 10, 12, 14]) {
    sound(3200, 110, 0.64, 0.34, 'noise', delay)
    sound(142, 55, 0.5, 0.24, 'sine', delay)
  }
  // A short attack, low thump and distant echo on the last downbeat.
  sound(9100, 155, 0.27, 1.24, 'noise', drop)
  sound(164, 38, 1.9, 0.94, 'sine', drop)
  sound(920, 46, 2.42, 1.03, 'noise', drop + 0.045)
  sound(540, 65, 1.89, 0.55, 'noise', drop + 0.38)
  for (let i = 0; i < 21; i++) sound(6200, 1200, 0.16, 0.14, 'noise', drop + 0.16 + i * 0.062)
  if (side === 1) {
    fuse(fountainSeconds)
    whistle(0.21, 0.72)
    whistle(3.39, 1.13)
    whistle(11.44, 0.86)
    whistle(15.17, 1.21)
    for (let j = 0; j < 36; j++) {
      const delay = 0.5 + j * 0.5
      sound(8400, 1600, 0.31, 0.17 + Math.random() * 0.12, 'noise', delay)
    }
    sound(7400, 310, 1.12, 0.29, 'noise', fountainSeconds - 0.32)
    return
  }
  fuse(1)
  for (const { time } of pops) {
    const strength = 0.87 + Math.random() * 0.4
    sound(10300, 370, 0.135, strength, 'noise', time)
    sound(250 + Math.random() * 190, 51, 0.28, 0.48 * strength, 'triangle', time)
    sound(102, 43, 0.42, 0.28, 'sine', time)
    sound(2400, 284, 0.22, 0.13 * strength, 'noise', time + 0.108)
  }
}
export function distantBurst(id: number) {
  if (audio?.state !== 'running' || muted || paused || document.hidden) return
  const performing = streetTime() < streetDuration
  const gain = performing ? 0.078 : state.t < 0 ? 0.245 : 0.18
  if (state.t < 0 && !performing) {
    const pitch = 0.8 + Math.random() * 0.5
    sound(5700, 235, 0.18, 0.19 * pitch, 'noise', 0.085)
    sound(132 * pitch, 42, 0.81, 0.14, 'sine', 0.108)
    sound(600, 97, 1.04, 0.1, 'noise', 0.46)
  }
  sound(670 + id * 110, 63, 1.29, gain, 'noise', 0.11)
  sound(124 + id * 21, 49, 0.56, gain * 0.44, 'sine', 0.105)
  for (let j = 0; j < 6; j++) sound(4500, 1320, 0.093, gain * 0.28, 'noise', 0.31 + j * 0.065)
}
export function cue(t: number) {
  if (t === 34.2) {
    playRecording(1.03)
    return
  }
  if (t === 4.92) {
    playRecording(0.72)
    fuse(4.08)
    return
  }
  if (t === 22.43) {
    reveal()
    return
  }
  if (t === 29.48) {
    sound(785, 785, 0.48, 0.082)
    sound(1175, 1175, 0.86, 0.085, 'sine', 0.112)
    return
  }
  if (t < 4) {
    sound(870, 120, 0.18, 0.18, 'noise')
    sound(128, 56, 0.09, 0.087)
  } else if (t < 5) {
    sound(453, 2260, 1.69, 0.184, 'sine')
    sound(640, 7200, 1.5, 0.13, 'noise')
  } else if (t === 5.9) {
    for (let i = 0; i < 36; i++) sound(5700, 1140, 0.17, 0.064 + 0.003 * i, 'noise', i * 0.084)
  } else if (t < 9) {
    sound(528 + 80 * (t - 6), 367, 0.48, 0.22)
    sound(160, 49, 0.54, 0.31)
  } else if (t === 9) {
    whistle(0, 1)
    if (state.selected === 3) {
      whistle(0.13, 0.79)
      whistle(0.25, 1.18)
    }
    sound(1900, 122, 3.4, 1.23, 'noise')
    sound(51, 790, 2.4, 0.28)
    sound(2380, 850, 2, 0.14)
  } else if (t < 21) {
    sound(220, 80, 4.2, 0.52, 'noise')
    sound(74, 36, 4, 0.19)
  } else if (t < 26 || t >= 33) {
    const k = t === 21.4 ? 1 : 0.36
    if (t === 21.4) {
      playRecording(0.82)
      sound(8800, 103, 0.174, 0.85, 'noise')
      sound(141, 45, 0.83, 0.49, 'triangle', 0.077)
      sound(405, 78, 1.59, 0.34, 'noise', 0.83)
    }
    sound(98, 21, 2.8, k * 0.82)
    sound(3900, 157, 2.31, k * 1.25, 'noise')
    sound(704, 80, 2, k * 0.64, 'noise', 0.37)
    for (let j = 0; j < 23; j++) sound(6800, 1925, 0.23, 0.09, 'noise', 0.21 + j * 0.062)
  } else
    [0, 4, 7, 12, 16, 19, 24].forEach((n, j) =>
      sound(
        (t < 32 ? 330 : 262) * 2 ** (n / 12),
        520 * 2 ** (n / 12),
        t < 32 ? 0.35 : 1.8,
        0.083,
        'triangle',
        j * 0.117,
      ),
    )
}
