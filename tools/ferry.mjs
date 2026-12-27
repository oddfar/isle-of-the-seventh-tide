import { expedition } from './expedition.mjs'
import assert from 'node:assert/strict'
const t = await expedition('末班船')
const { page, load, restore, waitMode, shot, press, advance, wait, walk, state, choose } = t
const info = () =>
  page.evaluate(() => {
    const { game, island } = window.preview
    const p = island.ferry
    return {
      count: p.count,
      shown: p.root.visible,
      at: p.root.position.toArray(),
      current: p.inFilm,
      heard: game.audio.clips.has('whistle'),
      clues: game.data.memory.clues,
      once: game.data.memory.once,
    }
  })
async function scene() {
  await press('f')
  await waitMode('talk')
  assert.equal((await state()).choice, 'dock')
  await advance()
  assert.equal((await state()).choice, 'passage')
}
try {
  await load()
  await restore(process.env.FROM || 'tests/存档/随潮真相-经过-woman.json')
  await walk('dock')
  await shot('01-踏上栈桥', 270)
  await press('q')
  await t.save('栈桥上')
  await press('f')
  await waitMode('talk')
  await shot('02-等候', 1120)
  for (let n = 0; n < 6 && (await state()).choice === 'dock'; n++) await press('f')
  await shot('03-浮上来', 2410)
  console.log('靠岸', await info())
  assert.equal((await info()).count, 37)
  assert.ok((await info()).heard)
  assert.equal((await state()).choice, 'passage')
  await press('f')
  await shot('04-客轮', 731)
  await press('f')
  await shot('05-检票', 683)
  await press('f')
  await shot('06-对视', 514)
  await choose(1)
  await shot('07-举手', 660)
  await press('f')
  await shot('08-转头', 427)
  await advance()
  await waitMode('play')
  await shot('09-归鸟轮', 631)
  assert.ok((await info()).clues.includes('passage'))
  await press('c')
  await press('2')
  await shot('10-焦点')
  await press('f', 980)
  await shot('10a-盖印')
  assert.ok((await info()).once.includes('photo-liner'))
  await press('Escape')
  await waitMode('play')
  await scene()
  await choose(2)
  await shot('11-另一只手', 722)
  await advance()
  await waitMode('play')
  await wait(400)
  const end = await info()
  assert.equal(end.current, false)
  assert.ok(end.shown)
  assert.equal(end.clues.filter((k) => k === 'passage').length, 1)
  await t.save('听过汽笛')
  console.log('两种回答均完成，第三十七位乘客已登轮')
  assert.deepEqual(t.issues, [])
} catch (e) {
  await shot('停在这里', 122)
  console.log(await info())
  throw e
} finally {
  await t.browser.close()
}
