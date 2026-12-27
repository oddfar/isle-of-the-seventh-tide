import { expedition } from './expedition.mjs'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
const t = await expedition('车次中断')
try {
  const { page, load, cmd, waitMode, shot } = t
  await load()
  const raw = await readFile(process.env.FROM || 'tests/存档/归乡站丙-行驶中.json', 'utf8')
  await page.evaluate((v) => localStorage.setItem('seventh-tide.v1', v), raw)
  await page.reload()
  await t.ready()
  const pattern = '**/assets/afterstation-*.js'
  await page.route(pattern, (r) => r.abort('connectionreset'))
  await cmd('continue')
  await page.waitForFunction(() => document.querySelector('#notice').textContent.includes('已保留进度'))
  await shot('01-资源中断提示')
  const after = await page.evaluate(() => localStorage.getItem('seventh-tide.v1'))
  assert.equal(after, raw)
  await page.unroute(pattern)
  await page.reload()
  await t.ready()
  await cmd('continue')
  await waitMode('play', 20000)
  const restored = await page.evaluate(() => window.preview.game.data.rail)
  assert.ok(Math.abs(restored.seconds - JSON.parse(raw).rail.seconds) < 1)
  assert.equal(restored.open, true)
  await shot('02-重新进入')
  console.log('中断未覆盖旧进度，解除拦截后按原车次恢复。')
} finally {
  await t.browser.close()
}
