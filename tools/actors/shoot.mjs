import { chromium } from 'playwright'
import { pinPreview } from '../buildings/pin-preview.mjs'
import { mkdir } from 'node:fs/promises'
import path from 'node:path'

const { query = '', frames = [{}], width = 768, height = 920 } = JSON.parse(process.argv[2] ?? '{}')
const out = path.resolve('临时/人物')
await mkdir(out, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome', headless: true })
try {
  const page = await browser.newPage({ viewport: { width, height } })
  await pinPreview(page)
  page.on('console', (m) => {
    if (['error', 'warning'].includes(m.type())) console.log(m.text().slice(0, 2000))
  })
  page.on('pageerror', (m) => console.log(m.message))
  await page.goto('http://127.0.0.1:5177/tools/actors/?' + query)
  await page.waitForFunction(() => window.ready, undefined, { timeout: 10000 })
  for (const [i, p] of frames.entries()) {
    const info = await page.evaluate((p) => window.frame(p), p)
    console.log(JSON.stringify({ i, ...info }))
    if (!p.skip) await page.screenshot({ path: path.join(out, (p.name || '图' + i) + '.png') })
  }
} finally {
  await browser.close()
}
