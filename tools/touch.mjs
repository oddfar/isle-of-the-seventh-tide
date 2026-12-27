import { makeSession } from './session.mjs'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
const wide = !!process.env.WIDE
const { width, height } = wide ? { width: 844, height: 390 } : { width: 390, height: 844 }
const dir = process.env.DIR || '临时/触屏' + (wide ? '横' : '竖')
const t = await makeSession({
  url: process.env.ISLE_URL || 'http://127.0.0.1:4188/',
  width,
  height,
  dir,
  touch: true,
  dpr: 1,
})
const { page, context, load, shot, waitMode, wait, state, mode } = t
const input = await context.newCDPSession(page)
const touch = async (type, touchPoints = []) =>
  input.send('Input.dispatchTouchEvent', {
    type,
    touchPoints: touchPoints.map((p, id) => ({ x: p[0], y: p[1], id, radiusX: 2, radiusY: 2, force: 1 })),
  })
async function tap(command) {
  const n = page.locator('[data-cmd="' + command + '"]:visible').first()
  await n.tap({ timeout: 5800 })
  await wait(128)
}
async function advance() {
  for (let i = 0; i < 20; i++) {
    if ((await mode()) !== 'talk' || (await page.locator('.answers').count()) > 0) return
    await page.locator('.more').tap()
    await wait(97)
    if ((await state()).portal) return
  }
}
async function replace(source) {
  const value = await readFile(source, 'utf8')
  await page.evaluate((v) => localStorage.setItem('seventh-tide.v1', v), value)
  await page.reload()
  await t.ready()
  await tap('continue')
  await waitMode('play', 15000)
}
async function steer(k, until) {
  const r = await page.locator('#stick').boundingBox()
  assert.ok(r && r.width > 0)
  const p = [r.x + r.width * 0.5, r.y + r.height * 0.5]
  await touch('touchStart', [p])
  await touch('touchMove', [[p[0] + k[0] * r.width * 0.46, p[1] + k[1] * r.width * 0.46]])
  try {
    if (typeof until === 'number') await wait(until)
    else await page.waitForFunction(until, null, { timeout: 10800 })
  } finally {
    await touch('touchEnd')
  }
  await wait(216)
}
async function gotoTarget() {
  await tap('guide')
  await wait(258)
  await steer([0, -1], () => {
    const g = window.preview.game
    return g.hud.close?.site === g.hud.way?.site && !!g.hud.close
  })
}
async function pan() {
  const p = [width * 0.67, height * 0.4]
  await touch('touchStart', [p])
  for (let i = 1; i <= 5; i++) await touch('touchMove', [[p[0] + i * 13, p[1] - 3 * i]])
  await touch('touchEnd')
  await wait(263)
}
async function gliding() {
  await replace(process.env.DECK || 'tests/存档/试飞一-经过-lightDoor.json')
  await shot('18-观测台')
  await steer([0, 1], () => window.preview.player.pos.z < -50.915)
  await steer([1, 0], () => window.preview.player.pos.x < 21.95)
  await tap('interact')
  await page.waitForSelector('.telescope')
  await tap('scope-more')
  await tap('air-guide')
  await shot('19-潮祠')
  await pan()
  await tap('air-guide')
  await tap('interact')
  await tap('map')
  await shot('20-风图')
  await tap('back')
  await waitMode('play')
  await steer([-1, 0], () => window.preview.player.pos.x > 23.87)
  await steer([0, -1], () => window.preview.player.pos.z > -49.94)
  await tap('air-guide')
  await tap('air-jump')
  await shot('21-乘风', 648)
  await page.waitForFunction(() => window.preview.game.skyway.next === 2, null, { timeout: 7250 })
  await shot('22-风车垭', 592)
  await tap('air-lift')
  assert.ok(await page.evaluate(() => window.preview.game.skyway.stats.charge > 0))
  await steer([1, 0], 362)
  assert.ok(!(await page.evaluate(() => window.preview.game.skyway.navigating)))
  await shot('23-借风')
  await tap('air-return')
  await tap('choice-0')
  await waitMode('play')
  await tap('air-return')
  await tap('choice-0')
  await waitMode('play')
  assert.ok(!(await page.evaluate(() => window.preview.game.skyway.active)))
  await shot('24-走下塔')
}
try {
  await load()
  if (!process.env.AIR) {
    await shot('01-标题', 1220)
    await tap('new')
    await waitMode('talk')
    await shot('02-开篇')
    await advance()
    await waitMode('play')
    await shot('03-海滩')
    const s0 = await state()
    await pan()
    assert.ok(Math.abs((await state()).heading - s0.heading) > 0.22)
    await tap('jump')
    assert.ok(!(await page.evaluate(() => window.preview.player.grounded)))
    await wait(910)
    await tap('interact')
    await advance()
    await waitMode('play')
    await gotoTarget()
    await tap('interact')
    await advance()
    await shot('04-两条鱼')
    await tap('choice-0')
    await waitMode('end', 13000)
    await shot('05-结算', 941)
    await tap('rewind')
    await waitMode('play')
    if ((await state()).near !== 'granny') await gotoTarget()
    await tap('interact')
    await advance()
    await tap('choice-1')
    await advance()
    await waitMode('play')
    await tap('pause')
    await shot('06-暂停')
    await tap('settings')
    await shot('07-设置')
    await tap('back')
    await tap('resume')
    await tap('notes')
    await shot('08-手记')
    await tap('map')
    await shot('09-地图')
    await tap('back')
    await waitMode('play')
    await tap('run')
    await gotoTarget()
    await tap('interact')
    await advance()
    await tap('choice-0')
    await waitMode('fishing')
    await shot('10-捕鱼')
    for (let i = 0; i < 18 && (await mode()) === 'fishing'; i++) {
      await tap('grab')
      await wait(42)
    }
    await advance()
    await waitMode('play')
    await tap('camera')
    await waitMode('camera')
    await pan()
    await tap('lens-grid')
    await tap('lens-shoot')
    await page.waitForSelector('#last-photo:visible')
    await shot('11-相机')
    await tap('lens-album')
    await page.waitForSelector('.photo-image:visible')
    await shot('12-相册')
    await tap('back')
    await waitMode('play')
    await replace('tests/存档/归航灯-经过-moor.json')
    await shot('13-海上')
    await tap('sea-guide')
    await steer([0, -1], () => window.preview.game.sailing.interaction === 'seaEast')
    await shot('14-海灯')
    await tap('interact')
    await advance()
    await tap('choice-0')
    await tap('port')
    await tap('choice-0')
    await waitMode('play')
    await replace('tests/存档/邮局全程一-断点.json')
    await shot('15-洞穴')
    await tap('interact')
    await advance()
    await tap('choice-0')
    await waitMode('dials')
    await shot('16-手轮')
    await tap('dial-reset')
    for (const n of [0, 0, 0, 0, 1, 2, 2]) await tap('dial-' + n)
    await waitMode('talk')
    await advance()
    await waitMode('play')
    await tap('surface')
    await tap('choice-0')
    await waitMode('play')
    await shot('17-回岛')
  }
  await gliding()
  assert.deepEqual(t.issues, [])
} catch (e) {
  await shot('断点', 107).catch(() => {})
  console.log(
    '断点控件',
    await page.evaluate(() =>
      [...document.querySelectorAll('button:enabled')]
        .filter((k) => k.offsetHeight > 0)
        .map((k) => [k.dataset.cmd, k.offsetHeight])
    )
  )
  throw e
} finally {
  await t.browser.close()
}
