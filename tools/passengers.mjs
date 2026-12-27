import { expedition } from './expedition.mjs'
import assert from 'node:assert/strict'
const t = await expedition('栈桥风车')
const { load, press, visit, shot, page, advance, waitMode } = t
try {
  await load()
  await t.cmd('new')
  await advance()
  await waitMode('play')
  await visit('coconut')
  await t.walk('dock')
  await shot('01-踏上栈桥', 360)
  await press('f')
  await waitMode('talk')
  await shot('02-三十七张票', 1203)
  assert.equal(await page.evaluate(() => window.preview.game.cine.drama.queue?.count), 37)
  await press('f')
  await press('f')
  await shot('03-排队', 814)
  await advance()
  await waitMode('play')
  assert.equal(await page.evaluate(() => window.preview.sky.water.uniforms.quay.value.x), 0)
  await t.walk('overlook')
  await shot('04-磨坊', 230)
  await press('f')
  await waitMode('talk')
  await shot('05-七圈', 1090)
  assert.ok(await page.evaluate(() => window.preview.island.millStopped))
  await press('f')
  await press('f')
  await shot('06-纸燕', 1275)
  await advance()
  await waitMode('play')
  const s = await page.evaluate(() => ({
    stop: window.preview.island.millStopped,
    visited: window.preview.game.data.memory.inspected,
  }))
  assert.equal(s.stop, false)
  assert.ok(s.visited.includes('dock') && s.visited.includes('overlook'))
  assert.deepEqual(t.issues, [])
} catch (e) {
  await shot('未通过', 80)
  throw e
} finally {
  await t.browser.close()
}
