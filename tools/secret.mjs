import { expedition } from './expedition.mjs'
import assert from 'node:assert/strict'
const t = await expedition()
const {
  page,
  wait,
  press,
  cmd,
  state,
  shot,
  waitMode,
  waitStage,
  line,
  next,
  advance,
  choose,
  aim,
  main,
  go,
  waitSettled,
  walk,
  visit,
  net,
} = t
const plan = [
  ['coconut'],
  ['bell', '铜铃'],
  ['bottle', '漂流瓶'],
  ['logbook', '沉船日记'],
  ['token', '车票'],
  ['cove', '鱼坠'],
  ['fisher', '老周'],
  ['lens', '透镜'],
  ['girl', '小满'],
  ['mirror', '湖影'],
  ['grave', '碑文'],
  ['lightDoor', '灯塔'],
  ['scarf', '发带'],
  ['oath', '誓约'],
  ['desk', '药方'],
  ['cape', '斗篷'],
]
async function journey() {
  const from = process.env.SITE || 'coconut'
  const first = plan.findIndex(([k]) => k === from)
  if (first !== -1)
    for (const [site, label] of plan.slice(first)) await visit(site, { label, frame: site === 'logbook' })
  if ((await state()).stage === 'gift') {
    await visit('granny', { select: [2] })
    await net()
    await visit('fire')
  }
  if ((await state()).stage === 'camp') await visit('shore', { select: [1] })
  if ((await state()).stage === 'rush') {
    await press('q', 10)
    await walk('meet', { halt: false })
    await advance()
  }
  if ((await state()).stage === 'trust') {
    const clues = await page.evaluate(() => window.preview.game.data.memory.clues)
    if (!clues.includes('reunion')) await visit('woman', { select: [1], label: '给她看铜鱼' })
    if (!clues.includes('pair')) await visit('girl', { label: '母女' })
    if (!clues.includes('shells')) await visit('stones', { label: '七贝壳' })
    if (!clues.includes('seven')) {
      await visit('shrineBell', { select: [1] })
      await waitMode('bells')
      await press('3', 710)
      await press('2', 440)
      await shot('七声')
      await press('2', 758)
      await advance()
      await waitMode('play')
      await t.save('祠后')
    }
    await visit('trust', { select: [1] })
  }
  if ((await state()).stage === 'home') {
    await visit('indoor')
    await choose(1)
    await next()
    await shot('真相', 1120)
    await advance()
    await choose(2)
    await waitSettled()
    await t.save('出发前')
  }
  if ((await state()).stage === 'wood') {
    await visit('plank')
    await visit('timber')
  }
  if ((await state()).stage === 'hunted') {
    await press('f')
    await waitMode('talk')
    await choose(2)
    await advance()
    await waitStage('sail')
  }
  if ((await state()).stage === 'sail') {
    await visit('drift', { select: [1] })
    await advance()
  }
  if ((await state()).stage === 'note') await visit('note')
  await walk('left', { halt: false })
  await waitMode('talk')
  await advance()
  await shot('回头')
  await choose(2)
  await waitMode('end', 24000)
  const s = await shot('终章', 1100)
  assert.equal(s.result, 'dawn')
  await t.save('结局-dawn')
  console.log('资料', await page.evaluate(() => window.preview.game.data.memory))
}
try {
  await t.start()
  await journey()
  assert.deepEqual(t.issues, [])
} catch (e) {
  await shot('断点', 120)
  await t.save('断点')
  throw e
} finally {
  await t.browser.close()
}
