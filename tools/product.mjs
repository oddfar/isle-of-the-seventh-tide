import { makeSession } from './session.mjs'
import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
import path from 'node:path'
const dir = process.env.DIR || '临时/成品检查'
const t = await makeSession({
  url: process.env.ISLE_URL || 'http://127.0.0.1:4177/',
  dir,
  debug: false,
  engine: process.env.ENGINE || 'chrome',
  width: Number(process.env.W || 1366),
  height: Number(process.env.H || 768),
  touch: !!process.env.TOUCH,
})
const { page, load, cmd, wait, press, advance, waitMode, choose, shot, ready } = t
const file = async (name) => {
  const raw = await page.evaluate(() => localStorage.getItem('seventh-tide.v1'))
  if (raw) await writeFile(path.join(dir, name + '.json'), raw)
  return JSON.parse(raw || '{}')
}
const proceed = async (name, sprint = false) => {
  if (
    (await page.locator('#interact:visible').count()) &&
    (await page.locator('#interact').innerText()).includes(name)
  )
    return
  await press('t', 376)
  if (sprint) await page.keyboard.down('Shift')
  await page.keyboard.down('w')
  try {
    await page.waitForFunction(
      (txt) => {
        const el = document.getElementById('interact')
        return el && !el.hidden && el.innerText.includes(txt)
      },
      name,
      { timeout: 16500 }
    )
  } finally {
    await page.keyboard.up('w')
    if (sprint) await page.keyboard.up('Shift')
  }
  await wait(238)
}
try {
  await load()
  await shot('01-标题', 1220)
  assert.equal(await page.evaluate(() => !!window.preview), false)
  await cmd('new')
  await advance()
  await waitMode('play')
  await shot('02-海风')
  await press('f')
  await advance()
  await waitMode('play')
  await proceed('婆婆')
  await press('f')
  await waitMode('talk')
  await shot('03-婆婆')
  await advance()
  await choose(1)
  await waitMode('end', 14000)
  await shot('04-中毒', 957)
  const end = await file('第一次')
  assert.equal(end.result, '11')
  await press('r')
  await waitMode('play')
  await proceed('婆婆')
  await press('f')
  await waitMode('talk')
  await shot('05-回溯')
  assert.match(await t.line(), /上回/)
  await advance()
  await choose(2)
  await advance()
  await waitMode('play')
  const before = await file('再出发')
  await page.reload()
  await ready()
  await cmd('continue')
  await waitMode('play')
  const after = await file('续玩')
  assert.equal(before.run.stage, 'fish')
  assert.equal(after.run.stage, 'fish')
  assert.equal(after.memory.deaths['11'], 1)
  await proceed('摸鱼', true)
  await shot('06-鱼群')
  await press('f')
  await advance()
  await choose(1)
  await waitMode('fishing')
  for (let i = 0; i < 8 && (await t.mode()) === 'fishing'; i++) await press('f', 253)
  await advance()
  await waitMode('play')
  await shot('07-收获')
  assert.equal((await file('收获')).run.stage, 'cook')
  const requests = await page.evaluate(() =>
    performance
      .getEntriesByType('resource')
      .map((e) => e.name)
      .filter((a) => !a.startsWith('data:'))
  )
  console.log(
    '资源',
    requests.length,
    '外部',
    requests.filter((r) => !r.startsWith('http://127.0.0.1') && !r.startsWith('file:')).length
  )
  assert.deepEqual(t.issues, [])
} catch (e) {
  await shot('断点').catch(() => {})
  throw e
} finally {
  await t.browser.close()
}
