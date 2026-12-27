import { makeSession } from '../session.mjs'
import assert from 'node:assert/strict'

// 临时浏览器上下文只预置“灯塔点亮且站在老周面前”。之后用游戏原有的移动与交互键。
const W = Number(process.env.W || 1248),
  H = Number(process.env.H || Math.round((W * 9) / 16))
const app = await makeSession({
  url: process.env.ISLE_URL || 'http://127.0.0.1:5177/',
  width: W,
  height: H,
  dir: process.env.DIR || '临时/建筑/试航',
})
const { page, wait, waitMode, shot, press, advance, choose } = app
const aboard = () =>
  page.evaluate(() => {
    const { game, hero } = window.preview
    const h = game.sailing.helm,
      boat = game.sailing.boat
    const seat = boat.root.localToWorld(boat.seat.clone())
    return {
      active: game.sailing.active,
      action: game.world.directorPose?.action,
      distance: seat.distanceTo(hero.root.position),
      near: game.sailing.interaction,
      target: game.sailing.target?.id,
      notes: game.data.memory.once.filter((s) => s.startsWith('sea-')),
      hit: h?.hits,
    }
  })
async function travel(id) {
  await press('t')
  await page.keyboard.down('w')
  try {
    await wait(675)
    await shot('乘风', 0)
    await page.waitForFunction((t) => window.preview.game.sailing.interaction === t, id, { timeout: 12500 })
  } finally {
    await page.keyboard.up('w')
  }
}
try {
  await app.load()
  await page.evaluate(() => {
    const { game } = window.preview
    game.options.muted = true
    game.configure()
    const s = game.data
    s.run.stage = 'gift'
    s.memory.clues.push('lamp')
    Object.assign(s.run.anchor, { x: 72.88, z: 10.557, heading: 0.1, facing: 0.1, pitch: 0.22, range: 4.26 })
    game.restore()
  })
  await waitMode('play')
  await wait(182)
  await press('f')
  await waitMode('talk')
  await advance()
  await waitMode('play')
  assert.ok(await page.evaluate(() => window.preview.game.data.memory.clues.includes('patch')), '未取得老周的钥匙')
  await app.go([78.37, 10.241], true, 0.43, 5000)
  await app.go([81.12, 3.864], true, 0.34, 5000)
  await app.go([84.11, 3.8], false, 0.33, 4000)
  await app.go([86.62, 3.8], false, 0.35, 4000)
  await page.evaluate(() => window.preview.rig.center(Math.PI / 2, 0.166, true))
  await shot('东埠', 327)
  await press('f')
  await waitMode('talk')
  await advance()
  await shot('解缆', 345)
  await choose(1)
  await waitMode('play')
  await shot('出海', 711)
  const pose = await aboard()
  assert.equal(pose.active, true)
  assert.equal(pose.action, 'helm')
  assert.ok(pose.distance < 1e-5, '角色根节点没有跟随座板')
  await travel('seaEast')
  await press('f')
  await waitMode('talk')
  await advance()
  await shot('听灯', 560)
  await choose(1)
  await waitMode('play')
  await shot('点灯', 530)
  const mark = await aboard()
  assert.ok(mark.notes.includes('sea-east'), '东灯没有点亮')
  assert.equal(mark.hit, 0)
  await press('m')
  await waitMode('map')
  await shot('舵图', 248)
  await press('m')
  await waitMode('play')
  await press('r')
  await waitMode('talk')
  await advance()
  await choose(1)
  await waitMode('play')
  await shot('靠港', 421)
  assert.equal((await aboard()).active, false)
  assert.equal(app.issues.length, 0)
  console.log('访渔摊、沿栈桥登船、操舵、点东灯和返航均通过')
} catch (e) {
  await shot('航行异常', 0).catch(() => undefined)
  console.log(await aboard().catch(() => undefined))
  throw e
} finally {
  await app.browser.close()
}
