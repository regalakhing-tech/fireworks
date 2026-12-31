import { paint } from './materials'
import { random } from '../config/fireworks'
export function philippinesMap(data: string) {
  const rings: number[][][][] = JSON.parse(data).coordinates
  return paint(2048, 2048, (c) => {
    const rnd = random(221)
    const screen = (lon: number, lat: number) =>
      [1024 + 64 * (lon - 122.2), 1024 - 64 * (lat - 12)] as const
    c.fillStyle = '#031329'
    c.fillRect(0, 0, 2048, 2048)
    const path = new Path2D()
    for (const poly of rings)
      for (const ring of poly) {
        ring.forEach(([x, y], i) => {
          const p = screen(x, y)
          if (i) path.lineTo(...p)
          else path.moveTo(...p)
        })
        path.closePath()
      }
    c.lineJoin = 'round'
    c.strokeStyle = '#0778dc'
    c.shadowColor = '#00acff'
    c.shadowBlur = 32
    c.lineWidth = 6
    c.stroke(path)
    c.shadowBlur = 12
    c.strokeStyle = '#64eaff'
    c.lineWidth = 2.4
    c.stroke(path)
    c.shadowBlur = 0
    c.fillStyle = '#125687'
    c.fill(path)
    const pixels = c.getImageData(0, 0, 2048, 2048).data
    for (let j = 0; j < 155000; j++) {
      const x = 640 + rnd() * 768,
        y = 425 + rnd() * 1170
      if (pixels[(Math.floor(y) * 2048 + Math.floor(x)) * 4 + 1] !== 86) continue
      c.fillStyle = j % 12 ? '#0a234850' : '#ffc769'
      c.fillRect(x, y, j % 12 ? 5 : 2, j % 12 ? 5 : 2)
    }

    const towns = [
      [120.98, 14.6],
      [120.6, 15.14],
      [120.98, 14.27],
      [121.1, 14.61],
      [123.9, 10.31],
      [122.57, 10.7],
      [125.61, 7.09],
      [124.65, 8.48],
      [122.07, 6.91],
      [118.74, 9.73],
      [123.74, 13.14],
      [120.58, 16.42],
      [125, 11.24],
      [122.96, 10.64],
      [121.04, 13.77],
      [123.3, 9.3],
      [125.17, 6.11],
    ]
    for (const [lon, lat] of towns) {
      const [x, y] = screen(lon, lat),
        g = c.createRadialGradient(x, y, 0, x, y, 29)
      g.addColorStop(0, '#fffddd')
      g.addColorStop(0.12, '#ffda72')
      g.addColorStop(0.39, '#ff983567')
      g.addColorStop(1, '#ff731500')
      c.fillStyle = g
      c.fillRect(x - 29, y - 29, 58, 58)
      c.fillStyle = '#fff3c3'
      for (let j = 0; j < 72; j++) {
        const a = rnd() * 6.28,
          r = rnd() * rnd() * 34
        c.fillRect(x + Math.sin(a) * r, y + Math.cos(a) * r, 2, 2)
      }
    }
  })
}
