/** 单独检查近物的固定机位与字幕。为覆盖不同方向，验收页把角色放到物件四周。 */
import { makeSession } from './session.mjs'
import assert from 'node:assert/strict'
const t = await makeSession({
  url: process.env.ISLE_URL || 'http://127.0.0.1:4188/',
  width: 1366,
  height: 768,
  dir: process.env.DIR || '临时/近物',
})
const { page, load, cmd, advance, waitMode, shot } = t
try {
  await load()
  await cmd('new')
  await waitMode('talk')
  await advance()
  await waitMode('play')
  for (const [w, h] of [
    [1366, 768],
    [390, 844],
    [844, 390],
  ]) {
    await page.setViewportSize({ width: w, height: h })
    for (const id of ['cove', 'bell', 'note', 'token', 'grave', 'oath']) {
      await page.evaluate((id) => {
        const { game, player, island } = window.preview
        const [x, z] = island.steps[id]
        player.teleport([x + 0.69, z - 1.09], 2.42)
        player.face([x, z])
        game.read(id, id)
      }, id)
      await shot(w + '-' + id, 360)
      assert.ok(await page.evaluate(() => window.preview.game.cine.hideHero))
      assert.ok((await t.line()).length > 0)
    }
  }
  assert.deepEqual(t.issues, [])
} finally {
  await t.browser.close()
}
