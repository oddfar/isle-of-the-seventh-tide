import { chromium } from 'playwright'
import { mkdir } from 'node:fs/promises'
import path from 'node:path'

const args = process.argv.slice(2)
const [file = '临时/整合.png', query = '', extra = ''] = args
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--enable-gpu', '--disable-background-timer-throttling'],
})
try {
  const page = await browser.newPage({
    viewport: { width: Number(process.env.W || 1440), height: Number(process.env.H || 810) },
  })
  await mkdir(path.dirname(file), { recursive: true })
  page.on('console', (m) => {
    if (m.type() !== 'debug') console.log(m.type(), m.text().slice(0, 2600))
  })
  page.on('pageerror', (e) => console.log(e.message, e.stack))
  page.on('requestfailed', (r) => console.log('加载失败', r.url(), r.failure()))
  await page.goto((process.env.HOST || 'http://127.0.0.1:5177/') + query)
  await page.waitForFunction(() => window.preview, undefined, { timeout: 10000 }).catch(() => {})
  if (extra) await page.evaluate(extra)
  await page.waitForTimeout(500)
  console.log(
    await page.evaluate(() => [window.preview?.info, window.preview?.render?.getContext().getParameter(0x1f01)])
  )
  await page.screenshot({ path: file })
} finally {
  await browser.close()
}
