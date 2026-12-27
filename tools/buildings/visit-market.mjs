import { expedition } from '../expedition.mjs'
import { pinPreview } from './pin-preview.mjs'
import assert from 'node:assert/strict'

// 从一次真实的潮后散步记录回到主场景，只使用按键、地图寻路和画面提示。
process.env.ISLE_URL ??= 'http://127.0.0.1:5177/'
const t = await expedition('建筑/逛鱼市')
const { page, load, restore, waitMode, press, cmd, shot, walk, mode, advance } = t
function street(x, z) {
  const c = Math.cos(0.15),
    s = Math.sin(0.15)
  return [74 + c * x + s * z, 6 - s * x + c * z]
}
const look = async () =>
  page.evaluate(() => {
    const { game, island, player } = window.preview
    const { x, y, z } = player.pos
    return {
      message: document.querySelector('#interact')?.textContent,
      pet: game.hud.pet,
      cat: island.wildlife.catState,
      action: island.action,
      at: [x, y, z],
      water: player.wet,
      collides: island.collision.inside(x, y + 0.75, z, 0.269, true),
      near: game.hud.close?.site,
      mode: game.mode,
      angle: island.rig.heading,
      gl: island.renderer.getContext().getError(),
    }
  })
async function verify(label, ms = 226) {
  await shot(label, ms)
  const status = await look()
  console.log('现场', label, JSON.stringify(status))
  assert.equal(status.gl, 0)
  assert.equal(status.water, false)
  assert.equal(status.collides, false)
  return status
}
async function setHour(k, first = false) {
  await press('n')
  await waitMode('clock')
  await cmd('hour-' + k)
  await cmd('climate-clear')
  if (first) await cmd('vista-6')
  else await press('Escape')
  await waitMode('play')
}
try {
  await pinPreview(page)
  await load()
  await restore(process.env.FROM || 'tests/存档/潮后散步一-带走线索.json')
  await waitMode('play')
  await setHour(0, true)
  const arrival = await verify('01-散步落点', 496)
  assert.ok(Math.hypot(arrival.at[0] - 71.05, arrival.at[2] - 9.12) < 0.02)
  if (!arrival.pet) await walk([71.37, 9.531], { fast: false })
  await page.waitForFunction(() => window.preview.game.hud.pet, undefined, { timeout: 4500 })
  await press('f', 28)
  await page.waitForFunction(() => window.preview.island.action === 'pet', undefined, { timeout: 1400 })
  await verify('02-七两', 943)
  await page.waitForFunction(() => window.preview.island.action !== 'pet', undefined, { timeout: 5500 })
  await walk([73.237, 9.54], { fast: false })
  if ((await look()).pet) await walk([73.56, 9.221], { fast: false })
  const near = await look()
  assert.equal(near.near, 'fisher')
  assert.equal(near.pet, false)
  await press('f')
  await waitMode('talk')
  await verify('03-老周')
  await advance()
  await waitMode('play')
  await walk(street(-3.744, -1.838), { fast: false })
  await verify('04-山道口')
  await walk(street(0.396, -2.628), { fast: false })
  await verify('05-补网铺')
  await setHour(2)
  await verify('06-夜市', 927)
  await walk(street(5.346, -2.904), { fast: false })
  await verify('07-后巷出口')
  await walk('moor', { fast: false, center: true })
  const harbor = await verify('08-码头')
  assert.equal(harbor.near, 'moor')
  await setHour(1)
  await verify('09-夕阳', 813)
  assert.equal(await mode(), 'play')
  assert.deepEqual(t.issues, [])
  console.log('潮后散步、七两、老周、后巷和东岸栈桥实走通过。')
} catch (error) {
  await shot('未通过', 106)
  console.log('现场', await look())
  throw error
} finally {
  await t.browser.close()
}
