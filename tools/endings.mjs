import { expedition } from './expedition.mjs'
import assert from 'node:assert/strict'
const t = await expedition('死亡回归')
const { page, state, waitMode, waitStage, advance, press, visit, shot, walk, choose, net, waitSettled } = t
const verified = []
async function fate(id, again = true) {
  await waitMode('end', 27500)
  const s = await shot('记录-' + id, 1060)
  assert.equal(s.result, id)
  verified.push(id)
  await t.save('结局-' + id)
  if (again) {
    await press('r')
    await waitSettled()
    if ((await state()).choice === 'seventh') await advance()
    await waitMode('play')
    console.log('回溯', JSON.stringify(await state()))
  }
}
async function run() {
  await visit('coconut')
  await visit('granny', { select: [1] })
  await fate('11')
  await visit('granny', { select: [2] })
  await net()
  await visit('fire')
  await visit('brush', { select: [1] })
  await fate('121')
  await visit('shore', { select: [1] })
  await fate('tide')
  await visit('shore', { select: [1] })
  await press('q')
  await walk('meet', { halt: false })
  await advance()
  await waitStage('trust')
  await visit('woman', { select: [1] })
  await fate('1222')
  await visit('trust', { select: [1] })
  await visit('indoor', { select: [2] })
  await fate('12212')
  await visit('indoor', { select: [1] })
  await visit('plank')
  await visit('timber')
  for (const [idx, id] of [
    [1, '122111'],
    [3, '122113'],
  ]) {
    await waitStage('hunted')
    await press('f')
    await waitMode('talk')
    await choose(idx)
    await fate(id)
  }
  await press('f')
  await waitMode('talk')
  await choose(2)
  await advance()
  await waitStage('sail')
  await visit('boat', { select: [1] })
  await fate('1221121')
  await visit('drift', { select: [1] })
  await advance()
  await visit('note')
  await walk('right', { halt: false })
  await fate('12211222')
  await walk('left', { halt: false })
  await fate('12211221', false)
  const m = await page.evaluate(() => window.preview.game.data.memory)
  console.log('本轮所有终点', verified, JSON.stringify(m))
  assert.equal(Object.keys(m.deaths).length, 10)
  assert.equal(m.tides, 10)
  assert.ok(m.once.includes('seventh'))
  assert.deepEqual(t.issues, [])
}
try {
  await t.start()
  await run()
} catch (e) {
  await shot('中断', 176)
  await t.save('中断')
  throw e
} finally {
  await t.browser.close()
}
