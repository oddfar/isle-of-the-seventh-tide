import { expedition } from './expedition.mjs'
import assert from 'node:assert/strict'
const t = await expedition('夜钓')
const { load, restore, waitMode, page, cmd, press, shot, wait, walk, save } = t
const phase = (name, timeout = 14000) =>
  page.waitForFunction((k) => window.preview.game.angling.flow.phase === k, name, { timeout })
const check = async (cause) => {
  const result = await page.evaluate(() => {
    const g = window.preview.game,
      q = g.angling.flow
    return {
      reason: q.miss,
      failed: q.failed,
      window: q.biteWindow,
      caught: Object.keys(g.data.memory.angling || {}).length,
      spot: g.angling.station,
      night: window.preview.island.night,
    }
  })
  console.log(result)
  assert.equal(result.reason, cause)
  assert.equal(result.caught, 0)
  assert(result.night > 0.7)
}
try {
  await load()
  await restore('tests/存档/随潮普通-25-原作通关.json')
  await waitMode('end')
  await cmd('stroll')
  await waitMode('play')
  await press('n')
  await cmd('hour-2')
  await cmd('climate-rain')
  await press('Escape')
  await waitMode('play')
  await walk('angleBay')
  await press('f')
  await waitMode('angling')
  await shot('01-岸边')
  await press('f')
  await phase('wait')
  await shot('02-雨中浮漂', 836)
  await phase('missed')
  await check('late')
  await shot('03-错过')
  await phase('ready')
  await press('f')
  await phase('bite')
  await page.keyboard.down('f')
  await phase('reel')
  await shot('04-绷紧', 1502)
  await phase('missed')
  await page.keyboard.up('f')
  await check('snap')
  await shot('05-断线')
  await phase('ready')
  await press('f')
  await phase('bite')
  await press('f')
  await phase('missed')
  await check('slack')
  await shot('06-松线')
  await phase('ready')
  await press('b')
  await page.mouse.move(667, 704)
  const box = await page.locator('#rod-grip').boundingBox()
  await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.52)
  await page.mouse.down()
  await wait(1018)
  await page.mouse.up()
  await phase('reel')
  await press('t')
  await press('t')
  await page.mouse.down()
  await shot('07-鱼影', 811)
  await phase('land')
  await page.mouse.up()
  await shot('08-夜钓', 1236)
  assert(await page.evaluate(() => window.preview.game.data.memory.angling.coral?.night))
  await press('c', 500)
  await press('j')
  await shot('09-夜钓标记', 650)
  await press('Escape')
  await press('f')
  await phase('ready')
  await press('Escape')
  await waitMode('play')
  await save('雨夜')
  await press('n')
  await cmd('end-walk')
  await waitMode('ask')
  await cmd('finish-walk')
  await waitMode('end')
  const s = await page.evaluate(() => JSON.parse(localStorage.getItem('seventh-tide.v1')))
  assert.equal(s.result, '12211221')
  assert(s.memory.angling.coral.night)
  assert.deepEqual(t.issues, [])
  console.log('三种失手都能继续，右手鼠标收线和夜钓记录通过')
} catch (e) {
  await shot('未通过', 80)
  await save('断点')
  throw e
} finally {
  await t.browser.close()
}
