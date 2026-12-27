/** 在真实浏览器的触摸设备上下文中长按蓄力，验证放生、图谱旋转、暂停和退出。 */
import { makeSession } from './session.mjs'
import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
const env = process.env
const width = Number(env.W || 390),
  height = Number(env.H || 844)
const dir = env.DIR || '临时/触控垂钓'
const t = await makeSession({
  url: env.ISLE_URL || 'http://127.0.0.1:4188/',
  width,
  height,
  touch: true,
  dpr: 1,
  dir,
})
const { page, context, load, shot, waitMode, wait } = t
const input = await context.newCDPSession(page)
const finger = (type, at) =>
  input.send('Input.dispatchTouchEvent', {
    type,
    touchPoints: at ? [{ ...at, radiusX: 2, radiusY: 2, force: 1, id: 0 }] : [],
  })
const tap = async (id, pause = 152) => {
  await page
    .locator('[data-cmd="' + id + '"]:visible')
    .first()
    .tap()
  await wait(pause)
}
const down = async () => {
  const at = await page.locator('#rod-grip').boundingBox()
  await finger('touchStart', { x: at.x + at.width / 2, y: at.y + at.height / 2 })
}
const record = async () =>
  page.evaluate(() => {
    const g = window.preview.game,
      c = g.angling,
      r = c.flow,
      cam = window.preview.camera
    const mesh = c.view?.fish?.root
    const v = mesh?.position.clone().project(cam)
    const box = document.querySelector('#fish-prize')?.getBoundingClientRect()
    const x = v?.x,
      y = v?.y
    const px = ((x + 1) * innerWidth) / 2,
      py = ((1 - y) * innerHeight) / 2
    return {
      stage: r.phase,
      held: r.hold,
      assist: r.assist,
      current: c.current,
      all: g.data.memory.angling,
      angle: c.pool?.yaw,
      charge: r.charge,
      turns: r.turns,
      time: r.age,
      center: v ? [px, py] : null,
      overlap: box && px > box.left && px < box.right && py > box.top && py < box.bottom,
    }
  })
const phase = (name) =>
  page.waitForFunction((k) => window.preview.game.angling.flow.phase === k, name, { timeout: 14500 })
try {
  const path = env.FROM || 'tests/存档/逐浪甲-星砂礁-已放生.json'
  const source = await readFile(path, 'utf8')
  await load()
  await page.evaluate((v) => localStorage.setItem('seventh-tide.v1', v), source)
  await page.reload()
  await t.ready()
  await tap('continue')
  await waitMode('play')
  await shot('01-岸边')
  await tap('interact')
  await waitMode('angling')
  await shot('02-准备', 771)
  await tap('angle-help')
  assert((await record()).assist)
  await down()
  await wait(992)
  await shot('03-蓄力', 66)
  assert((await record()).charge > 0.55)
  await finger('touchEnd')
  await phase('wait')
  await shot('04-试探', 825)
  await phase('reel')
  await down()
  await wait(702)
  await shot('05-收线', 53)
  await finger('touchEnd')
  const s = await record()
  assert(!s.held)
  await wait(417)
  assert.equal((await record()).turns, s.turns)
  await tap('angle-look')
  await shot('06-侧边', 413)
  await tap('angle-look')
  await shot('07-近看', 468)
  await down()
  await phase('land')
  await finger('touchEnd')
  await shot('08-鱼获', 1383)
  const got = await record()
  console.log('鱼获', got)
  assert(!got.overlap)
  assert(got.all[got.current])
  await tap('angle-photo', 621)
  await tap('angle-book')
  await shot('09-鱼谱')
  const box = await page.locator('#fish-rotate').boundingBox()
  const mid = { x: box.x + 0.25 * box.width, y: box.y + 0.5 * box.height }
  await finger('touchStart', mid)
  for (let i = 1; i <= 7; i++) await finger('touchMove', { x: mid.x + (box.width * 0.412 * i) / 7, y: mid.y })
  await finger('touchEnd')
  await shot('10-转动')
  assert(Math.abs((await record()).angle) > 0.31)
  await tap('angle-species-silver')
  await shot('11-另一条')
  await tap('angle-back')
  await page.locator('#rod-grip').tap()
  await shot('12-放生', 456)
  await phase('ready')
  await tap('angle-pause')
  await shot('13-暂停')
  await tap('angle-leave')
  await waitMode('play')
  assert(await page.evaluate(() => !window.preview.camera.view?.enabled))
  await shot('14-回到岛上')
  await tap('notes')
  await tap('fish-book')
  await page.waitForSelector('.fish-journal')
  await tap('angle-back')
  await waitMode('notes')
  assert.deepEqual(t.issues, [])
  console.log('触屏垂钓通过', width, height)
} catch (e) {
  await shot('未通过', 30)
  console.log('查看', await record().catch(() => ({})))
  throw e
} finally {
  await t.browser.close()
}
