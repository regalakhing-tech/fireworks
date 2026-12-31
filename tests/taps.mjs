import { chromium } from 'playwright-core'
import { preview } from 'vite'
import assert from 'node:assert/strict'
import fs from 'node:fs'
fs.mkdirSync('artifacts', { recursive: true })
const url = process.argv[2]
const server = url ? null : await preview({ preview: { port: 4391 } })
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') {
      console.error(m.text().slice(0, 600))
      errors.push(m.text())
    }
  })
  await page.addInitScript(() => {
    const gl = WebGL2RenderingContext.prototype
    const draw = gl.drawArrays
    const source = gl.shaderSource,
      attach = gl.attachShader,
      use = gl.useProgram
    const tapShaders = new WeakSet(),
      tapPrograms = new WeakSet()
    let active = false
    gl.shaderSource = function (shader, code) {
      if (code.includes('uniform float age,flight,aspect')) tapShaders.add(shader)
      return source.apply(this, arguments)
    }
    gl.attachShader = function (program, shader) {
      if (tapShaders.has(shader)) tapPrograms.add(program)
      return attach.apply(this, arguments)
    }
    gl.useProgram = function (program) {
      active = tapPrograms.has(program)
      return use.apply(this, arguments)
    }
    window.shots = { trails: 0, bursts: 0, peak: 0 }
    let current = 0
    function frame() {
      window.shots.peak = Math.max(current, window.shots.peak)
      current = 0
      requestAnimationFrame(frame)
    }
    requestAnimationFrame(frame)
    gl.drawArrays = function (mode, first, count) {
      if (active && mode === this.POINTS) {
        if (count === 97) {
          window.shots.trails++
          current++
        }
        if ([601, 937, 1297].includes(count)) {
          window.shots.bursts++
          current++
        }
      }
      return draw.apply(this, arguments)
    }
  })
  await page.goto(url || server.resolvedUrls.local[0], { waitUntil: 'domcontentloaded' })
  await page.waitForSelector('.tracker', { timeout: 90000 })
  const shot = (name) => page.screenshot({ path: 'artifacts/bots-' + name + '.jpg', quality: 92 })
  await page.waitForTimeout(500)
  await shot('mobile')
  const mute = page.getByRole('button', { name: 'Mute', exact: true })
  await mute.tap()
  await page.waitForTimeout(240)
  assert.equal(await page.evaluate(() => window.shots.trails), 0)
  await page.getByRole('button', { name: 'Unmute', exact: true }).tap()
  await page.touchscreen.tap(34, 280)
  await page.waitForFunction(() => window.shots.trails > 1)
  await page.waitForTimeout(240)
  await shot('rise')
  await page.waitForFunction(() => window.shots.bursts > 2)
  await page.waitForTimeout(340)
  await shot('burst')
  console.log('Mobile tap produced a rising trail and a burst')
  await page.evaluate(() => {
    for (let j = 0; j < 60; j++)
      window.dispatchEvent(new MouseEvent('click', { detail: 1, clientX: 200, clientY: 600 }))
  })
  await page.waitForTimeout(400)
  const stats = await page.evaluate(() => window.shots)
  console.log(stats)
  assert.ok(stats.peak <= 4)
  await page.setViewportSize({ width: 1200, height: 720 })
  await page.waitForTimeout(2600)
  await shot('desktop')
  const before = await page.evaluate(() => window.shots.trails)
  await page.mouse.click(1110, 255)
  await page.waitForFunction((n) => window.shots.trails > n, before)
  await page.waitForTimeout(1100)
  await shot('mouse')
  await page.setViewportSize({ width: 320, height: 568 })
  await page.waitForTimeout(500)
  await shot('small')
  await page.setViewportSize({ width: 820, height: 390 })
  await page.waitForTimeout(600)
  await shot('landscape')
  assert.deepEqual(errors, [])
  console.log('Mouse, touch, rapid clicks and control isolation passed')
} finally {
  await browser.close()
  server?.httpServer.close()
}
