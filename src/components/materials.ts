import * as T from 'three'
import { rockets, random } from '../config/fireworks'
export function paint(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  draw(canvas.getContext('2d')!)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}
export const halo = paint(128, 128, (c) => {
  const g = c.createRadialGradient(64, 64, 0, 64, 64, 64)
  for (const [p, a] of [
    [0, 1],
    [0.09, 0.76],
    [0.32, 0.31],
    [0.62, 0.07],
    [1, 0],
  ])
    g.addColorStop(p, 'rgba(255,255,255,' + a + ')')
  c.fillStyle = g
  c.fillRect(0, 0, 128, 128)
})
export const studio = paint(512, 256, (c) => {
  c.fillStyle = '#455582'
  c.fillRect(0, 0, 512, 256)
  c.fillStyle = '#171830'
  c.fillRect(0, 128, 512, 128)
  for (const [x, w, color] of [
    [0, 40, '#ffab70'],
    [74, 18, '#fff'],
    [124, 70, '#7281af'],
    [212, 18, '#ffb46f'],
    [302, 64, '#fff9f1'],
    [399, 22, '#d2efff'],
    [422, 6, '#fff'],
    [465, 24, '#ffa97b'],
  ] as const) {
    c.fillStyle = color
    c.fillRect(x, 34, w, 118)
  }
})
studio.mapping = T.EquirectangularReflectionMapping
export function botPrint(c: CanvasRenderingContext2D, x: number, y: number, s: number, color: string) {
  c.save()
  c.translate(x, y)
  c.scale(s, s)
  c.fillStyle = color
  c.fillRect(-5, -3.5, 10, 5.5)
  c.fillRect(-6, -1, 12, 2)
  for (const i of [-4, -2, 1, 3]) c.fillRect(i, 2, 1, 2)
  c.fillStyle = '#271913'
  c.fillRect(-3, -2, 1, 2)
  c.fillRect(2, -2, 1, 2)
  c.restore()
}
export function star(c: CanvasRenderingContext2D, x: number, y: number, r: number, n = 5) {
  c.beginPath()
  for (let i = 0; i < 2 * n; i++) {
    const a = (i * Math.PI) / n,
      d = i % 2 ? r * 0.45 : r
    c.lineTo(x + Math.sin(a) * d, y - Math.cos(a) * d)
  }
  c.closePath()
  c.fill()
}
export function label(i: number, photo: HTMLImageElement) {
  return paint(2048, 1050, (c) => {
    const rnd = random(302)
    c.fillStyle = ['#0c3ba0', '#fc6425', '#081b1c'][i]
    c.fillRect(0, 0, 2048, 1050)
    for (let j = 0; j < 370; j++) {
      c.fillStyle = i === 2 ? '#35ff9c35' : '#ffedb639'
      const x = rnd() * 2048,
        y = rnd() * 1050
      if (Math.abs(x - 1024) < 228 && y > 100 && y < 960) continue
      if (i === 0) star(c, x, y, rnd() * 13 + 3, 4)
      else c.fillRect(x, y, 10 + rnd() * 28, i === 2 ? 4 : 15)
    }
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    if (!i) {
      c.fillStyle = '#db1624'
      c.fillRect(0, 559, 2048, 420)
      c.fillStyle = '#ffcc47'
      c.fillRect(0, 553, 2048, 10)
      for (const x of [654, 1394]) {
        star(c, x, 322, 108, 16)
        star(c, x, 692, 58)
      }
      c.save()
      c.translate(1024, 323)
      c.scale(1.09, 1)
      for (const [r, b] of [
        [234, '#08102c'],
        [223, '#ffcf56'],
        [206, '#fff9e1'],
      ] as const) {
        c.fillStyle = b
        c.beginPath()
        c.arc(0, 0, r, 0, Math.PI * 2)
        c.fill()
      }
      c.clip()
      c.drawImage(photo, 38, 45, 252, 252, -206, -206, 412, 412)
      c.restore()
    } else if (i === 1) {
      c.fillStyle = '#252129'
      c.beginPath()
      c.roundRect(752, 124, 544, 410, 36)
      c.fill()
      c.strokeStyle = '#ffe3ab'
      c.lineWidth = 10
      c.stroke()
      c.fillStyle = '#ffdfa9'
      for (let j = 0; j < 3; j++) {
        c.beginPath()
        c.arc(807 + 37 * j, 168, 10, 0, 7)
        c.fill()
      }
      botPrint(c, 1024, 338, 32, '#ff7840')
      c.fillStyle = '#fff1cc'
      c.font = 'bold 26px monospace'
      c.fillText('> npm run fireworks', 1024, 493)
      c.fillStyle = '#2a1b22'
      c.font = 'bold 40px monospace'
      c.fillText('> compiling celebration...', 320, 440, 514)
      c.fillText('> build successful', 320, 512, 514)
    } else {
      for (const d of [-1, 1]) {
        c.save()
        c.translate(1024, 0)
        c.scale(d, 1)
        for (let j = 0; j < 13; j++) {
          c.strokeStyle = j % 3 ? '#1e6051' : '#00fa82'
          c.lineWidth = j % 3 ? 6 : 10
          c.beginPath()
          c.moveTo(242 + j * 14, 30)
          c.lineTo(242 + j * 14, 315)
          c.lineTo(378 + j * 14, 461)
          c.lineTo(378 + j * 14, 1000)
          c.stroke()
        }
        c.restore()
      }
      c.save()
      c.translate(1024, 318)
      c.scale(1.13, 1)
      c.beginPath()
      c.arc(0, 0, 205, 0, Math.PI * 2)
      c.lineWidth = 14
      c.strokeStyle = '#47ff91'
      c.stroke()
      c.clip()
      c.drawImage(photo, -207, -206, 414, 414)
      c.restore()
    }
    const text = (v: string, y: number, size: number, w: number, color: string) => {
      c.font = size + 'px Anton'
      c.lineJoin = 'round'
      c.lineWidth = 19
      c.strokeStyle = i === 1 ? '#361d1b' : '#051021'
      c.strokeText(v, 1024, y + 6, w)
      c.fillStyle = color
      c.fillText(v, 1024, y, w)
    }
    if (!i) {
      text('GOOD BYEE', 659, 145, 565, '#fff3db')
      text('BBM', 856, 236, 474, '#ffda54')
    } else if (i === 1) {
      text('KLOD', 655, 193, 514, '#fff5d9')
      text('COD', 860, 213, 443, '#fff5d9')
    } else {
      text('DR', 646, 164, 294, '#ddf7eb')
      text('BROOM', 844, 197, 586, '#41ff93')
    }
    for (const y of [32, 1004]) {
      c.fillStyle = i === 2 ? '#22ff9a' : rockets[i].metal
      c.fillRect(0, y, 2048, 9)
      for (let j = 0; j < 52; j++) {
        if (!i) star(c, j * 40 + 23, y === 32 ? 68 : 984, 14)
        else c.fillRect(j * 40, y === 32 ? 53 : 984, 23, 9)
      }
    }
  })
}
