import { chromium } from 'playwright-core'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import { createServer } from 'vite'
fs.mkdirSync('artifacts', { recursive: true })
const server = await createServer({ server: { port: 5181 } })
await server.listen()
const browser = await chromium.launch({
  channel: 'chrome',
  args: [
    '--enable-unsafe-swiftshader',
    '--ignore-gpu-blocklist',
    '--autoplay-policy=no-user-gesture-required',
  ],
})
const errors = []
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } })
  page.on('pageerror', (e) => {
    errors.push(e)
    console.warn(e)
  })
  page.on('console', (m) => {
    if (m.type() === 'warning') console.log(m.text().slice(0, 240))
    if (m.type() === 'error') {
      errors.push(m.text())
      console.log(m.text().slice(0, 1900))
    }
  })
  page.on('response', (r) => {
    if (r.status() >= 400) console.log(r.url(), r.status())
  })
  page.setDefaultTimeout(90000)
  await page.goto(server.resolvedUrls.local[0], { waitUntil: 'domcontentloaded' })
  const wait = () =>
    page.evaluate(
      () =>
        new Promise((res) =>
          requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(() => res(1)))),
        ),
    )
  const snap = async (name) => {
    await wait()
    await page.screenshot({ path: 'artifacts/' + name + '.jpg', quality: 90 })
    console.log(name)
  }
  const button = (name) => page.getByRole('button', { name, exact: true })
  const seek = async (time) => {
    await page.evaluate((t) => {
      window.timeline.pause().seek(t, false)
    }, time)
  }
  const track = async () => {
    await page.evaluate(async () => {
      const { current } = await import('/src/animations/masterTimeline.ts')
      window.timeline = current
      window.timeline.pause()
    })
  }
  console.log('Waiting for street')
  await page.waitForSelector('.tracker', { timeout: 90000 })
  console.log('Street rendered')
  await button('Mute').click()
  await button('Unmute').click()
  await snap('home')
  await button('Firework photos').click()
  const photos = page.getByRole('dialog').locator('img')
  assert.equal(await photos.count(), 2)
  await photos.evaluateAll((images) => Promise.all(images.map((img) => img.decode())))
  await button('Close photos').click()
  await button('Sinturon ni Dario').click()
  await page.waitForTimeout(985)
  await snap('sinturon')
  await button('Fountain by Tibo').click()
  await page.waitForTimeout(1140)
  await snap('fountain')
  await button('Sabay-Sabay').click()
  await page.getByText('SINDIHAN NA!', { exact: false }).click()
  await button('Return to selection').click()
  for (let i = 0; i < 4; i++) {
    if (i < 3) {
      await page.mouse.click(286 + i * 194, 304)
      await page.getByText('SINDIHAN NA!', { exact: false }).waitFor({ timeout: 15000 })
      if (i === 0) {
        await button('Palitan').click()
        await page.keyboard.press('1')
        await snap('bbm')
      }
      await page.getByText('SINDIHAN NA!', { exact: false }).click()
    } else await page.getByText('SABAY-SABAY NA!', { exact: false }).click()
    await track()
    const times =
      i === 0
        ? [
            2.5, 4.59, 5.8, 6.16, 7.3, 8.56, 9.44, 10.72, 12.1, 14.82, 17.28, 19.88, 21.32, 22.51, 24.1,
            27.84, 31.08, 35.96,
          ]
        : [6.1, 7.2, 8.3, 9.5, 12.67, 18, 22.62, 24.05, 30.73, 36]
    for (const t of times) {
      await seek(t)
      if (t >= 6 && t < 9)
        assert.equal(await page.locator('.number').innerText(), String(9 - Math.floor(t)))
      if (!i || [22.62, 24.05, 30.73].includes(t) || (i === 3 && t === 12.67))
        await snap('test-' + i + '-' + t)
      else await wait()
    }
    await seek(37.4)
    await button('PUMILI NG IBA').waitFor()
    await snap('end' + i)
    if (i === 0) {
      await page.getByText('PAPUTOK ULIT!', { exact: false }).click()
      await button('Pause').click()
      await button('Resume').first().click()
      await button('Return to selection').click()
    } else if (i !== 2) await button('PUMILI NG IBA').click()
    assert.equal(
      await page.evaluate(() => JSON.parse(sessionStorage.getItem('launched26')).length),
      Math.min(i + 1, 3),
    )
  }
  await page.setViewportSize({ width: 390, height: 844 })
  await snap('phone')
  await page.mouse.click(198, 446)
  await page.getByText('SINDIHAN NA!', { exact: false }).click()
  await track()
  for (const t of [8.65, 14.72, 18.3, 24.15, 31.2, 37.4]) {
    await seek(t)
    await snap('phone-' + t)
  }
  assert.deepEqual(errors, [])
  console.log('All playthroughs passed')
} finally {
  await browser.close()
  await server.close()
}
