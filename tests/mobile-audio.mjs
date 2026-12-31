import { chromium } from 'playwright-core'
import { preview } from 'vite'
import assert from 'node:assert/strict'

const url = process.argv[2]
const server = url ? null : await preview({ preview: { port: 4187 } })
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--enable-unsafe-swiftshader', '--autoplay-policy=document-user-activation-required'],
})
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.addInitScript(() => {
    window.voices = []
    window.drum = 0
    const start = AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start = function (...args) {
      window.ctx = this.context
      if (Math.abs(this.buffer.duration - 12.65) < 0.1) {
        window.voices.push(this.buffer.duration)
        this.addEventListener('ended', () => (window.finished = this.context.currentTime - args[0]))
      }
      if (this.buffer.duration <= 3) window.drum++
      return start.apply(this, args)
    }
  })
  let release
  const slow = new Promise((resolve) => (release = resolve))
  await page.route('**/paputok.m4a', async (route) => {
    await slow
    await route.fulfill({ contentType: 'audio/mp4', body: 'unsupported' })
  })
  // On a cold CDN load the AAC request may time out before the scene is
  // ready. Hold both formats so this always exercises a late first cue.
  await page.route('**/paputok-fallback.mp3', async (route) => {
    await slow
    await route.continue()
  })
  let fallback = false
  page.on('response', (r) => {
    if (r.url().endsWith('paputok-fallback.mp3') && r.ok()) fallback = true
  })
  await page.goto(url || server.resolvedUrls.local[0], { waitUntil: 'domcontentloaded' })
  await page.waitForSelector('.tracker', { timeout: 90000 })
  const tap = (name) => page.getByRole('button', { name, exact: true }).tap()
  await page.touchscreen.tap(195, 440)
  await page.getByText('SINDIHAN NA!', { exact: false }).tap()
  await page.waitForFunction(() => window.ctx?.state === 'running')
  await page.waitForSelector('[aria-label="Pause"]', { timeout: 5000 })
  await page.waitForTimeout(5500)
  console.log(
    'Before fallback',
    await page.evaluate(() => [document.body.dataset.mode, window.voices, window.drum, ctx.state]),
    errors,
  )
  assert.equal(await page.evaluate(() => window.voices.length), 0)
  release()
  await page.waitForFunction(() => window.voices.length === 1)
  assert.ok(fallback)
  console.log('Late AAC decode failure recovered with MP3')
  await tap('Pause')
  await page.waitForFunction(() => ctx.state === 'suspended')
  await page.evaluate(() => window.dispatchEvent(new Event('pageshow')))
  await page.waitForTimeout(350)
  assert.equal(await page.evaluate(() => ctx.state), 'suspended')
  await tap('Resume fireworks')
  await page.waitForFunction(() => ctx.state === 'running')
  const hide = (hidden) =>
    page.evaluate((hidden) => {
      Object.defineProperty(document, 'hidden', { value: hidden, configurable: true })
      document.dispatchEvent(new Event('visibilitychange'))
    }, hidden)
  await hide(true)
  await page.waitForFunction(() => ctx.state === 'suspended')
  await hide(false)
  await page.waitForFunction(() => ctx.state === 'running')
  await page.waitForFunction(() => window.finished > 12.55, null, { timeout: 20000 })
  console.log(
    'Claude greeting completed across background and manual pause',
    await page.evaluate(() => window.finished),
  )
  await tap('Return to selection')
  await tap('Sinturon ni Dario')
  await page.waitForTimeout(1200)
  const n = await page.evaluate(() => window.drum)
  await hide(true)
  await page.waitForFunction(() => ctx.state === 'suspended')
  await hide(false)
  await page.waitForFunction((n) => window.drum > n + 4, n, { timeout: 6500 })
  console.log('Sinturon pops continued after returning to the page')
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  server?.httpServer.close()
}
