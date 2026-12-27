import assert from 'node:assert/strict'
import { expedition } from '../expedition.mjs'

// 摄影状态只使用页面按键。开发版额外检查动作名与相册数量，便于定位镜头冻结造成的回归。
process.env.ISLE_URL ??= 'http://127.0.0.1:5177/'
const t = await expedition('人物/同行实拍')
const { page, press, wait, shot, waitMode, cmd } = t
try {
  await t.start()
  await waitMode('play')
  await press('c')
  await waitMode('camera')
  await press('x')
  await page.mouse.move(698, 363)
  for (let i = 0; i < 14; i++) await page.mouse.wheel(0, -95)
  await press('z')
  await shot('01-菜单', 641)
  await cmd('lens-pick-1')
  await press('h')
  const poses = ['portraitV', 'portraitHeart', 'portraitBreeze', 'portraitRain']
  const names = ['02-比耶', '03-比心', '04-听风', '05-接雨']
  await page.waitForFunction(() => getComputedStyle(document.querySelector('#viewfinder')).opacity === '0')
  for (const [i, name] of names.entries()) {
    if (i === 2) await press('g')
    if (i > 0) await press(String(i + 4))
    await page.waitForFunction((expected) => {
      const lens = window.preview.game.lens
      return lens.action === expected && lens.time > 0.68
    }, poses[i])
    await shot(name, 111)
    const before = await page.locator('#last-photo img').getAttribute('src')
    await press('f')
    await page.waitForFunction((last) => {
      const img = document.querySelector('#last-photo img')
      return !!img?.getAttribute('src') && img.src !== last
    }, before)
    await wait(487)
  }
  await press('8')
  await shot('06-收手', 591)
  await press('h')
  await press('l')
  await waitMode('album')
  await page.waitForSelector('.album .photo-image img')
  await shot('07-相册')
  assert.equal(await page.locator('.exposures button').count(), 4)
  for (const [i, name] of [...names].reverse().entries()) {
    await page.locator('.exposures button').nth(i).click()
    await wait(141)
    const download = page.waitForEvent('download')
    await cmd('print-download')
    await (await download).saveAs(t.dir + '/' + name + '-相纸.jpg')
  }
  await press('Escape')
  await waitMode('play')
  assert.deepEqual(t.issues, [])
  console.log('四个姿势和定格切换均成功写入相册')
} catch (error) {
  await shot('出错时画面', 41).catch(() => {})
  throw error
} finally {
  await t.browser.close()
}
