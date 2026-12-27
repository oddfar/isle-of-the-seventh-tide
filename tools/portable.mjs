import { makeSession } from './session.mjs'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import path from 'node:path'

const dir = process.env.DIR || '临时/带走海岛'
const url = process.env.ISLE_URL || 'http://127.0.0.1:4188/'
const t = await makeSession({
  url,
  dir,
  width: Number(process.env.W || 1366),
  height: Number(process.env.H || 768),
  engine: process.env.ENGINE || 'chrome',
  touch: !!process.env.TOUCH,
  debug: false,
})
const { page, load, press, cmd, shot, waitMode, wait, ready, advance } = t
const file = async (name) => JSON.parse(await readFile(name, 'utf8'))
const progress = async () => page.evaluate(() => JSON.parse(localStorage.getItem('seventh-tide.v1')))
const open = async (source) => {
  const waitPicker = page.waitForEvent('filechooser')
  await cmd('import-save')
  const picker = await waitPicker
  await picker.setFiles(source)
  await wait(92)
}
async function download() {
  const waitFile = page.waitForEvent('download')
  await cmd('export-save')
  const data = await waitFile
  assert.ok(data.suggestedFilename().endsWith('.json'))
  const name = path.join(dir, '手动备份.json')
  await data.saveAs(name)
  assert.ok((await file(name)).progress)
  return name
}
try {
  await load()
  await cmd('saves')
  await waitMode('saves')
  await shot('01-尚未登岛')
  await open({ name: '一封信.json', mimeType: 'application/json', buffer: Buffer.from('{"version":1,"memory":{}}') })
  assert.match(await page.locator('#save-message').innerText(), /未更改/)
  assert.equal(await progress(), null)
  await cmd('back')
  await cmd('new')
  await advance()
  await waitMode('play')
  await press('f')
  await advance()
  await waitMode('play')
  await press('p')
  await cmd('saves')
  await shot('02-备份')
  const name = await download()
  const original = await file(name)
  assert.equal(original.progress.run.stage, 'gift')
  const alternate = process.env.FROM || 'tests/存档/潮后散步一-带走线索.json'
  const other = await file(alternate)
  await open(alternate)
  await waitMode('ask')
  await shot('03-导入摘要')
  await cmd('back')
  await waitMode('saves')
  assert.equal((await progress()).run.stage, 'gift')
  await open(alternate)
  await cmd('accept-import')
  await waitMode(other.result ? 'end' : 'play', 15000)
  await shot('04-接续散步')
  const next = await progress()
  assert.equal(next.run.stage, other.run.stage)
  assert.deepEqual(next.memory.clues, other.memory.clues)
  await page.reload()
  await ready()
  await cmd('continue')
  await waitMode('play', 15000)
  await press('p')
  await cmd('saves')
  await shot('05-换回')
  await cmd('restore-prior')
  await cmd('accept-import')
  await waitMode('play')
  const old = await progress()
  assert.equal(old.run.stage, 'gift')
  assert.deepEqual(old.run.bag, original.progress.run.bag)
  await press('p')
  await cmd('title')
  await waitMode('title')
  await cmd('settings')
  await cmd('saves')
  await open(name)
  await cmd('accept-import')
  await waitMode('play', 15000)
  await shot('06-手动档')
  assert.equal((await progress()).run.stage, 'gift')
  // 独立 Playwright 上下文中开另一个同源标签，模拟另一位已经继续游戏的用户。
  if (!process.env.NO_CONFLICT) {
    await press('p')
    await waitMode('pause')
    const tab = await t.context.newPage()
    tab.on('pageerror', (e) => console.error('第二页面异常', e.message))
    tab.on('console', (m) => {
      if (m.type() === 'error') console.error('第二页面错误', m.text())
    })
    await tab.bringToFront()
    await tab.goto(url)
    try {
      await tab.locator('#splash').waitFor({ state: 'detached', timeout: 14500 })
    } catch (error) {
      for (const [which, target] of [
        ['首个页面', page],
        ['第二页面', tab],
      ]) {
        const clue = await target
          .evaluate(() => ({
            提示: document.getElementById('splash')?.innerText,
            状态: document.body.dataset.pane,
            可见: document.visibilityState,
            存档字数: localStorage.getItem('seventh-tide.v1')?.length,
          }))
          .catch(() => undefined)
        console.error(which, clue)
        await target.screenshot({ path: path.join(dir, which + '.png'), timeout: 3700 }).catch(() => {})
      }
      throw error
    }
    await tab.locator('[data-cmd="continue"]').click()
    await tab.waitForFunction(() => document.body.dataset.pane === 'play', null, { timeout: 14500 })
    await tab.keyboard.press('p')
    await tab.waitForTimeout(335)
    const concurrent = await progress()
    await page.bringToFront()
    await cmd('saves')
    await open(alternate)
    await waitMode('saves')
    assert.match(await page.locator('.backups').innerText(), /另一标签|较旧/)
    await shot('07-冲突保护', 374)
    assert.equal((await progress()).savedAt, concurrent.savedAt)
    await tab.close()
  }
  assert.deepEqual(t.issues, [])
  console.log(
    '导出、错误文件、取消导入、重新打开、换回前档、导入导出文件通过。',
    process.env.NO_CONFLICT ? '未运行多标签用例。' : '冲突保护通过。'
  )
} catch (e) {
  await shot('未通过', 30).catch(() => {})
  console.log(await t.state())
  throw e
} finally {
  await t.browser.close()
}
