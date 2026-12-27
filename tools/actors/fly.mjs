/** 用实际海岛的天空、相机和飞行参数复查纸鸢。只用独立的临时浏览器上下文。 */
import { chromium } from 'playwright'
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'

const samples = [
  { name: '展翼', x: 23.97, z: -37.44, y: 22.55, yaw: 3.134, seconds: 1.518 },
  { name: '掠湖', x: 26.38, z: -28.05, y: 21.54, yaw: 2.516, seconds: 2.567, bank: -0.376 },
  { name: '翼尖', x: 64.29, z: -7.58, y: 19.41, yaw: 2.264, seconds: 7.53, bank: 0.904, pitch: 0.71 },
  { name: '转向', x: 71.68, z: 16.94, y: 17.68, yaw: -2.867, seconds: 10.27, bank: 0.92 },
  { name: '气流', x: 4.28, z: 3.89, y: 11.03, yaw: -0.684, seconds: 18.6, vertical: 0.72 },
  { name: '收束', x: 3.57, z: 2.91, y: 10.24, yaw: -0.684, seconds: 19.4, vertical: -5.11, speed: 5.54, open: 0 },
  { name: '夜航', x: 46.46, z: 32.36, y: 15.14, yaw: -1.62, seconds: 13.43, bank: 0.72, night: 0.99 },
]
const { width = 1200, height = 675, list = samples } = JSON.parse(process.argv[2] || '{}')
const out = path.resolve('临时/人物')
await mkdir(out, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome', headless: true })
try {
  const page = await browser.newPage({ viewport: { width, height } })
  page.on('console', (m) => {
    if (['error', 'warning'].includes(m.type)) console.log(m.text().slice(0, 2000))
  })
  page.on('pageerror', (m) => console.log(m.message))
  await page.goto('http://127.0.0.1:5177/')
  await page.waitForFunction(() => window.preview, undefined, { timeout: 15000 })
  const frames = await page.evaluate((list) => {
    const { game, island, hero, render } = window.preview
    const saved = game.data.run.flight
    const pictures = []
    try {
      for (const {
        name,
        x,
        y,
        z,
        yaw,
        seconds,
        bank = 0,
        speed = 9.54,
        vertical = -1.24,
        open = 1,
        pitch = 0.43,
        night = 0.02,
        orbit = 0,
        dist = 5.38,
        gate = 0,
        charge = 0,
      } of list) {
        const flight = {
          x,
          y,
          z,
          yaw,
          bank,
          speed,
          vertical,
          seconds,
          open,
          charge,
          gate,
          deck: false,
          fold: open < 0.5,
          fromLand: false,
        }
        game.data.run.flight = flight
        island.sync(game.data)
        game.skyway.sync(game.data, game.hud, game.options)
        game.skyway.vertical = pitch
        game.skyway.length = dist
        game.skyway.orbit = orbit
        island.phase = night
        island.time = seconds + 3.46
        hero.root.position.set(x, y, z)
        hero.root.rotation.y = -yaw
        for (let i = 0; i < 32; ++i) {
          hero.update({
            dt: 1 / 45,
            time: island.time - (32 - i) / 45,
            speed,
            turn: bank,
            airborne: true,
            vy: vertical,
            action: 'glide',
            actionTime: seconds,
            glide: { bank, open, lift: game.skyway.glider.rising, dive: game.skyway.glider.descending },
            night,
          })
        }
        island.update(1 / 45, true)
        pictures.push({ name, data: render.domElement.toDataURL('image/png').split(',')[1] })
      }
    } finally {
      game.data.run.flight = saved
      game.skyway.reset()
    }
    return pictures
  }, list)
  for (const { name, data } of frames)
    await writeFile(path.join(out, '试飞-' + name + '.png'), Buffer.from(data, 'base64'))
} finally {
  await browser.close()
}
