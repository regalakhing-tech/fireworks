// Rebuild the static atlas and globe surface from the bundled SVG and GeoJSON sources.
import { chromium } from 'playwright-core'
import { createServer } from 'vite'
import fs from 'node:fs'
const server = await createServer({ server: { port: 5186, hmr: false } })
await server.listen()
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage()
  page.setDefaultTimeout(120000)
  await page.route('**/textures-tool', (r) =>
    r.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Prepare textures</title>' }),
  )
  await page.goto(server.resolvedUrls.local[0] + 'textures-tool')
  const textures = await page.evaluate(async () => {
    const [{ iconAtlas }, { philippinesMap }, { languages }] = await Promise.all([
      import('/src/components/ProgrammingLogos.tsx'),
      import('/src/components/PhilippinesMap.ts'),
      import('/src/config/programmingLanguages.ts'),
      import('/node_modules/@fontsource-variable/outfit/index.css'),
    ])
    await document.fonts.load('700 28px "Outfit Variable"')
    const icons = await Promise.all(
      languages.map(async ([, name]) => {
        const image = new Image()
        image.src = '/logos/' + name + '.svg'
        await image.decode()
        return { image }
      }),
    )
    const archipelago = philippinesMap(await (await fetch('/maps/philippines.json')).text())
    return {
      technologies: iconAtlas(icons).image.toDataURL('image/webp', 0.85),
      archipelago: archipelago.image.toDataURL('image/webp', 0.97),
    }
  })
  for (const [id, uri] of Object.entries(textures)) {
    if (!uri.startsWith('data:image/webp;base64,')) throw Error('Unsupported texture format')
    const bytes = Buffer.from(uri.split(',')[1], 'base64')
    console.log(id, bytes.length)
    fs.writeFileSync('public/textures/' + id + '.webp', bytes)
  }
} finally {
  await browser.close()
  await server.close()
}
