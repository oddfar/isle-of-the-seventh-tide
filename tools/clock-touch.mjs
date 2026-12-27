import { makeSession } from './session.mjs'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
const wide = !!process.env.WIDE
const { width, height } = wide ? { width: 844, height: 390 } : { width: 390, height: 844 }
const dir = process.env.DIR || '临时/钟' + (wide ? '横' : '竖')
const t = await makeSession({
  url: process.env.ISLE_URL || 'http://127.0.0.1:4188/',
  width,
  height,
  dir,
  touch: true,
  dpr: 1,
})
const { page, load, shot, waitMode, wait } = t
const tap = async (command) => {
  const n = page.locator('[data-cmd="' + command + '"]:visible:not(.sky-shade)').first()
  await n.tap({ timeout: 5800 })
  await wait(128)
}
try {
  await load()
  const file = await readFile('tests/存档/引路主线-25-原作通关.json', 'utf8')
  await page.evaluate((f) => localStorage.setItem('seventh-tide.v1', f), file)
  await page.reload()
  await t.ready()
  await tap('continue')
  await waitMode('end')
  await shot('01-结局', 780)
  await tap('stroll')
  await waitMode('play')
  await shot('02-散步', 560)
  await tap('clock')
  await shot('03-潮汐钟')
  await tap('hour-1')
  await tap('climate-rain')
  await shot('04-薄暮阵雨', 820)
  await tap('vista-4')
  await waitMode('play')
  await shot('05-移步', 740)
  await tap('pause')
  await tap('clock')
  await tap('hour-2')
  await tap('climate-mist')
  await wait(875)
  await tap('back')
  await tap('resume')
  await waitMode('play')
  await shot('06-夜里', 410)
  await tap('clock')
  await tap('end-walk')
  await waitMode('ask')
  await shot('07-返回')
  await tap('finish-walk')
  await waitMode('end')
  const s = await page.evaluate(() => JSON.parse(localStorage.getItem('seventh-tide.v1')))
  assert.equal(s.result, '12211221')
  assert.equal(s.stroll, undefined)
  assert.deepEqual(t.issues, [])
} catch (e) {
  await shot('未通过', 30)
  throw e
} finally {
  await t.browser.close()
}
