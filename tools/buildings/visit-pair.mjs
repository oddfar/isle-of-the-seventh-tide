import { expedition } from '../expedition.mjs'
import { pinPreview } from './pin-preview.mjs'
import assert from 'node:assert/strict'

// 从岛鹿已成为旅伴的实走记录起步，全程只沿岛上道路行走、按键选项和解谜。
process.env.ISLE_URL ??= 'http://127.0.0.1:5177/'
process.env.FROM ??= 'tests/存档/同行丙-同行.json'
const t = await expedition('建筑/携鹿归乡')
const { page, state, wait, press, shot, save, walk, visit, advance, choose, waitMode, waitStage, waitSettled } = t
const sites = [
  'coconut',
  'bell',
  'bottle',
  'logbook',
  'token',
  'cove',
  'fisher',
  'lens',
  'girl',
  'mirror',
  'grave',
  'lightDoor',
  'scarf',
  'oath',
  'desk',
  'cape',
]
const stage = async () => (await state()).stage
const clues = async () => page.evaluate(() => window.preview.game.data.memory.clues)
try {
  await pinPreview(page)
  await t.start()
  assert.ok((await clues()).includes('antler'))
  console.log('带鹿出发', await state())
  if (process.env.SITE !== 'skip' && ['beach', 'gift'].includes(await stage())) {
    const begin = Math.max(0, sites.indexOf(process.env.SITE || 'coconut'))
    for (const id of sites.slice(begin)) {
      await visit(id, { label: { coconut: '01拾月同行', bell: '02铜铃', logbook: '03沉船', oath: '04墓前' }[id] })
    }
  }
  if ((await stage()) === 'gift') {
    await visit('granny', { select: [2] })
    await t.net()
    await visit('fire')
  }
  if ((await stage()) === 'camp') await visit('shore', { select: [1] })
  if ((await stage()) === 'rush') {
    await press('q', 10)
    await walk('meet', { halt: false })
    await advance()
  }
  if ((await stage()) === 'trust') {
    if (!(await clues()).includes('reunion')) await visit('woman', { select: [1], label: '05铜鱼' })
    if (!(await clues()).includes('pair')) await visit('girl', { label: '06母女' })
    if (!(await clues()).includes('shells')) await visit('stones', { label: '07七贝壳' })
    if (!(await clues()).includes('seven')) {
      await visit('shrineBell', { select: [1] })
      await waitMode('bells')
      await press('3', 710)
      await press('2', 440)
      await press('2', 758)
      await advance()
      await waitMode('play')
      await save('神祠后')
    }
    await visit('trust', { select: [1] })
  }
  if ((await stage()) === 'home') {
    await visit('indoor')
    await choose(1)
    await t.next()
    await shot('08真相', 1120)
    await advance()
    await choose(2)
    await waitSettled()
    await save('09出发前')
  }
  if ((await stage()) === 'wood') {
    await visit('plank')
    await visit('timber')
  }
  if ((await stage()) === 'hunted') {
    await press('f')
    await waitMode('talk')
    await choose(2)
    await advance()
    await waitStage('sail')
  }
  if ((await stage()) === 'sail') {
    await visit('drift', { select: [1] })
    await advance()
  }
  if ((await stage()) === 'note') await visit('note')
  await walk('left', { halt: false })
  await waitMode('talk')
  await advance()
  await shot('10回头')
  await choose(2)
  await waitMode('end', 29000)
  const result = await shot('11双人终章', 1506)
  assert.equal(result.result, 'dawn')
  assert.ok((await clues()).includes('antler'))
  await wait(511)
  await save('携鹿归乡')
  const persisted = await page.evaluate(() => {
    const raw = JSON.parse(localStorage.getItem('seventh-tide.v1'))
    return { result: raw.result, clues: raw.memory.clues }
  })
  assert.equal(persisted.result, 'dawn')
  assert.ok(persisted.clues.includes('antler'))
  assert.deepEqual(t.issues, [])
  console.log('已通过真实按键取得拾月与真结局兼容记录', JSON.stringify(persisted))
} catch (e) {
  await shot('断点', 30)
  await save('断点')
  throw e
} finally {
  await t.browser.close()
}
