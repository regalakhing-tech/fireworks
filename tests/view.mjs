import { chromium } from 'playwright-core'
import fs from 'node:fs'
fs.mkdirSync('artifacts', { recursive: true })
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
})
try {
  const page = await browser.newPage({ viewport: { width: 1365, height: 768 } })
  page.on('console', (m) => {
    if (m.type() !== 'debug') console.log(m.text().slice(0, 1400))
  })
  page.on('pageerror', (e) => console.log(e))
  await page.goto('http://localhost:5173')
  await page.waitForSelector('.tracker', { timeout: 22000 })
  await page.waitForTimeout(1800)
  await page.screenshot({ path: 'artifacts/initial.jpg', quality: 92 })
  await page.mouse.click(404, 414)
  await page.waitForTimeout(1300)
  await page.screenshot({ path: 'artifacts/selected.jpg', quality: 90 })
  await page.keyboard.press('Escape')
  await page.setViewportSize({ width: 390, height: 844 })
  await page.waitForTimeout(1300)
  await page.screenshot({ path: 'artifacts/narrow.jpg', quality: 90 })
} finally {
  await browser.close()
}
