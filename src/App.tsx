import { useCallback, useEffect, useRef, useState } from 'react'
import {
  Maximize,
  Minimize,
  Volume2,
  VolumeX,
  Rocket,
  Orbit,
  Pause,
  Play,
  X,
  Check,
  Images,
  Music2,
  Music4,
} from 'lucide-react'
import { state, rockets } from './config/fireworks'
import { play } from './animations/masterTimeline'
import { unlock, pauseAudio, stopEffects, playSide, setStreetMusic } from './audio'
import Experience from './components/Experience'
import Subtitles from './components/Subtitles'
function Title() {
  return (
    <div className="title">
      <h1>
        <span>GOODBYE</span> <span className="gold">2026</span>
      </h1>
      <p>
        <i />
        Pumili ng paputok!
        <i />
      </p>
    </div>
  )
}
function Medal() {
  return (
    <svg
      width="26"
      height="26"
      viewBox="0 0 28 28"
      fill="none"
      stroke="#ffca60"
      strokeWidth="1.8"
      strokeLinecap="round"
    >
      {Array.from({ length: 12 }, (_, i) => (
        <path
          key={i}
          transform={'rotate(' + i * 30 + ' 14 14)'}
          d={i % 2 ? 'M14 8V5' : 'M14 10V4 M14 1.5v.05'}
        />
      ))}
    </svg>
  )
}
export default function App() {
  const [ready, setReady] = useState(false),
    [mode, setMode] = useState('choose'),
    [selected, select] = useState(-1),
    [hover, setHover] = useState(-1),
    [muted, mute] = useState(false),
    [music, setMusic] = useState<boolean | null>(null),
    [small, reduce] = useState(matchMedia('(prefers-reduced-motion: reduce)').matches),
    [full, setFull] = useState(false),
    [count, setCount] = useState(0),
    [paused, pause] = useState(false)
  const [launched, save] = useState<number[]>(() =>
    JSON.parse(sessionStorage.getItem('launched26') || '[]'),
  )
  const tl = useRef<ReturnType<typeof play> | null>(null)
  const photos = useRef<HTMLDialogElement>(null)
  const initialized = useCallback(() => setReady(true), [])
  const mark = (i: number) => {
    state.hover = i
    setHover(i)
  }
  function choose(i: number) {
    if (mode !== 'choose') return
    if (music === null) setMusic(true)
    if (state.sideStart > 0) {
      stopEffects()
      state.sideStart = -100
    }
    unlock()
    state.selected = i
    select(i)
  }
  function reset() {
    tl.current?.kill()
    stopEffects()
    state.paused = false
    pauseAudio(false)
    state.sideStart = -100
    state.t = -1
    state.selected = -1
    select(-1)
    mark(-1)
    setMode('choose')
    setStreetMusic(true, music !== false)
    setCount(0)
    pause(false)
  }
  function start(i: number) {
    if (i < 0) return
    setStreetMusic(false, music !== false)
    if (music === null) setMusic(true)
    stopEffects()
    unlock()
    mark(-1)
    select(i)
    state.selected = i
    setMode('play')
    tl.current = play(setCount, () => {
      const done = Array.from(new Set([...launched, ...(i === 3 ? [0, 1, 2] : [i])]))
      save(done)
      sessionStorage.setItem('launched26', JSON.stringify(done))
      setMode('end')
    })
  }
  function togglePause() {
    state.paused = !paused
    pauseAudio(!paused)
    tl.current?.paused(!paused)
    pause(!paused)
  }
  useEffect(() => {
    document.body.dataset.mode = mode
    state.reduced = small
    const sync = () => setFull(!!document.fullscreenElement)
    function key(e: KeyboardEvent) {
      if (photos.current?.open) return
      if (e.key === 'Escape') {
        reset()
        return
      }
      if (mode === 'play' && e.code === 'Space') {
        e.preventDefault()
        togglePause()
      }
      if (mode !== 'choose' || !ready) return
      if (['1', '2', '3'].includes(e.key)) choose(+e.key - 1)
      if (e.key === 'ArrowRight') choose((selected + 1) % 3)
      if (e.key === 'ArrowLeft') choose(selected < 0 ? 2 : (selected + 2) % 3)
      if (e.key === 'Enter' && selected >= 0 && !(e.target instanceof HTMLButtonElement)) start(selected)
    }
    document.addEventListener('fullscreenchange', sync)
    window.addEventListener('keydown', key)
    return () => {
      window.removeEventListener('keydown', key)
      document.removeEventListener('fullscreenchange', sync)
    }
  })
  const toggleSound = () => {
    if (music === null) setMusic(true)
    unlock(!muted)
    mute(!muted)
  }
  const toggleMusic = () => {
    const enabled = !music || muted
    setMusic(enabled)
    setStreetMusic(true, enabled)
    if (enabled) {
      mute(false)
      unlock(false)
    }
  }
  function activateStreet(event: React.MouseEvent) {
    if (
      mode !== 'choose' ||
      music !== null ||
      (event.target as Element).closest('[data-audio], .launch-all')
    )
      return
    setMusic(true)
    unlock(muted, false)
  }
  const fullscreen = () => {
    if (document.fullscreenElement) document.exitFullscreen()
    else document.documentElement.requestFullscreen()
  }
  return (
    <main
      className={'fixed inset-0 overflow-hidden ' + (small ? 'reduced' : '')}
      onClickCapture={activateStreet}
    >
      <div className={'absolute inset-0 ' + (hover >= 0 && mode === 'choose' ? 'cursor-pointer' : '')}>
        <Experience
          selected={selected}
          choose={choose}
          hover={(i) => mode === 'choose' && mark(i)}
          ready={initialized}
        />
      </div>
      <div className="vignette" />
      {!ready && (
        <div className="loader">
          GOODBYE <b>2026</b>
        </div>
      )}
      {ready && (
        <>
          {mode === 'choose' && (
            <div className="tracker">
              <Medal />
              <strong>
                {launched.length} <span>/</span> 3
              </strong>{' '}
              <span className="tracker-label">Launched</span>
            </div>
          )}
          <div className="controls flex gap-2">
            {mode === 'choose' && (
              <button
                data-audio
                title={music && !muted ? 'Turn music off' : 'Play music'}
                aria-label={music && !muted ? 'Turn music off' : 'Play music'}
                aria-pressed={!!music && !muted}
                className={music && !muted ? 'lit' : ''}
                onClick={toggleMusic}
              >
                {music && !muted ? <Music4 /> : <Music2 />}
              </button>
            )}
            {mode === 'choose' && (
              <button
                title="Mga larawan ng paputok"
                aria-label="Firework photos"
                onClick={() => photos.current?.showModal()}
              >
                <Images />
              </button>
            )}
            {mode === 'play' && (
              <>
                <button aria-label="Return to selection" title="Return to selection" onClick={reset}>
                  <X />
                </button>
                <button
                  aria-label={paused ? 'Resume' : 'Pause'}
                  title={paused ? 'Resume' : 'Pause'}
                  onClick={togglePause}
                >
                  {paused ? <Play /> : <Pause />}
                </button>
              </>
            )}
            <button
              data-audio
              onClick={toggleSound}
              title={muted ? 'Unmute' : 'Mute'}
              aria-label={muted ? 'Unmute' : 'Mute'}
            >
              {muted ? <VolumeX /> : <Volume2 />}
            </button>
            {mode !== 'play' && (
              <button
                onClick={() => reduce(!small)}
                className={small ? 'lit' : ''}
                aria-pressed={small}
                title="Reduce motion"
                aria-label="Reduce motion"
              >
                <Orbit />
              </button>
            )}
            {document.fullscreenEnabled && (
              <button
                onClick={fullscreen}
                title={full ? 'Exit fullscreen' : 'Fullscreen'}
                aria-label={full ? 'Exit fullscreen' : 'Fullscreen'}
              >
                {full ? <Minimize /> : <Maximize />}
              </button>
            )}
          </div>
          {mode === 'choose' && (
            <>
              <Title />
              <dialog ref={photos} className="photos" aria-label="Mga larawan ng paputok">
                <form method="dialog">
                  <h2>Mga paputok</h2>
                  <button aria-label="Close photos">
                    <X />
                  </button>
                </form>
                <div>
                  <figure>
                    <img src="/textures/sinturon.webp" alt="A curved strip of red firecrackers" />
                    <figcaption>Sinturon ni Dario</figcaption>
                    <a
                      href="https://commons.wikimedia.org/wiki/File:Firecracker_roll.jpeg"
                      target="_blank"
                      rel="noreferrer"
                    >
                      Firecracker roll · Zoravar
                    </a>
                    <p>
                      Cropped ·{' '}
                      <a
                        href="https://creativecommons.org/licenses/by-sa/3.0/"
                        target="_blank"
                        rel="noreferrer"
                      >
                        CC BY-SA 3.0
                      </a>
                    </p>
                  </figure>
                  <figure>
                    <img
                      src="/textures/fountain.webp"
                      alt="A fountain sending a bright column of sparks into the air"
                    />
                    <figcaption>Fountain by Tibo</figcaption>
                    <a
                      href="https://commons.wikimedia.org/wiki/File:Firecracker_Flowerpot.jpg"
                      target="_blank"
                      rel="noreferrer"
                    >
                      Firecracker Flowerpot · Swetha01
                    </a>
                    <p>
                      Resized ·{' '}
                      <a
                        href="https://creativecommons.org/licenses/by-sa/4.0/"
                        target="_blank"
                        rel="noreferrer"
                      >
                        CC BY-SA 4.0
                      </a>
                    </p>
                  </figure>
                </div>
              </dialog>
              <div className="sr-only">
                {rockets.map(({ name }, i) => (
                  <button
                    key={name}
                    aria-pressed={selected === i}
                    onFocus={() => mark(i)}
                    onBlur={() => mark(-1)}
                    onClick={() => choose(i)}
                  >
                    {name}
                    {launched.includes(i) && <Check />}
                  </button>
                ))}
              </div>
              <footer>
                {selected >= 0 ? (
                  <>
                    <div className="choice">{rockets[selected].name}</div>
                    <div className="buttons">
                      <button className="primary" onClick={() => start(selected)}>
                        SINDIHAN NA! 🔥
                      </button>
                      <button onClick={() => choose(-1)}>Palitan</button>
                    </div>
                  </>
                ) : (
                  <>
                    {hover >= 0 && (
                      <div className="hover-name choice" style={{ color: rockets[hover].glow }}>
                        {rockets[hover].name}
                      </div>
                    )}
                    <div className="side-actions">
                      <button className="minor" onClick={() => playSide(0)}>
                        <img src="/textures/sinturon.webp" alt="" />
                        Sinturon ni Dario
                      </button>
                      <button className="primary launch-all" onClick={() => start(3)}>
                        <Rocket aria-hidden size={19} strokeWidth={2.4} /> SABAY-SABAY NA!
                      </button>
                      <button className="minor" onClick={() => playSide(1)}>
                        <img src="/textures/fountain.webp" alt="" />
                        Fountain by Tibo
                      </button>
                    </div>
                  </>
                )}
              </footer>
            </>
          )}
          {mode !== 'choose' && <Subtitles selected={selected} />}
          {count > 0 && (
            <div key={count} className="number">
              {count}
            </div>
          )}
          {paused && (
            <button className="primary resume" aria-label="Resume fireworks" onClick={togglePause}>
              Resume
            </button>
          )}
          {mode === 'end' && (
            <footer className={'buttons end ' + (selected === 2 ? 'doom' : '')}>
              <span className="sr-only">Happy New Year, Everyone! Welcome 2027</span>
              <button className="primary" onClick={() => start(selected)}>
                PAPUTOK ULIT! 🎆
              </button>
              <button onClick={reset}>PUMILI NG IBA</button>
              {selected !== 3 && (
                <button className="primary" onClick={() => start(3)}>
                  SABAY-SABAY NA! 🚀
                </button>
              )}
            </footer>
          )}
        </>
      )}
    </main>
  )
}
