import { chromium } from 'playwright'
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'

// 默认在实际镜视中切换八处地标。另传 MARKS 试拍候选坐标，不会写入主场景。
const personal = process.env.MARKS ? JSON.parse(process.env.MARKS) : undefined
const folder = path.resolve(import.meta.dirname, '../../临时/建筑')
await mkdir(folder, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome', headless: true })
const width = Number(process.env.VIEW_WIDTH || 368),
  height = Math.round((width * 9) / 16)
const page = await browser.newPage({ viewport: { width, height } })
page.on('pageerror', (e) => {
  console.error(e)
  process.exitCode = 1
})
try {
  await page.goto(process.env.PREVIEW_URL || 'http://127.0.0.1:5177/tools/buildings/skyway.html')
  await page.waitForFunction(() => window.render, null, { timeout: 10000 })
  const data = await page.evaluate(
    ({ marks, width, height, columns }) => {
      const { air, island, frame, draw, hud, landmarks } = window
      const sheet = document.createElement('canvas'),
        c = sheet.getContext('2d')
      const sites = ['mirror', 'shrineBell', 'stones', 'dock', 'scarf', 'overlook', 'grave', 'hatch']
      const count = marks?.length ?? landmarks.length
      const rows = Math.ceil(count / columns)
      sheet.width = columns * width
      sheet.height = rows * height
      c.font = 'bold 14px "PingFang SC",sans-serif'
      const log = []
      for (let i = 0; i < count; i++) {
        const u = (i % columns) * width,
          v = Math.floor(i / columns) * height
        draw({ p: [-2.32, 4.63], scope: marks ? 0 : i })
        if (marks) {
          const [name, x, z, h, fov, near] = marks[i]
          air.spot({ p: [x, z], h, name })
          if (fov) air.magnification = fov
          island.camera.near = near || 0.045
        }
        frame()
        const label = document.getElementById('landmark').textContent
        const title = marks ? marks[i][0] : label
        if (!marks && !label.startsWith(landmarks[i])) throw new Error('镜视目标错位 ' + landmarks[i] + ' → ' + label)
        if (air.observation.root.visible) throw new Error('第一人称取景受到栏杆遮挡')
        c.drawImage(island.renderer.domElement, u, v, width, height)
        c.fillStyle = '#061d2eb0'
        c.fillRect(u, v + height - 21, width, 21)
        c.fillStyle = '#f6d79e'
        c.fillText(title + '   ·   ' + island.camera.fov.toFixed(1) + '°', u + 5, v + height - 5)
        log.push([title, ...[air.pan, air.pitch, island.camera.fov].map((v) => Math.round(v * 100) / 100)])
        air.interact()
        frame()
        if (!marks && hud.chart.marker !== sites[i])
          throw new Error('标记地点错误 ' + label + ' → ' + hud.chart.marker)
        if (air.usingScope || !air.observation.root.visible) throw new Error('未恢复观测台')
      }
      return { image: sheet.toDataURL(), log }
    },
    { marks: personal, width, height, columns: Number(process.env.COLS || 4) }
  )
  await writeFile(
    path.join(folder, (process.env.NAME || '观测台八景') + '.png'),
    Buffer.from(data.image.split(',')[1], 'base64')
  )
  console.log(data.log)
} finally {
  await browser.close()
}
