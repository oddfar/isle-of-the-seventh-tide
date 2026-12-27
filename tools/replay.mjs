/** 在标题和结算页复播实际达成的结局，逐一核对放映前后本机槽位原文。 */
import { makeSession } from './session.mjs'
import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
const env = process.env
const t = await makeSession({
  url: env.ISLE_URL || 'http://127.0.0.1:4188/',
  width: Number(env.W || 1366),
  height: Number(env.H || 768),
  dir: env.DIR || '临时/留影回看',
  touch: env.TOUCH === '1',
  engine: env.ENGINE || 'chrome',
})
const { page, load, press, waitMode, shot, wait } = t
const touch = env.TOUCH === '1'
const cmd = async (name) => {
  if (!touch) return t.cmd(name)
  await page
    .locator('[data-cmd="' + name + '"]:visible')
    .first()
    .tap()
  await wait(140)
}
const back = () => (touch ? cmd('back') : press('Escape'))
const input = env.FROM || 'tests/存档/随潮普通-25-原作通关.json'
const text = await readFile(input, 'utf8')
const source = JSON.parse(text),
  ending = source.result
const known = Object.keys(source.memory.reels || {})
if (!known.includes(ending)) known.push(ending)
const raw = () => page.evaluate(() => localStorage.getItem('seventh-tide.v1'))
const paused = () =>
  page.evaluate(() =>
    window.preview ? window.preview.game.films.t : document.querySelector('.replay-track i')?.style.transform
  )
async function play(id, follow, place) {
  const before = await raw()
  await cmd('replay-' + id)
  await waitMode('film', 22000)
  await page.waitForSelector('.replay-title')
  console.log('回看', place, id, '暂停', follow)
  if (follow) {
    if (touch) await cmd('pause-replay')
    else await press('p')
    const frame = await paused()
    await shot(place + '-暂停-' + id, 394)
    assert.equal(await paused(), frame)
    if (touch) await cmd('hide-replay')
    else await press('h')
    assert.equal(await page.locator('.replay-stage.clean').count(), 1)
    await shot(place + '-隐藏-' + id, 215)
    if (touch)
      await page.touchscreen.tap(
        Math.floor(page.viewportSize().width / 2),
        Math.floor(page.viewportSize().height / 2)
      )
    else await press('h')
    await page.waitForSelector('.replay-stage:not(.clean)')
    await cmd('pause-replay')
    await wait(281)
    assert.notEqual(await paused(), frame)
    await cmd('skip')
  } else {
    await shot(
      place + '-现场-' + id,
      id === 'dawn' || id === '12211221' ? 4999 : id === 'letter' || id === 'ferryman' ? 2614 : 691
    )
  }
  await waitMode(place === '结算' ? 'end' : 'archive', 27000)
  const after = await raw()
  assert.equal(after, before, '播放不能触发保存')
  if (place !== '结算') assert(await page.locator('[data-cmd="replay-' + id + '"]').isVisible())
}
try {
  await load()
  await page.evaluate((s) => localStorage.setItem('seventh-tide.v1', s), text)
  await page.reload()
  await t.ready()
  await cmd('archive')
  await waitMode('archive')
  const target = known[0]
  await cmd('fate-' + target)
  await shot('01-标题档案')
  await play(target, true, '标题档案')
  await back()
  await waitMode('title')
  assert.equal(await raw(), text)
  await cmd('continue')
  await waitMode('end', 20000)
  await shot('02-原终点')
  await play(ending, true, '结算')
  await cmd('archive')
  await waitMode('archive')
  for (const id of known) {
    await cmd('fate-' + id)
    await play(id, false, '档案')
  }
  await back()
  await waitMode('end')
  const live = JSON.parse(await raw())
  assert.equal(live.result, ending)
  assert.deepEqual(live.memory.deaths, source.memory.deaths)
  assert.deepEqual(live.history, source.history)
  assert.equal(live.memory.tides, source.memory.tides)
  await shot('03-回到结算')
  if (source.history.length && env.REWIND === '1') {
    if (!touch) await press('r')
    else if (await page.locator('[data-cmd=rewind]').count()) await cmd('rewind')
    else {
      await cmd('history')
      await cmd('rewind-' + (source.history.length - 1))
      if ((await t.mode()) === 'ask') await page.locator('.confirm .primary').tap()
    }
    await waitMode('play', 20000)
    await shot('04-可以再次操控')
    assert.equal(JSON.parse(await raw()).result, null)
  }
  assert.deepEqual(t.issues, [])
  console.log('留影重放与进度保护通过', known)
} catch (e) {
  console.log('异常', await t.state())
  await shot('异常', 31)
  throw e
} finally {
  await t.browser.close()
}
