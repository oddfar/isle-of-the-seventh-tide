import { expedition } from './expedition.mjs'
import assert from 'node:assert/strict'
const t = await expedition('夜行')
const { page, load, restore, waitMode, shot, press, wait, state, walk, advance } = t
try {
  await load()
  await restore('tests/存档/绳栏真相-经过-shore.json')
  await waitMode('play')
  const s0 = await state()
  await page.keyboard.down('w')
  await page.keyboard.down('e')
  await shot('01-追兵', 380)
  await shot('02-回头', 420)
  const rear = await page.evaluate(() => window.preview.rig.viewHeading)
  assert.ok(Math.abs(rear - s0.heading) > 2.7)
  const before = await state()
  assert.ok(before.pz < s0.pz - 1.42)
  await page.keyboard.up('e')
  await press('q', 436)
  await page.keyboard.up('w')
  await shot('03-复位', 230)
  assert.ok(Math.abs((await page.evaluate(() => window.preview.rig.viewHeading)) - s0.heading) < 0.035)
  await walk('meet', { halt: false })
  await advance()
  await waitMode('play')
  await press('r', 305)
  await walk('shore', { fast: true, halt: false })
  await wait(893)
  await shot('04-多出来的脚印')
  await page.keyboard.down('ArrowDown')
  await wait(300)
  await page.keyboard.up('ArrowDown')
  await shot('05-低头', 213)
  console.log(
    '脚印',
    await page.evaluate(() => [window.preview.island.prints.phantom?.toArray(), window.preview.island.prints.count])
  )
  await page.keyboard.down('e')
  await shot('06-听声', 548)
  await shot('07-相望', 590)
  await shot('08-消散', 852)
  await page.keyboard.up('e')
  console.log('访客', await page.evaluate(() => window.preview.island.visitor.witnessed))
  console.log('结局', await state())
  assert.deepEqual(t.issues, [])
} catch (e) {
  await shot('断点', 228)
  throw e
} finally {
  await t.browser.close()
}
