import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { chromium } from 'playwright'
import { pinPreview } from './pin-preview.mjs'

const root = path.resolve(import.meta.dirname, '../../临时/建筑', process.env.PREVIEW_DIR || '逐浪实测')
await mkdir(root, { recursive: true })
const low = !!process.env.LOW
const browser = await chromium.launch({ channel: 'chrome', headless: true })
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } })
  await pinPreview(page)
  page.on('pageerror', (e) => {
    console.error(e)
    process.exitCode = 1
  })
  await page.goto('http://127.0.0.1:5177/tools/buildings/angling.html' + (low ? '?low' : ''))
  await page.waitForFunction(() => window.island?.scene.getObjectByName('逐浪垂钓·三处钓场'))
  const results = await page.evaluate(async () => {
    const api = await import('/tools/buildings/verify-angling.ts')
    return api.verify(window.island)
  })
  let failed = 0
  const short = results.map((r) => {
    const a = r.道路.filter((p) => !p.到达 || p.入泳)
    const b = r.游泳.filter((p) => !p.曾入泳 || !p.往返 || !p.回岸)
    const y = r.机位
    const z = r.水域
    failed +=
      a.length +
      b.length +
      y.进入硬障碍 +
      y.岸上镜头 -
      y.无阻 +
      y.近漂.实景遮鱼 +
      y.近漂.实景遮漂 +
      y.近漂.相机硬碰 +
      z.竿区障碍 +
      z.抛投.越界 +
      z.抛投.碰撞 +
      z.收线.碰撞 +
      z.收线.越界
    if (r.原岩石直行 && !r.原岩石直行.一致) failed++
    return {
      id: r.id,
      水域: z,
      机位: y,
      总路线: r.道路.length,
      受阻: a.length,
      例: a.slice(0, 2),
      潮湿路线: r.道路.filter((p) => p.踩水).length,
      游泳: r.游泳.length,
      异常: b.length,
      记录: b.slice(0, 2),
      东岸原岩石复核: r.原岩石直行?.一致,
    }
  })
  console.log(JSON.stringify(short, null, 2))
  await writeFile(
    path.join(root, low ? '轻量航线.json' : '标准航线.json'),
    JSON.stringify({ short, results }, null, 2)
  )
  if (failed) process.exitCode = 1
} finally {
  await browser.close()
}
