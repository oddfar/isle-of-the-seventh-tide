import path from 'node:path'
import { mkdir, writeFile } from 'node:fs/promises'
import { chromium } from 'playwright'
import { pinPreview } from './pin-preview.mjs'

const env = process.env
const root = path.resolve(import.meta.dirname, '../../临时/建筑', env.PREVIEW_DIR || '逐浪实钓')
await mkdir(root, { recursive: true })
const width = Number(env.VIEW_WIDTH || 1024)
const height = Number(env.VIEW_HEIGHT || Math.round((width * 9) / 16))
const browser = await chromium.launch({ channel: 'chrome', headless: true })
const page = await browser.newPage({ viewport: { width, height }, hasTouch: width < height })
try {
  await pinPreview(page)
  page.on('pageerror', (e) => {
    console.error(e)
    process.exitCode = 1
  })
  page.on('console', (m) => {
    if (m.type() === 'error') console.log(m.text())
  })
  await page.goto('http://127.0.0.1:5177/tools/buildings/angling.html' + (env.LOW ? '?low' : ''))
  await page.waitForFunction(() => window.island?.scene.getObjectByName('逐浪垂钓·三处钓场'))
  await page.evaluate(async (low) => {
    const { mount } = await import('/tools/buildings/angler-shot.ts')
    window.playRod = mount(window.island, low)
  }, !!env.LOW)
  const cams = env.CAM ? JSON.parse(env.CAM) : undefined
  const points = [
    ['ready', 0.08, '持'],
    ['ready', 0.435, '蓄'],
    ['cast', 0.08, '扬'],
    ['cast', 0.43, '抛'],
    ['wait', 0.856, '待'],
    ['bite', 0.115, '咬'],
    ['hook', 0.13, '提'],
    ['reel', 0.516, '拨'],
    ['reel', 2.129, '收'],
    ['land', 1.31, '获'],
    ['release', 0.49, '放'],
  ]
  const cases = process.argv.slice(2)
  if (!cases.length) cases.push('bay', 'lake', 'east')
  const screens = env.SIZES?.split(',') ?? [width + 'x' + height]
  for (const screen of screens) {
    const [width, height] = screen.split('x').map(Number)
    const folder = env.SIZES ? path.join(root, screen) : root
    await mkdir(folder, { recursive: true })
    await page.setViewportSize({ width, height })
    await page.evaluate(() => window.island.resize())
    console.log(screen)
    for (const name of cases) {
      const [, id, mode = 'auto', suffix] = name.match(/(bay|lake|east)(auto|wide|near)?(.*)/)
      const job = {
        id,
        mode,
        stable: !!env.STABLE,
        seed: Number(env.SEED || 0.593),
        night: !!env.NIGHT,
        hud: !env.CLEAN,
        charge: Number(env.CHARGE || 0.736),
        fps: Number(env.FPS || 14),
        inspect: cams,
        prize: env.PRIZE ? JSON.parse(env.PRIZE) : undefined,
        raise: Number(env.RAISE || 0),
      }
      await page.evaluate((job) => {
        window.run = window.playRod(job)
      }, job)
      for (const [phase, at, n] of points) {
        if (suffix && !suffix.includes(n)) continue
        if (n === '蓄' && job.charge < 0.5) continue
        const s = await page.evaluate(([phase, at]) => window.run.until(phase, at), [phase, at])
        if (s.gl !== 0 || (await page.locator('vite-error-overlay').count())) throw new Error('浏览器绘制异常')
        if (n === '持' || n === '获') await page.waitForTimeout(454)
        if (n === '获') console.log('获鱼边界', await page.evaluate(() => window.run.read().prize))
        await page.screenshot({ path: path.join(folder, id + '-' + mode + '-' + n + '.png') })
      }
      const rows = await page.evaluate(() => window.run.timeline)
      const extrema = (fn) => [Math.min(...rows.map(fn)), Math.max(...rows.map(fn))]
      console.log(
        id,
        mode,
        rows.length,
        '竿尖侧向',
        extrema((r) => r.tip[1]),
        '高',
        extrema((r) => r.tip[2]),
        '镜头通行',
        extrema((r) => r.eyeLimit)
      )
      await writeFile(path.join(folder, id + '-' + mode + '.json'), JSON.stringify({ job, width, height, rows }))
    }
  }
} finally {
  await browser.close()
}
