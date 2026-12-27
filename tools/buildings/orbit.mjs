import { chromium } from 'playwright'
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'

const folder = path.resolve(import.meta.dirname, '../../临时/建筑')
await mkdir(folder, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome', headless: true })
const width = Number(process.env.VIEW_WIDTH || 304),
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
    ({ width, height }) => {
      const T = window
      const { air, island, frame, board } = window
      const tower = island.built.get('lighthouse').root
      const sight = air.observation.root
      const poses = [
        [0, 5.56],
        [0, 2.95],
        [-2.32, 4.63],
        [1.36, 5.22],
        [0, 7.19],
      ]
      const names = ['起飞点', '楼梯口', '铜镜后方', '图桌前', '跳板尖']
      const shots = [0, 45, 90, 135, 180, 225, 270, 315]
      const columns = 4
      const sheet = document.createElement('canvas'),
        c = sheet.getContext('2d')
      const rows = Math.ceil((poses.length * shots.length) / columns)
      sheet.width = columns * width
      sheet.height = rows * height
      c.font = 'bold 14px "PingFang SC",sans-serif'
      const log = []
      const ray = new T.Raycaster(),
        dir = new T.Vector3(),
        cam = island.camera
      const body = (root) => {
        const meshes = []
        root.traverseVisible((node) => {
          if (node.isMesh && !node.material.transparent) meshes.push(node)
        })
        return meshes
      }
      const lighthouse = body(tower),
        lookout = body(sight)
      const nearest = { d: 10000 }
      let reaches = 0,
        pierces = 0,
        blocks = 0,
        count = 0,
        n = 0
      for (const [i, p] of poses.entries()) {
        board(p)
        air.turnCamera(0, -9999)
        const lower = air.vertical
        air.turnCamera(0, 9999)
        const higher = air.vertical
        for (const pitch of [0.211, 0.542, 0.344, lower, higher]) {
          for (let angle = 0; angle < 360; angle += 5) {
            air.heading = (angle * Math.PI) / 180
            air.vertical = pitch
            air.frame(0)
            cam.getWorldDirection(dir)
            ray.set(cam.position, dir)
            ray.near = 0
            ray.far = 5.8
            const t = ray.intersectObjects(lighthouse, false)[0]
            const b = ray.intersectObjects(lookout, false)[0]
            if (t && t.distance < nearest.d) Object.assign(nearest, { d: t.distance, p, angle, pitch })
            const figure = cam.position.distanceTo(island.player.pos.clone().add(new T.Vector3(0, 1.13, 0)))
            if (t && t.distance < figure - 0.1) reaches++
            if (b && b.distance < figure - 0.1) {
              if (b.distance < 0.25) pierces++
              blocks++
              if (b.distance < 0.25)
                log.push([
                  names[i],
                  pitch,
                  angle,
                  +b.distance.toFixed(2),
                  ...b.point
                    .sub(tower.position)
                    .toArray()
                    .map((a) => +a.toFixed(2)),
                ])
            }
            count++
            if (pitch !== 0.211 || !shots.includes(angle)) continue
            const u = (n % columns) * width,
              v = Math.floor(n / columns) * height
            frame()
            c.drawImage(island.renderer.domElement, u, v, width, height)
            c.fillStyle = '#061d2eb0'
            c.fillRect(u, v + height - 21, width, 21)
            c.fillStyle = '#f6d79e'
            c.fillText(names[i] + '  ·  ' + angle + '°', u + 5, v + height - 5)
            n++
          }
        }
      }
      return { image: sheet.toDataURL(), log, nearest, checks: { count, reaches, pierces, blocks } }
    },
    { width, height }
  )
  await writeFile(path.join(folder, '塔上环视.png'), Buffer.from(data.image.split(',')[1], 'base64'))
  console.log(data.checks, data.nearest, JSON.stringify(data.log.slice(0, 30)))
  if (data.checks.reaches) process.exitCode = 1
} finally {
  await browser.close()
}
