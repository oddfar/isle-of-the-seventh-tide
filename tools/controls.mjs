/** 空白档验证走、跑、跳、转身、缩放与暂停。单独的墙体用例从固定房门前开始。 */
import assert from 'node:assert/strict'
import { makeSession } from './session.mjs'
const t = await makeSession({
  url: process.env.ISLE_URL || 'http://127.0.0.1:4188/',
  dir: process.env.DIR || '临时/操控',
  width: 1280,
  height: 720,
})
const { page, load, cmd, wait, press, shot, waitMode, advance } = t
const motion = () =>
  page.evaluate(() => {
    const { player, camera, rig, controls } = window.preview
    return {
      x: player.pos.x,
      y: player.pos.y,
      z: player.pos.z,
      ground: player.grounded,
      angle: rig.heading,
      speed: player.speed,
      shown: !rig.fadeBody,
      locked: controls.locked,
      cam: camera.position.toArray(),
      range: rig.range,
    }
  })
const hold = async (key, ms) => {
  await page.keyboard.down(key)
  await wait(ms)
  await page.keyboard.up(key)
}
try {
  await load()
  await cmd('new')
  await waitMode('talk')
  await advance()
  await waitMode('play')
  await shot('01-踏上海滩')
  const start = await motion()
  await page.mouse.click(640, 350)
  await page.keyboard.down('w')
  await page.waitForFunction(() => window.preview.player.pos.z < -1.32)
  const walk = await motion()
  assert.ok(walk.z < start.z - 0.85 && walk.speed > 2)
  await page.keyboard.down('Shift')
  await wait(181)
  const run = await motion()
  assert.ok(run.speed > walk.speed + 0.63)
  await press('Space', 0)
  await page.waitForFunction(() => !window.preview.player.grounded)
  await wait(173)
  const air = await motion()
  assert(!air.ground && air.y > run.y + 0.4)
  await shot('02-冲刺起跳', 0)
  await page.keyboard.up('Shift')
  await page.keyboard.up('w')
  await page.waitForFunction(() => window.preview.player.grounded)
  await shot('03-落地', 280)
  const land = await motion()
  assert.ok(land.ground)
  if (land.locked) await page.mouse.move(831, 424, { steps: 10 })
  else {
    await page.mouse.down({ button: 'right' })
    await page.mouse.move(831, 424, { steps: 10 })
    await page.mouse.up({ button: 'right' })
  }
  await wait(237)
  const orbit = await motion()
  assert.ok(Math.abs(orbit.angle - land.angle) > 0.11)
  await page.mouse.wheel(0, 200)
  await hold('ArrowLeft', 260)
  const zoom = await motion()
  assert.ok(zoom.range > orbit.range && Math.abs(zoom.angle - orbit.angle) > 0.09)
  await shot('04-旋转与缩放', 90)
  await press('p')
  await waitMode('pause')
  const stopped = await motion()
  await hold('w', 260)
  const still = await motion()
  assert.equal(stopped.z, still.z)
  assert.equal(stopped.x, still.x)
  assert.equal(still.locked, false)
  await cmd('resume')
  await waitMode('play')
  console.log('移动速度', walk.speed, run.speed, '起跳高度', air.y - run.y, '已捕获鼠标', land.locked)
  // 只为本例定位一次，后续由物理引擎和真实按键完成进出屋。
  await page.evaluate(() => {
    const { player, rig } = window.preview
    player.teleport([8.6 + Math.sin(-1.04) * 5.31, -19.5 + Math.cos(-1.04) * 5.31], 1.04)
    rig.center(1.04, 0.083, true)
  })
  await wait(270)
  await shot('05-门口', 0)
  await page.keyboard.down('w')
  await page.waitForFunction(() => window.preview.player.pos.x > 7.23)
  await shot('06-室内', 0)
  await wait(1780)
  const wall = await motion()
  await shot('07-墙体', 70)
  await page.keyboard.up('w')
  assert.ok(wall.x > 9 && wall.x < 11.2)
  await page.keyboard.down('s')
  await page.waitForFunction(() => window.preview.player.pos.x < 5.83)
  await page.keyboard.up('s')
  await shot('08-出门', 310)
  assert.ok((await motion()).x < 6)
  assert.deepEqual(t.issues, [])
} catch (e) {
  console.log('当前移动状态', await motion())
  await shot('中断', 0)
  throw e
} finally {
  await t.browser.close()
}
