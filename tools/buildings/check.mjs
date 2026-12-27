import { chromium } from 'playwright'
import { mkdir } from 'node:fs/promises'
import path from 'node:path'
import { pinPreview } from './pin-preview.mjs'

const folder = path.resolve(import.meta.dirname, '../../临时/建筑', process.env.PREVIEW_DIR || '')
await mkdir(folder, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome', headless: true })
try {
  const width = Number(process.env.VIEW_WIDTH || 1248)
  const page = await browser.newPage({
    viewport: { width, height: Number(process.env.VIEW_HEIGHT || Math.round((width * 9) / 16)) },
  })
  page.on('console', (m) => {
    if (m.type() !== 'debug') console.log(m.type(), m.text())
    if (m.type() === 'error') process.exitCode = 1
  })
  page.on('pageerror', (e) => {
    console.error(e)
    process.exitCode = 1
  })
  await pinPreview(page)
  await page.goto(process.env.PREVIEW_URL || 'http://127.0.0.1:5177/tools/buildings/')
  await page.waitForFunction(() => window.render, null, { timeout: 16000 })
  const names = process.argv.length > 2 ? process.argv.slice(2) : await page.evaluate(() => Object.keys(window.poses))
  for (const name of names) {
    const stats = await page.evaluate((n) => window.render(n), name)
    if (!Array.isArray(stats) || !(stats[0] > 0) || !(stats[1] > 0)) throw new Error(name + ' 未提交三角形')
    if (await page.locator('vite-error-overlay').count()) throw new Error('开发服务装入脚本失败，请检查页面报错')
    const gl = await page.evaluate(() => {
      const renderer = window.island?.renderer ?? window.renderer ?? window.room?.renderer
      const context = renderer?.getContext?.() ?? document.querySelector('canvas')?.getContext('webgl2')
      if (!context || context.isContextLost()) throw new Error('图形上下文未创建或已经丢失')
      return context.getError()
    })
    if (gl) throw new Error('绘制 ' + name + ' 时图形接口异常，状态码 ' + gl)
    const file = path.join(folder, name + '.png')
    await page.screenshot({ path: file })
    console.log(name, ...stats)
  }
} finally {
  await browser.close()
}
