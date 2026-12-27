import { expedition } from './expedition.mjs'
import assert from 'node:assert/strict'
const t = await expedition('游泳')
const { page, walk, shot, press, wait, waitMode, cmd, state, save } = t
const info = () =>
  page.evaluate(() => {
    const { player: p, island: w, game: g } = window.preview
    return {
      x: p.pos.x,
      z: p.pos.z,
      wet: p.wet,
      swimming: p.swimming,
      flight: g.skyway.active,
      safe: p.safe.toArray(),
      range: w.rig.realRange,
      draw: w.sky.water.uniforms.bath.value.z,
      hits: w.sky.water.uniforms.ripples.value.filter((v) => v.w > 0.0 && w.time - v.z < 2).length,
      speed: p.speed,
      swimTime: p.swimTime,
    }
  })
const enter = () => page.waitForFunction(() => window.preview.player.swimming, null, { timeout: 8500 })
const end = () => page.waitForFunction(() => !window.preview.player.wet && window.preview.player.grounded)
const held = async (keys, run) => {
  for (const k of keys) await page.keyboard.down(k)
  try {
    await run()
  } finally {
    for (const k of keys.reverse()) await page.keyboard.up(k)
  }
}
try {
  await t.start()
  await walk([0, 20])
  await shot('01-岸上')
  await held(['Shift', 'a'], async () => {
    await enter()
    await shot('02-入水', 150)
    await shot('03-划水', 620)
    const p = await info()
    console.log('实时泳速及涟漪', p)
    assert.ok(p.swimming && p.speed > 2.8 && p.hits >= 2 && p.draw === 1)
    await shot('04-回流', 2370)
  })
  const atSea = await info()
  assert.ok(atSea.x < -17.61 && atSea.x > -22.6 && atSea.swimming)
  await press('Space', 370)
  assert.ok((await info()).swimming && !(await info()).flight)
  await shot('05-踩水', 454)
  await press('t', 322)
  await held(['w'], async () => {
    await shot('06-回游', 890)
    await end()
  })
  await shot('07-踏浪')
  await walk([36.5, -6.86])
  await shot('08-湖边')
  await t.go([36.61, -15.86], true, 0.8)
  const lake = await info()
  console.log('湖中位置', lake)
  assert.ok(lake.swimming && lake.draw)
  await shot('09-湖上')
  await press('c')
  await waitMode('camera')
  assert.equal(await page.locator('[data-cmd="lens-pose"]').isVisible(), false)
  await shot('10-留影')
  await press('f', 980)
  await press('Escape')
  await waitMode('play')
  await press('f')
  await waitMode('play')
  assert.ok(!(await info()).wet)
  await shot('11-快速回岸')
  await t.go([36.6, -14.5], true, 0.81)
  assert.equal((await info()).swimming, true)
  await press('Escape')
  await waitMode('pause')
  await save('湖上')
  const last = await info()
  await page.reload()
  await t.ready()
  await cmd('continue')
  await waitMode('play')
  await shot('12-水中读档')
  const final = await info()
  assert.ok(!final.wet && !final.swimming && Math.hypot(final.x - last.safe[0], final.z - last.safe[2]) < 0.15)
  await t.go([36.61, -15.86], true, 0.8)
  await press('r')
  await waitMode('play')
  assert.ok(!(await info()).wet)
  await press('Space', 180)
  assert.ok(!(await page.evaluate(() => window.preview.player.grounded)))
  console.log('海泳、湖泳、回岸、举机、读档和重新跳起全部通过')
  assert.deepEqual(t.issues, [])
} catch (e) {
  console.log('进度', await state(), await info())
  await shot('停在这里')
  throw e
} finally {
  await t.browser.close()
}
