import { chromium, webkit } from 'playwright'
import { resolve } from 'node:path'
import { mkdir } from 'node:fs/promises'

await mkdir('临时/植物', { recursive: true })

const args = process.argv.slice(2)
const browser = process.env.WEBKIT_EXE
  ? await webkit.launch({ headless: true, executablePath: process.env.WEBKIT_EXE })
  : await chromium.launch({ channel: 'chrome', headless: true, args: ['--disable-background-timer-throttling'] })
const page = await browser.newPage({
  viewport: { width: Number(process.env.WIDTH ?? 1408), height: Number(process.env.HEIGHT ?? 792) },
  deviceScaleFactor: 1,
})
// 只在本地试景页忽略开发服务器的热更新，避免数百个视角比较中途切换代码版本。
await page.routeWebSocket(/^ws:\/\/127\.0\.0\.1:5177\//, () => {})
page.on('console', (m) => {
  if (m.type() !== 'debug') console.log(m.type(), m.text().slice(0, 1500))
  if (m.type() === 'error') process.exitCode = 1
})
page.on('pageerror', (err) => {
  console.error(err)
  process.exitCode = 1
})
page.on('requestfailed', (req) => console.error(req.url(), req.failure()))
try {
  await page.goto(
    'http://127.0.0.1:5177/tools/flora/' +
      (process.env.PREVIEW ? process.env.PREVIEW + '.html' : process.env.FRAME ? 'frame.html' : '') +
      '?' +
      (process.env.QUERY ?? '')
  )
  await page.waitForFunction(() => window.floraPreview, {}, { timeout: 20000 })
  const info = await page.evaluate(() => {
    const gl = document.querySelector('canvas').getContext('webgl2')
    const ext = gl.getExtension('WEBGL_debug_renderer_info')
    return {
      time: window.floraPreview.init,
      summary: window.floraPreview.summary,
      renderer: ext && gl.getParameter(ext.UNMASKED_RENDERER_WEBGL),
    }
  })
  console.log(info)
  const names = process.env.FRAME
    ? ['opening', 'bell', 'forest', 'lake', 'beach', 'opening:3:1']
    : ['opening', 'bell', 'bark', 'bottom', 'full', 'crown', 'flowers', 'patch', 'trees', 'forest']
  for (const src of args.length ? args : names) {
    if (src.startsWith('check:')) {
      const [, i] = src.split(':')
      console.log(await page.evaluate((i) => window.floraPreview.troubleshoot(+i), i))
      continue
    }
    if (src.startsWith('sweep')) {
      const [, count] = src.split(':')
      const result = await page.evaluate((n) => window.floraPreview.sweep(+n || 32), count)
      console.log(result)
      if (result.countWithChange > 0) process.exitCode = 1
      continue
    }
    if (src.startsWith('compare:')) {
      const [, name, phase] = src.split(':')
      const result = await page.evaluate(([n, t]) => window.floraPreview.compare(n, +t || 0), [name, phase])
      console.log(result)
      if (result.changed) process.exitCode = 1
      continue
    }
    if (src.startsWith('bench')) {
      const result = await page.evaluate(async (command) => {
        const [, name, n, shadows, only] = command.split(':')
        return await window.floraPreview.bench(name || 'opening', Number(n || 120), shadows !== '0', only === '1')
      }, src)
      console.log(result)
      continue
    }
    const [name, time, night, ring] = src.split(':')
    const result = await page.evaluate(
      ([n, t, d, r]) => window.floraPreview.view(n, +t || 2.2, +d || 0, +r || 0),
      [name, time, night, ring]
    )
    if (!process.env.STATS) delete result.meshCounts
    console.log(result)
    await page.screenshot({
      path: resolve('临时/植物/' + (process.env.PREFIX ?? '') + src.replaceAll(':', '-') + '.png'),
    })
  }
} finally {
  await browser.close()
}
