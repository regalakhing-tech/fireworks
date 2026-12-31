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
  page.on('pageerror', (e) => errors.push(e))
  page.on('console', (m) => {
    if (m.type() === 'error' || m.text().includes('INVALID_')) errors.push(m.text())
  })
  page.setDefaultTimeout(90000)
  await page.goto(server.resolvedUrls.local[0], { waitUntil: 'domcontentloaded' })
  await page.waitForSelector('.tracker')
  await page.waitForTimeout(950)
  await page.screenshot({ path: 'artifacts/mobile-start.jpg' })
  await page.touchscreen.tap(310, 442)
  await page.getByText('SINDIHAN NA!', { exact: false }).click()
  const start = Date.now()
  for (const n of [3, 2, 1]) {
    await page.getByText(String(n), { exact: true }).waitFor({ timeout: 15000 })
    console.log(n, (Date.now() - start) / 1000)
  }
  await page.getByText('PAPUTOK ULIT!', { exact: false }).waitFor({ timeout: 66000 })
  console.log('Mobile real-time Dr Broom launch completed in', (Date.now() - start) / 1000, 's')
  await page.screenshot({ path: 'artifacts/mobile-finale.jpg' })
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
