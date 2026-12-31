import { chromium } from 'playwright-core'
import { preview } from 'vite'
import assert from 'node:assert/strict'
import fs from 'node:fs'

fs.mkdirSync('artifacts', { recursive: true })
const url = process.argv.slice(2).find((arg) => arg.startsWith('http'))
const server = url ? null : await preview({ preview: { port: 4189 } })
const blocked = process.argv.includes('--blocked')
const browser = await chromium.launch({
  channel: 'chrome',
  args: [
    '--enable-unsafe-swiftshader',
    '--autoplay-policy=' + (blocked ? 'document-user-activation-required' : 'no-user-gesture-required'),
  ],
})
try {
  const page = await browser.newPage({
    viewport: { width: 320, height: 680 },
    hasTouch: true,
    isMobile: true,
  })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.url())
  })
  // Headless Chrome sometimes grants autoplay despite the command-line flag.
  // Hold the context suspended until a trusted input in the blocked case.
  if (blocked)
    await page.addInitScript(() => {
      let tapped = false
      window.addEventListener(
        'pointerdown',
        (event) => {
          if (event.isTrusted) tapped = true
        },
        true,
      )
      window.AudioContext = class extends AudioContext {
        constructor(...args) {
          super(...args)
          void super.suspend()
        }
        resume() {
          return tapped ? super.resume() : Promise.resolve()
        }
      }
    })
  await page.addInitScript(() => {
    window.tracks = new Set()
    window.noises = 0
    const base = AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start = function (...args) {
      if (this.loop && this.buffer.duration > 30) {
        window.tracks.add(this)
        this.addEventListener('ended', () => window.tracks.delete(this))
      } else if (this.buffer.duration <= 3) window.noises++
      return base.apply(this, args)
    }
  })
  await page.goto(url || server.resolvedUrls.local[0], { waitUntil: 'domcontentloaded' })
  const press = (name) => page.getByRole('button', { name, exact: true }).click()
  const check = async (n) => {
    await page.waitForFunction((n) => window.tracks.size === n, n, { timeout: 15000 })
    await page.waitForTimeout(650)
    assert.equal(await page.evaluate(() => window.tracks.size), n)
  }
  await page.waitForSelector('.tracker')
  await page.waitForFunction(() =>
    performance.getEntriesByType('resource').some((r) => r.name.includes('fiesta')),
  )
  if (blocked) {
    await check(0)
    assert.equal(await page.evaluate(() => window.noises), 0)
    await page.touchscreen.tap(30, 165)
  }
  await check(1)
  await page.waitForFunction(() => [...window.tracks][0]?.context.currentTime > 0.4)
  console.log(blocked ? 'Started on a regular tap' : 'Started automatically without gestures')
  await page.screenshot({ path: 'artifacts/music-phone.jpg' })
  await page.waitForFunction(() => window.noises > 1)
  await press('Fountain by Tibo')
  await check(1)
  await press('Turn music off')
  await check(0)
  const n = await page.evaluate(() => window.noises)
  await page.waitForFunction((n) => window.noises > n, n, { timeout: 9000 })
  console.log('Independent firework sounds passed')
  await press('Play music')
  await check(1)
  await press('Mute')
  await check(0)
  await press('Unmute')
  await check(1)
  await press('Sabay-Sabay')
  await page.getByText('SINDIHAN NA!', { exact: false }).click()
  await check(0)
  await press('Return to selection')
  await check(1)
  await page.setViewportSize({ width: 960, height: 540 })
  await page.waitForTimeout(500)
  await page.screenshot({ path: 'artifacts/music-desktop.jpg' })
  await press('Turn music off')
  await check(0)
  assert.deepEqual(errors, [])
  console.log('Music, master mute, launch fade and return passed')
} finally {
  await browser.close()
  server?.httpServer.close()
}
