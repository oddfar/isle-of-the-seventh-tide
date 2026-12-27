import { expedition } from './expedition.mjs'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
const t = await expedition('潮后散步')
const { load, restore, page, press, cmd, wait, walk, shot, save, waitMode, advance } = t
const file = process.env.FROM || 'tests/存档/引路主线-25-原作通关.json'
const before = JSON.parse(await readFile(file, 'utf8'))
const now = async () => page.evaluate(() => JSON.parse(localStorage.getItem('seventh-tide.v1')))
const check = async (label) => {
  await waitMode('play')
  await shot(label, 475)
}
const clock = async () => {
  await press('n')
  await waitMode('clock')
}
async function jump(k) {
  await clock()
  await cmd('vista-' + k)
  await waitMode('play')
}
try {
  await load()
  await restore(file)
  await waitMode('end')
  await shot('01-离岛之后', 810)
  await cmd('stroll')
  await check('02-潮后')
  assert.equal((await now()).run.stage, 'roam')
  await clock()
  await shot('03-潮汐钟')
  await cmd('hour-1')
  await shot('04-薄暮', 888)
  await cmd('climate-rain')
  await shot('05-太阳雨', 980)
  await press('Escape')
  await check('06-薄暮阵雨')
  await press('h')
  await shot('07-雨中风铃坡', 1060)
  await press('h')
  await clock()
  await cmd('hour-2')
  await cmd('climate-mist')
  await wait(1058)
  await press('Escape')
  await check('08-夜雾')
  await page.reload()
  await t.ready()
  await cmd('continue')
  await check('09-雾中重逢')
  const s = await now()
  assert.equal(s.stroll.time, 0)
  assert.equal(s.stroll.climate, 'mist')
  assert.deepEqual(s.history, before.history)
  assert.deepEqual(s.stroll.origin, before.run)
  await clock()
  await cmd('hour-0')
  await cmd('climate-clear')
  const bar = page.locator('#hour-slider')
  const r = await bar.boundingBox()
  await page.mouse.click(r.x + 0.654 * r.width, r.y + 10)
  await wait(443)
  const hour = (await now()).stroll.time
  assert.ok(hour > 14 && hour < 17)
  await cmd('flow')
  await press('Escape')
  await wait(2450)
  await clock()
  assert.ok((await now()).stroll.time > hour)
  await cmd('flow')
  await cmd('hour-0')
  await cmd('vista-0')
  await waitMode('play')
  if (!process.env.BRIEF) {
    for (let i = 0; i < 8; i++) {
      if (i) await jump(i)
      await press('h')
      await shot('10-' + i + '-移步', 674)
      const result = await page.evaluate(() => {
        const { player, island, game } = window.preview
        const { x, y, z } = player.pos
        return {
          onGround: player.grounded,
          wet: player.wet,
          collides: island.collision.inside(x, y + 0.76, z, 0.27, true),
          pos: [x, y, z],
          target: game.data.run.anchor,
        }
      })
      console.log('移步复核', i, JSON.stringify(result))
      assert.ok(result.onGround && !result.wet && !result.collides)
      await press('h')
    }
    await jump(0)
    await clock()
    await cmd('climate-rain')
    await press('Escape')
    await waitMode('play')
    await walk('indoor', { turn: true })
    await shot('11-屋檐下', 1226)
    const cover = await page.evaluate(() => window.preview.island.weather.cover)
    console.log('遮雨', cover)
    assert.ok(cover > 0.56)
    await press('f')
    await waitMode('talk')
    await shot('12-婆婆')
    await advance()
    await t.choose(1)
    await waitMode('play')
    await walk('cape')
    await press('f')
    await advance()
    await waitMode('play')
    assert.ok((await now()).memory.clues.includes('coat'))
    await save('带走线索')
    await jump(6)
    await press('p')
    await waitMode('pause')
    await shot('13-暂停')
    await cmd('clock')
    await waitMode('clock')
    await shot('14-钟面')
    await press('Escape')
    await waitMode('pause')
    await press('Escape')
    await waitMode('play')
  }
  await clock()
  await cmd('end-walk')
  await cmd('back')
  await waitMode('clock')
  await cmd('end-walk')
  await cmd('finish-walk')
  await waitMode('end', 14000)
  await shot('15-返回结局', 830)
  const last = await now()
  assert.equal(last.stroll, undefined)
  assert.deepEqual(last.run, before.run)
  assert.equal(last.result, before.result)
  assert.deepEqual(last.history, before.history)
  assert.equal(last.memory.tides, before.memory.tides)
  if (!process.env.BRIEF) assert.ok(last.memory.clues.includes('coat'))
  assert.deepEqual(t.issues, [])
  console.log('潮后散步通过', last.result, last.history.length)
} catch (e) {
  await shot('未通过', 80)
  console.log('现场', await t.state(), await page.evaluate(() => window.preview.game.data.stroll))
  throw e
} finally {
  await t.browser.close()
}
