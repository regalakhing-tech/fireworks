import { chromium } from 'playwright-core'
import { preview } from 'vite'
import assert from 'node:assert/strict'
const url = process.argv[2]
const server = url ? null : await preview({ preview: { port: 4323 } })
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage({
    hasTouch: true,
    isMobile: true,
    viewport: { width: 390, height: 844 },
  })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(url || server.resolvedUrls.local[0], { waitUntil: 'domcontentloaded' })
  const options = page.locator('.rocket-options button')
  await options.first().waitFor({ timeout: 70000 })
  const names = ['BBM', 'Klod Cod', 'Dr Broom', 'Sabay-Sabay']
  assert.deepEqual(await options.allTextContents(), names)
  const boxes = () =>
    options.evaluateAll((items) =>
      items.map((el) => {
        const { x, y, width, height } = el.getBoundingClientRect()
        return [x, y, width, height].map(Math.round)
      }),
    )
  for (const [width, height] of [
    [390, 844],
    [320, 568],
    [820, 390],
    [1440, 900],
    [960, 540],
    [720, 860],
    [568, 320],
  ]) {
    await page.setViewportSize({ width, height })
    await page.waitForTimeout(550)
    await page.screenshot({ path: 'artifacts/launch-' + width + '.jpg', quality: 90 })
    const before = await boxes()
    for (const [i, name] of names.entries()) {
      await options.nth(i).tap()
      await page.locator('.confirm span', { hasText: name }).waitFor({ timeout: 5000 })
      assert.equal(await options.nth(i).getAttribute('aria-pressed'), 'true')
      await page.waitForTimeout(250)
      assert.deepEqual(await boxes(), before)
      if (width === 390 && i === 3) await page.screenshot({ path: 'artifacts/launch-confirm.jpg' })
      assert.ok(
        await page.locator('.launcher button').evaluateAll((nodes) =>
          nodes.every((node) => {
            const { x, y, right, bottom } = node.getBoundingClientRect()
            return x >= 0 && right <= innerWidth + 1 && y >= 0 && bottom <= innerHeight + 1
          }),
        ),
      )
    }
    await page.getByRole('button', { name: 'Palitan' }).tap()
    console.log(width, 'selection and position passed')
  }
  await page.setViewportSize({ width: 390, height: 844 })
  for (const [i, name] of names.entries()) {
    await options.nth(i).tap()
    await page.locator('.confirm .primary').tap()
    await page.getByRole('button', { name: 'Return to selection' }).tap()
    console.log(name, 'launch passed')
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  server?.httpServer.close()
}
