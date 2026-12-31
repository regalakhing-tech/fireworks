import { chromium } from 'playwright-core'
import { preview } from 'vite'
import assert from 'node:assert/strict'
import fs from 'node:fs'

fs.mkdirSync('artifacts', { recursive: true })
const url = process.argv[2]
const server = url ? null : await preview({ preview: { port: 4212 } })
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'],
})
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  })
  const errors = []
  page.on('pageerror', (e) => {
    errors.push(e.message)
    console.log(e.message)
  })
  page.on('console', (m) => {
    if (m.type() === 'error' || m.text().includes('INVALID_')) {
      errors.push(m.text())
      console.log(m.text().slice(0, 700))
    }
  })
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.url())
  })
  await page.addInitScript(() => {
    const start = AudioBufferSourceNode.prototype.start
    window.beats = []
    AudioBufferSourceNode.prototype.start = function (...args) {
      if (Math.abs(this.buffer.duration - 20) < 0.1) {
        const when = this.context.currentTime
        const track = { offset: args[1] || 0, done: 0 }
        window.beats.push(track)
        window.elapsed = () => this.context.currentTime - when + track.offset
        this.addEventListener('ended', () => (track.done = window.elapsed()))
      }
      return start.apply(this, args)
    }
  })
  await page.goto(url || server.resolvedUrls.local[0], { waitUntil: 'domcontentloaded' })
  await page.waitForSelector('.tracker', { timeout: 90000 })
  await page.screenshot({ path: 'artifacts/kwitis-home.jpg' })
  for (const [i, name] of ['Kwitis ni Sundar', 'Fountain by Tibo', 'Sinturon ni Dario'].entries()) {
    if (i === 2) await page.setViewportSize({ width: 960, height: 540 })
    await page.getByRole('button', { name, exact: true }).click()
    await page.waitForFunction((n) => window.beats.length === n, i + 1, { timeout: 14000 })
    console.log(name, 'beat started')
    for (const t of [1, 2.85, 4.85, 9, 16.94, 20.5]) {
      await page.waitForFunction((t) => window.elapsed() >= t, t, { timeout: 20000 })
      await page.screenshot({ path: 'artifacts/street-' + i + '-' + t + '.jpg', quality: 93 })
    }
  }
  const tracks = await page.evaluate(() => window.beats)
  console.log(tracks)
  assert.ok(tracks.every((t) => t.done > 19.9 && t.done < 21))
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  server?.httpServer.close()
}
