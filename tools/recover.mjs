/** 只中断这个测试页的绘图设备。验证暂停帧、设备恢复、恢复后控制与读档。 */
import { makeSession } from './session.mjs'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
const env = process.env
const t = await makeSession({
  url: env.ISLE_URL || 'http://127.0.0.1:4188/',
  dir: env.DIR || '临时/图形恢复',
  width: 1280,
  height: 720,
})
const { page, load, shot, press, wait, waitMode, cmd, advance } = t
try {
  await load()
  await cmd('new')
  await waitMode('talk')
  await advance()
  await waitMode('play')
  await press('f')
  await advance()
  await waitMode('play')
  await shot('01-中断前')
  const state = () =>
    page.evaluate(() => {
      const g = window.preview.game
      return {
        frozen: g.graphicsPaused,
        mode: g.mode,
        clock: g.clock,
        chapter: g.data.run.stage,
        elapsed: g.data.run.seconds,
      }
    })
  const before = await page.evaluate(() => JSON.parse(localStorage.getItem('seventh-tide.v1')).savedAt)
  await wait(180)
  await page.evaluate(() => {
    const gl = window.preview.render.getContext()
    const extension = gl.getExtension('WEBGL_lose_context')
    if (!extension) throw Error('当前设备不能模拟三维画面中断')
    window.resumeGraphics = () => extension.restoreContext()
    extension.loseContext()
  })
  await page.waitForSelector('#splash.error', { timeout: 5000 })
  const frozen = await state()
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('seventh-tide.v1')))
  assert.equal(saved.run.stage, 'gift')
  assert.equal(saved.run.seconds, frozen.elapsed)
  assert.ok(saved.savedAt > before)
  assert.ok(frozen.frozen)
  await press('t')
  await shot('02-恢复提示', 606)
  assert.deepEqual(await state(), frozen)
  await page.evaluate(() => window.resumeGraphics())
  await page.waitForSelector('#splash', { state: 'detached', timeout: 8500 })
  await wait(927)
  const running = await state()
  assert(!running.frozen)
  assert(running.elapsed > frozen.elapsed)
  assert.equal(running.chapter, 'gift')
  await t.main()
  await press('f')
  await waitMode('talk')
  assert.equal((await t.state()).choice, 'granny')
  await shot('03-恢复后')
  // 另一个标签页已前进。再次中断时要允许导出此页，且不能覆盖对方的存档。
  const local = await page.evaluate(() => JSON.parse(JSON.stringify(window.preview.game.data)))
  const other = await page.evaluate(() => {
    const key = 'seventh-tide.v1'
    const s = JSON.parse(localStorage.getItem(key))
    s.savedAt += 30000
    const raw = JSON.stringify(s)
    localStorage.setItem(key, raw)
    window.preview.render.getContext().getExtension('WEBGL_lose_context').loseContext()
    return raw
  })
  await page.waitForSelector('#splash.error .emergency-copy')
  assert.match(await page.innerText('#splash'), /未能保存/)
  await shot('04-冲突备份', 140)
  const pending = page.waitForEvent('download')
  await page.click('#splash.error .emergency-copy')
  const download = await pending
  const backup = JSON.parse(await readFile(await download.path(), 'utf8'))
  assert.deepEqual(backup.progress, local)
  assert.equal(backup.progress.run.stage, 'gift')
  assert.equal(backup.progress.run.seconds, (await state()).elapsed)
  assert.equal(await page.evaluate(() => localStorage.getItem('seventh-tide.v1')), other)
  await page.evaluate(() => window.resumeGraphics())
  await page.waitForSelector('#splash', { state: 'detached', timeout: 8500 })
  // 第三次中断改走主动重载。检查本页减负、存档不变、下一次刷新不继承临时画质。
  await page.evaluate(() => window.preview.render.getContext().getExtension('WEBGL_lose_context').loseContext())
  await page.waitForSelector('#splash.error .emergency-copy')
  const nav = page.waitForEvent('load')
  await page.getByRole('button', { name: '流畅模式重新载入海岛' }).click()
  await nav
  await t.ready()
  assert.equal(await page.evaluate(() => window.preview.island.dprMax), 1)
  assert.equal(await page.evaluate(() => window.preview.render.getContextAttributes().antialias), false)
  assert.equal(await page.evaluate(() => sessionStorage.getItem('seventh-tide.low-once')), null)
  assert.equal(await page.evaluate(() => localStorage.getItem('seventh-tide.v1')), other)
  await cmd('continue')
  await waitMode('play')
  assert.equal((await state()).chapter, 'gift')
  await shot('05-低负荷续玩')
  await page.reload()
  await t.ready()
  assert.equal(await page.evaluate(() => window.preview.island.dprMax), 1.5)
  console.log('中断时钟', frozen.clock, '恢复时钟', running.clock, '异常记录', t.issues)
  assert.deepEqual(t.issues, [])
} finally {
  await t.browser.close()
}
