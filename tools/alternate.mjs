import { expedition } from './expedition.mjs'
import assert from 'node:assert/strict'
const t = await expedition('另行命运')
try {
  await t.load()
  // 用之前键鼠通关过程中保留下来的木屋前置存档验证另外两条分支。
  await t.restore(process.env.FROM || 'tests/存档/支线通关-经过-indoor.json')
  console.log(await t.state())
  await t.visit('indoor', { select: [1, 1] })
  await t.waitMode('end', 17000)
  const keeper = await t.shot('守岛人', 1150)
  assert.equal(keeper.result, 'keeper')
  await t.save('结局-keeper')
  await t.press('r')
  await t.waitSettled()
  await t.visit('mirror', { select: [1] })
  await t.waitMode('end', 17000)
  const swap = await t.shot('替潮', 1150)
  assert.equal(swap.result, 'exchange')
  await t.save('结局-exchange')
  assert.deepEqual(t.issues, [])
} catch (e) {
  await t.shot('中断')
  throw e
} finally {
  await t.browser.close()
}
