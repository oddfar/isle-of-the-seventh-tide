/** 确认海浪转场第一帧和过半之后关闭页面都能在东岸续玩，回溯仍在出发处。 */
import assert from 'node:assert/strict'
import { expedition } from './expedition.mjs'
const t = await expedition('浮木交界')
const { page, load, restore, cmd, waitMode, shot, press, ready } = t
try {
  await load()
  for (const ms of [0, 686]) {
    await restore('tests/存档/随潮普通-25-原作通关.json')
    await waitMode('end')
    await cmd('history')
    await cmd('rewind-5')
    await cmd('restore-5')
    await waitMode('play')
    assert.equal((await t.state()).near, 'drift')
    await press('f')
    await press('1')
    await press('f')
    await press('f')
    assert.equal((await t.state()).index, 2)
    await press('f', ms)
    const phase = await page.evaluate(() => ({
      time: window.preview.game.portal?.t,
      applied: window.preview.game.portal?.applied,
      stage: window.preview.game.data.run.stage,
    }))
    console.log('刷新之前', phase)
    assert.equal(phase.stage, 'note')
    assert.equal(phase.applied, ms > 0)
    await page.reload()
    await ready()
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('seventh-tide.v1')))
    assert.equal(saved.run.stage, 'note')
    assert.ok(saved.run.anchor.x > 70 && saved.run.anchor.z < -30)
    assert.equal(saved.history.at(-1).stage, 'sail')
    assert.ok(saved.history.at(-1).anchor.x < 0)
    await cmd('continue')
    await waitMode('play')
    const s = await shot('闭页-' + ms)
    assert.ok(s.px > 70 && s.pz < -30)
    assert.equal(s.target, 'note')
  }
  assert.deepEqual(t.issues, [])
} finally {
  await t.browser.close()
}
