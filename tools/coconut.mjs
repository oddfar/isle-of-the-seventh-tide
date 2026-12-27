/** 在正常流程按下互动并等到目标动作时间，不改人物位置或动画时间。 */
import assert from 'node:assert/strict'
import { makeSession } from './session.mjs'
const env = process.env
const t = await makeSession({
  url: env.ISLE_URL || 'http://127.0.0.1:4188/',
  width: Number(env.W || 1280),
  height: Number(env.H || 720),
  dir: env.DIR || '临时/青椰',
})
const { page, press, advance, waitMode, shot } = t
const time = async (label, when) => {
  await page.waitForFunction((v) => window.preview.island.time - window.preview.game.cine.drama.begin >= v, when)
  await shot(label, 0)
}
try {
  await t.load()
  await t.cmd('new')
  await waitMode('talk')
  await advance()
  await waitMode('play')
  if (env.SPOT) await t.go(env.SPOT.split(',').map(Number), false, 0.19)
  await shot('01-岸边', 290)
  await press('f', 0)
  await waitMode('talk')
  await time('02-青椰', 0.58)
  await time('03-走近', 2.08)
  await press('f', 0)
  await time('04-磕开', 0.035)
  await time('05-水花', 0.232)
  await time('06-椰盖', 0.586)
  await time('07-椰肉', 1.33)
  await press('f', 0)
  await time('08-捧起', 0.193)
  await time('09-喝水', 0.63)
  await time('10-解渴', 1.014)
  await time('11-放下', 1.49)
  await time('12-抬眸', 2.22)
  await time('13-回头', 3.76)
  await press('f')
  await waitMode('play')
  const s = await shot('14-来处', 190)
  assert.equal(s.stage, 'gift')
  assert.equal(await page.evaluate(() => window.preview.island.props.coconut.root.visible), false)
  assert.deepEqual(t.issues, [])
} finally {
  await t.browser.close()
}
