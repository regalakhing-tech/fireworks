import { useEffect, useState } from 'react'
import { voiceTime } from '../audio'

// Word onsets in the original recording. Web Audio's clock freezes when paused.
const lines = [
  { starts: [0, 0.31, 0.58], until: 1.97, words: ['Happy', 'New', 'Year!'] },
  { starts: [2.02], until: 4.63, words: ['[Sabay-sabay na usapan]'] },
  { starts: [4.7], until: 6.18, words: ['[Sunod-sunod na putok]'] },
  { starts: [6.23, 6.61, 6.98], until: 8.29, words: ['Happy', 'New', 'Year!'] },
  { starts: [8.4], until: 9.53, words: ['[May umubo]'] },
  { starts: [9.57, 9.91, 10.12, 10.43], until: 11.94, words: ['Happy', 'New', 'Year,', 'Everyone!'] },
]

export default function Subtitles({ selected }: { selected: number }) {
  const [cue, setCue] = useState({ row: -1, word: -1 })
  useEffect(() => {
    let row = -1,
      word = -1,
      frame = 0
    function update() {
      const t = voiceTime()
      const next = lines.findIndex((line) => t >= line.starts[0] && t < line.until)
      let w = 0
      while (next >= 0 && t >= lines[next].starts[w + 1]) w++
      if (next !== row || w !== word) {
        row = next
        word = w
        setCue({ row, word })
      }
      frame = requestAnimationFrame(update)
    }
    update()
    return () => cancelAnimationFrame(frame)
  }, [])
  const line = lines[cue.row]
  if (!line) return null
  const aside = line.words.length === 1
  return (
    <div
      className={'subtitles theme-' + selected + (aside ? ' aside' : '')}
      key={cue.row}
      aria-live="polite"
      aria-atomic="true"
    >
      <span className="sr-only">{line.words.join(' ')}</span>
      {line.words.map((word, i) => (
        <span aria-hidden key={word} className={i === cue.word ? 'current' : i < cue.word ? 'sung' : ''}>
          {word}
        </span>
      ))}
    </div>
  )
}
