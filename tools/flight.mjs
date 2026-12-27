import { expedition } from './expedition.mjs'
import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'

/** 从上一次用键鼠修好灯塔的档案出发，靠实际按键登台、观察、飞行和再起飞。 */
const t = await expedition('乘风')
const { page, press, shot, wait, waitMode, choose, visit, state, save, load, restore } = t
const fast = process.env.FAST !== '0'
const report = () =>
  page.evaluate(() => {
    const g = window.preview.game,
      s = g.skyway
    return {
      current: g.mode,
      deck: s.deck,
      flight: s.flying,
      camera: s.usingScope,
      near: s.close,
      tracked: g.hud.chart.marker,
      next: s.next,
      guide: s.navigating,
      at: s.stats,
      flags: g.data.memory.once.filter((i) => i.startsWith('wing-')),
      wing: g.data.memory.clues.includes('wing'),
      anchor: g.data.run.anchor,
    }
  })
const waitFor = async (test, timeout = 4800) => page.waitForFunction(test, undefined, { timeout })
const hold = async (key, condition) => {
  await page.keyboard.down(key)
  try {
    await waitFor(condition, 3200)
  } finally {
    await page.keyboard.up(key)
  }
  await wait(95)
}
const frames = []
async function frame(label, ms = 0) {
  await shot(label, ms)
  const r = await report()
  frames.push([label, r])
  await writeFile(t.dir + '/过程.json', JSON.stringify(frames, null, 2))
}
const recharge = async (file) => {
  await save(file)
  await page.reload()
  await t.ready()
  await t.cmd('continue')
  await waitMode('play')
}
try {
  await load()
  await restore(process.env.FROM || 'tests/存档/绳栏真相-经过-lightDoor.json')
  await waitMode('play')
  if (!(await report()).deck) await visit('lightDoor', { select: [1], label: '01-灯塔再访' })
  await waitMode('play')
  await frame('02-登台', 320)
  const ground = (await report()).anchor
  assert.ok((await report()).deck)
  if (!process.env.DIRECT) {
    await hold('s', () => window.preview.player.pos.z < -50.9)
    await hold('d', () => window.preview.player.pos.x < 21.82)
    await frame('03-望远镜', 285)
    assert.equal((await report()).near, 'scope')
    await press('f')
    await frame('04-镜中停针湖', 322)
    assert.ok((await report()).camera)
    for (let i = 1; i <= 7; i++) {
      await press('t', 97)
      await frame('05-' + i + '-眺望', 100)
    }
    await press('t')
    await page.mouse.wheel(0, -153)
    await press('f')
    assert.ok((await report()).tracked)
    await press('m')
    await frame('06-地图', 180)
    await press('Escape')
    await waitMode('play')
    await hold('a', () => window.preview.player.pos.x > 23.91)
    await hold('w', () => window.preview.player.pos.z > -49.92)
    await frame('07-转到跳板', 265)
    assert.equal((await report()).near, 'launch')
  }
  await press('t', 140)
  await press('Space', 0)
  if (fast) await page.keyboard.down('w')
  await frame('08-放翼', 348)
  await frame('09-滑出灯塔', 655)
  assert.equal((await report()).flight, true)
  await waitFor(() => window.preview.game.skyway.next === 1)
  await frame('10-第一只', 490)
  if (!process.env.DIRECT) {
    await press('c')
    await waitMode('camera')
    await frame('11-飞行相机', 230)
    await press('f', 320)
    await press('c')
    await waitMode('play')
    if (fast) await page.keyboard.down('w')
  }
  await waitFor(() => window.preview.game.skyway.next === 2, 6200)
  await frame('12-第二只', 420)
  if (process.env.RELOAD) {
    await page.keyboard.up('w')
    await press('p')
    await waitMode('pause')
    const before = await report()
    await recharge('在空中')
    const now = await report()
    assert.equal(now.next, before.next)
    assert.equal(now.guide, true)
    assert.deepEqual(now.anchor, ground)
    if (fast) await page.keyboard.down('w')
    await frame('13-空中读档', 120)
  }
  for (const [label, n] of [
    ['14-风车垭', 3],
    ['15-鱼市', 4],
    ['16-望乡台', 5],
    ['17-折桅湾', 6],
    ['18-风铃坡', -1],
  ]) {
    await page.waitForFunction(
      (n) => window.preview.game.skyway.next === n || !window.preview.game.skyway.flying,
      n,
      { timeout: 8600 }
    )
    await frame(label, 258)
    assert.equal((await report()).next, n)
  }
  await page.keyboard.up('w')
  const done = await report()
  assert.ok(done.wing)
  assert.equal(done.flags.length, 7)
  assert.deepEqual(done.anchor, ground)
  await press('Space')
  await frame('19-收翼', 395)
  await waitFor(() => !window.preview.game.skyway.active, 5600)
  await frame('20-回到地面', 620)
  await save('着陆后')
  if (!process.env.DIRECT) {
    await press('j')
    await waitMode('notes')
    assert.equal(await page.locator('.wishes>div').count(), 7)
    await frame('20-纸上留言', 300)
    await press('Escape')
    await waitMode('play')
    await t.walk('bell', { center: true, halt: false })
    await press('Space', 252)
    await press('Space', 442)
    await frame('21-野外起飞', 310)
    if (!(await report()).flight) {
      await t.walk([-0.52, 6], { center: true, halt: false })
      await press('Space', 228)
      await press('Space', 495)
      await frame('22-海滩再飞', 240)
    }
    assert.ok((await report()).flight)
    await press('r')
    await waitMode('talk')
    await choose(1)
    await waitMode('play')
    assert.equal((await report()).flight, false)
    await frame('23-原地返回', 360)
  }
  assert.deepEqual(t.issues, [])
  console.log('七纸归风实走通过', fast ? '快档' : '普通档', JSON.stringify(done.flags))
} catch (e) {
  console.log('现场', await state(), await report())
  await shot('未通过', 80)
  throw e
} finally {
  await t.browser.close()
}
