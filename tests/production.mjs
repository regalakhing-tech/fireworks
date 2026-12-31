import { chromium } from 'playwright-core'
import { preview } from 'vite'
import fs from 'node:fs'
import assert from 'node:assert/strict'
fs.mkdirSync('artifacts', { recursive: true })
const server = await preview({ preview: { port: 4185 } })
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  })
  const errors = []
  await page.addInitScript(() => {
    window.greetings = []
    window.finished = []
    const prototype = AudioBufferSourceNode.prototype
    const start = prototype.start
    prototype.start = function (...args) {
      if (Math.abs(this.buffer?.duration - 12.65) < 0.1) {
        window.greetings.push(performance.now())
        const t = args[0]
        this.addEventListener('ended', () => window.finished.push(this.context.currentTime - t))
      }
      return start.apply(this, args)
    }
  })
  page.on('pageerror', (e) => errors.push(e))
  page.on('console', (m) => {
    if (m.type() === 'error' || m.text().includes('INVALID_')) errors.push(m.text())
  })
  page.setDefaultTimeout(90000)
  await page.goto(server.resolvedUrls.local[0], { waitUntil: 'domcontentloaded' })
  await page.waitForSelector('.tracker')
  await page.waitForTimeout(950)
  await page.screenshot({ path: 'artifacts/mobile-start.jpg' })
  for (const [name, x] of [
    ['belt', 170],
    ['fountain', 263],
  ]) {
    await page.touchscreen.tap(x, name === 'belt' ? 602 : 588)
    await page.waitForTimeout(1320)
    await page.screenshot({ path: 'artifacts/mobile-' + name + '.jpg' })
  }
  await page.touchscreen.tap(310, 442)
  await page.getByText('SINDIHAN NA!', { exact: false }).click()
  const start = Date.now()
  const zero = await page.evaluate(() => performance.now())
  for (const n of [3, 2, 1]) {
    await page.getByText(String(n), { exact: true }).waitFor({ timeout: 15000 })
    console.log(n, (Date.now() - start) / 1000)
  }
  await page.getByText('PAPUTOK ULIT!', { exact: false }).waitFor({ timeout: 66000 })
  console.log('Mobile real-time Dr Broom launch completed in', (Date.now() - start) / 1000, 's')
  const cues = await page.evaluate((zero) => window.greetings.map((t) => (t - zero) / 1000), zero)
  console.log('Recording cues in seconds', cues)
  assert.equal(cues.length, 3)
  for (const [i, target] of [4.92, 21.4, 34.2].entries()) {
    assert.ok(Math.abs(cues[i] - target) < 1.5)
  }
  await page.screenshot({ path: 'artifacts/mobile-finale.jpg' })
  await page.locator('.subtitles .current', { hasText: 'Everyone!' }).waitFor({ timeout: 12000 })
  const greeting = page.locator('.subtitles')
  assert.equal(await greeting.locator('.sr-only').textContent(), 'Happy New Year, Everyone!')
  const bounds = await greeting.boundingBox()
  assert.ok(bounds.y > 0 && bounds.y + bounds.height < 844 / 2)
  await page.screenshot({ path: 'artifacts/mobile-caption.jpg' })
  await page.waitForFunction(() => window.finished.length === 3, null, { timeout: 16000 })
  const lengths = await page.evaluate(() => window.finished)
  console.log('Full playback durations', lengths)
  assert.ok(lengths.every((seconds) => seconds > 12.56))
  await page.getByText('PUMILI NG IBA').click()
  for (const [w, h] of [
    [1024, 1024],
    [820, 390],
    [1440, 900],
  ]) {
    await page.setViewportSize({ width: w, height: h })
    await page.waitForTimeout(1150)
    await page.screenshot({ path: 'artifacts/layout-' + w + '.jpg' })
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  server.httpServer.close()
}
