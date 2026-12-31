import { useEffect, useState } from 'react'
import { greetingWord } from '../audio'

const words = ['Happy', 'New', 'Year,', 'Everyone!']

export default function Subtitles({ selected }: { selected: number }) {
  const [word, setWord] = useState(-1)
  useEffect(() => {
    let current = -1,
      frame = 0
    function update() {
      const next = greetingWord()
      if (next !== current) {
        current = next
        setWord(next)
      }
      frame = requestAnimationFrame(update)
    }
    update()
    return () => cancelAnimationFrame(frame)
  }, [])
  if (word < 0) return null
  return (
    <div className={'subtitles theme-' + selected} aria-live="polite" aria-atomic="true">
      <span className="sr-only">{words.join(' ')}</span>
      {words.map((text, i) => (
        <span
          aria-hidden
          key={text}
          data-word={text}
          className={'word ' + (i === word ? 'current' : i < word ? 'sung' : '')}
        >
          {text}
        </span>
      ))}
    </div>
  )
}
