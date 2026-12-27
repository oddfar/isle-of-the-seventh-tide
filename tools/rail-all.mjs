/** 在同一份记录实走站台 16 处，验证纪念章、来信、相册和中途备份。 */
import { railFixture } from './rail-fixture.mjs'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
const t = await railFixture('全站纪念')
const { load, restore, waitMode, shot, page, press, cmd, wait, save, info, arrive, reload } = t
const sites = [
  'gate',
  'sign',
  'clock',
  'bench',
  'case',
  'ticket',
  'mail',
  'tea',
  'wheat',
  'engine',
  'board',
  'aisle',
  'bag',
  'diner',
  'tail',
  'seat',
]
const exportTo = path.resolve(t.dir, '捎回站台.json')
const shoot = async (name) => {
  await wait(350)
  if (process.env.STILLS !== '0') await page.screenshot({ path: path.join(t.dir, name + '.png') })
}
async function inspectStop(key, j) {
  await arrive(key)
  await press('f')
  await waitMode('rail')
  const prefix = String(j + 1).padStart(2, '0') + '-' + key + '-'
  for (let n = 0; n < 12 && (await t.mode()) === 'rail'; n++) {
    const cue = await page.evaluate(() => window.preview.game.railway.room.speech?.cue)
    if (cue === 'punch') {
      await wait(392)
      await shoot(prefix + '剪票')
      await wait(989)
    }
    if (key === 'wheat' && n === 2) await wait(477)
    await shoot(prefix + n)
    if (await page.locator('.answers').count()) {
      await press('ArrowDown')
      if (key === 'mail') await press('ArrowDown')
      const pick = page.locator('.answer.focused')
      assert.equal(await pick.count(), 1)
      if (key === 'mail') assert.match(await pick.innerText(), /小满/)
      await press('f')
      break
    }
    await press('f', 159)
  }
  await waitMode('play')
  const status = await info()
  assert.ok(status.seen.includes(key))
  assert.equal(status.seen.length, j + 1)
}
async function viewAlbum() {
  await press('c', 726)
  await press('l')
  await waitMode('album')
  await page.waitForFunction(() => document.querySelector('#panels')?.innerText.includes('归乡途中'))
  await shot('20-直接相册')
  const stop = (await info()).elapsed
  await press('Enter')
  await page.waitForSelector('.view-original')
  await press('Escape')
  await press('l')
  await waitMode('play')
  assert(Math.abs((await info()).elapsed - stop) < 0.7)
  await press('j')
  await waitMode('rail')
  await cmd('rail-album')
  await waitMode('album')
  await press('Escape')
  await page.waitForSelector('.rail-seal')
  await press('Escape')
  await waitMode('play')
}
async function transfer() {
  await press('Escape')
  await cmd('rail-saves')
  await waitMode('saves')
  const offered = page.waitForEvent('download')
  await cmd('export-save')
  await (await offered).saveAs(exportTo)
  const recorded = JSON.parse(await readFile(exportTo, 'utf8')).progress
  assert.equal(recorded.rail.seen.length, 16)
  assert.equal(recorded.rail.reply, 2)
  assert.equal(recorded.rail.stage, 'travel')
  await shot('21-中途导出')
  await press('Escape')
  await waitMode('rail')
  await press('Escape')
  await waitMode('play')
  await wait(516)
  await press('r')
  assert.equal((await info()).stage, 'arrival')
  await press('f')
  await waitMode('end')
  await cmd('afterstation')
  await waitMode('play')
  assert.equal((await info()).reply, 2)
  assert.equal((await info()).seen.length, 16)
  await press('j')
  await page.waitForSelector('.rail-seal')
  await shot('22-再访')
  await press('Escape')
  await press('Escape')
  await cmd('rail-saves')
  await waitMode('saves')
  await page.locator('#read-progress').setInputFiles(exportTo)
  await waitMode('ask')
  await cmd('accept-import')
  await waitMode('play', 20000)
  const s = await info()
  assert.equal(s.stage, 'travel')
  assert.equal(s.reply, 2)
  assert.equal(s.seen.length, 16)
  assert(Math.abs(s.elapsed - recorded.rail.seconds) < 1)
  await shot('23-还原车厢')
  await press('Escape')
  await cmd('rail-saves')
  await waitMode('saves')
  await page.locator('#read-progress').setInputFiles('tests/存档/随潮普通-02-向晚.json')
  await waitMode('ask')
  await cmd('accept-import')
  await waitMode('play', 20000)
  assert(!(await info()).enabled)
  assert.equal(await page.locator('#hud.on-rail').count(), 0)
  await page.waitForSelector('.mini-casing')
  await shot('24-从火车回海边')
}
try {
  await load()
  await restore('tests/存档/随潮普通-25-原作通关.json')
  await waitMode('end')
  await cmd('afterstation')
  await waitMode('play', 22000)
  for (const [j, key] of sites.entries()) await inspectStop(key, j)
  const s = await info()
  assert.equal(s.stage, 'seated')
  assert.deepEqual([...s.seen].sort(), [...sites].sort())
  assert.equal(s.reply, 2)
  await shot('17-纪念章')
  await press('j')
  await page.waitForSelector('.rail-seal')
  await shot('18-车票')
  await press('Escape')
  await press('q', 2621)
  await press('f')
  await wait(1706)
  await save('全站')
  await reload()
  assert.equal((await info()).reply, 2)
  assert.equal((await info()).stage, 'travel')
  await viewAlbum()
  await transfer()
  assert.deepEqual(t.issues, [])
  console.log('站台全线、相册、备份、返回海岛通过')
} catch (e) {
  console.log('中断', await info())
  await shot('中断', 10)
  await save('断点')
  throw e
} finally {
  await t.browser.close()
}
