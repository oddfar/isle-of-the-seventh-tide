import { chromium, webkit } from 'playwright'
import { mkdir, writeFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import path from 'node:path'
import { pinPreview } from './pin-preview.mjs'

const useWebKit = process.env.WEBKIT === '1'
const folder = path.resolve(import.meta.dirname, '../../临时/建筑', process.env.PREVIEW_DIR || '归乡性能')
await mkdir(folder, { recursive: true })
const local = path.join(process.env.HOME ?? '', 'Library/Caches/ms-playwright/webkit-2395/pw_run.sh')
const binary =
  process.env.WEBKIT_BIN ?? (!existsSync(webkit.executablePath()) && existsSync(local) ? local : undefined)
const browser = useWebKit
  ? await webkit.launch({ headless: true, executablePath: binary })
  : await chromium.launch({ channel: 'chrome', headless: true })
const result = []
const modes = process.env.LOW === '1' ? [true] : process.env.LOW === '0' ? [false] : [false, true]
try {
  for (const low of modes) {
    const width = Number(process.env.VIEW_WIDTH || (low ? 896 : 1280))
    const height = Number(process.env.VIEW_HEIGHT || Math.round((width * 9) / 16))
    const page = await browser.newPage({ viewport: { width, height } })
    await pinPreview(page)
    page.on('pageerror', (e) => {
      console.error(e)
      process.exitCode = 1
    })
    page.on('console', (m) => {
      if (m.type() === 'error') {
        console.error(m.text())
        process.exitCode = 1
      }
    })
    const link = 'http://127.0.0.1:5177/tools/buildings/afterstation.html' + (low ? '?low' : '')
    await page.goto(link)
    await page.waitForFunction(() => window.render)
    if (await page.locator('vite-error-overlay').count()) throw new Error('开发服务装入脚本失败，请检查页面报错')
    const budget = await page.evaluate(() => {
      const sample = window.cost(240),
        times = []
      for (let j = 0; j < 5; j++) times.push(window.cost(720).elapsed)
      times.sort((a, b) => a - b)
      return { ...sample, elapsed: times[2] }
    })
    const shots =
      process.argv.length > 2
        ? process.argv.slice(2)
        : ['初见', '茶香近', '田野', '侧颜停靠', '窗边出站', '车前途中', '侧颜夜色', '车尾到站']
    const rows = []
    for (const name of shots) {
      const samples = Number(process.env.FRAMES || 24)
      const stats = await page.evaluate(
        async ({ name, samples }) => {
          const { room, render } = window
          const shot = render(name)
          const { renderer, station, scene, camera } = room
          const gl = renderer.getContext()
          // 构图固定，只重复绘制同一机位，以减少其它程序占用和帧调度差异的影响。
          const redraw = () => renderer.render(scene, camera)
          redraw()
          gl.finish()
          const durations = []
          for (let j = 0; j < samples; j++) {
            const start = performance.now()
            redraw()
            gl.finish()
            durations.push(performance.now() - start)
          }
          durations.sort((a, b) => a - b)
          // 单独测量建筑及列车批次，不把角色、田野远景、天空和阴影重复算作车站本身。
          const hide = scene.children.filter(
            (n) => n.visible && n !== station.root && (n.isGroup || n.isMesh || n.isPoints || n.isSprite)
          )
          const shadows = renderer.shadowMap.enabled
          const auto = renderer.shadowMap.autoUpdate
          renderer.shadowMap.autoUpdate = false
          hide.forEach((n) => (n.visible = false))
          redraw()
          const isolated = { draws: renderer.info.render.calls, triangles: renderer.info.render.triangles }
          hide.forEach((n) => (n.visible = true))
          renderer.shadowMap.autoUpdate = auto
          redraw()
          if (gl.getError() !== gl.NO_ERROR) throw new Error('绘制异常 ' + name)
          return {
            name,
            draws: shot[0],
            triangles: shot[1],
            isolated,
            shadows,
            p50: durations[Math.floor(samples * 0.5)],
            p90: durations[Math.floor(samples * 0.9)],
          }
        },
        { name, samples }
      )
      rows.push(stats)
      console.log(
        low ? '轻量' : '完整',
        name,
        stats.draws,
        stats.triangles,
        '车站',
        stats.isolated.draws,
        stats.isolated.triangles
      )
    }
    const engine = useWebKit ? 'WebKit' : 'Chrome'
    const report = { engine, low, width, height, rows, budget }
    result.push(report)
    console.log(
      engine,
      low ? '轻量' : '完整',
      '初始化毫秒',
      budget.init.toFixed(2),
      '每帧更新毫秒',
      budget.elapsed.toFixed(4)
    )
    await page.close()
  }
  await writeFile(path.join(folder, (useWebKit ? 'WebKit' : 'Chrome') + '性能.json'), JSON.stringify(result, null, 2))
} finally {
  await browser.close()
}
