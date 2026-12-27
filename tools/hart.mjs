import { expedition } from './expedition.mjs'
import assert from 'node:assert/strict'

const t = await expedition('拾月')
const { page, wait, press, cmd, state, shot, waitMode, advance, choose, save, walk } = t
const info = async () =>
  page.evaluate(() => {
    const { game, island: w, player } = window.preview
    const p = w.hart.root.position
    return {
      stage: game.data.memory.hart,
      visible: w.hart.root.visible,
      dx: p.distanceTo(player.pos),
      x: p.x,
      z: p.z,
      known: game.data.memory.clues.includes('antler'),
      marks: game.data.memory.once.filter((k) => k.startsWith('photo-')),
    }
  })
async function meet(id, n, fast = false) {
  if ((await state()).near !== id) {
    assert.equal((await state()).target, id)
    await t.main(fast)
  }
  assert.equal((await state()).near, id)
  console.log('到达', id, JSON.stringify(await info()))
  await shot(n + '-相遇', 526)
  if (id === 'deerGrove') {
    await press('c')
    await waitMode('camera')
    await press('2', 440)
    await shot('02-取景', 220)
    await press('f', 980)
    await shot('03-蹄印')
    await press('Escape')
    await waitMode('play')
    assert.ok((await info()).marks.includes('photo-hart'))
  }
  await press('f')
  await waitMode('talk')
  await shot(n + '-故事', 611)
  await t.next()
  await shot(n + '-回应', 443)
  await advance()
  if (id !== 'deerLake') await choose(1)
  await waitMode('play')
  await save('经过-' + id)
}
try {
  await t.start()
  const watch = async () =>
    page.evaluate(() => {
      const w = window.preview.island
      const old = w.hart.onHoof
      window.footbeats = []
      w.hart.onHoof = (pan, gain) => {
        window.footbeats.push({ pan, gain })
        old(pan, gain)
      }
    })
  await watch()
  await press('j')
  await waitMode('notes')
  await cmd('track-deerGrove')
  await waitMode('map')
  await shot('00-纸上路')
  await press('Escape')
  if ((await t.mode()) === 'notes') await press('Escape')
  await meet('deerGrove', '01')
  await wait(2580)
  const a = await info()
  const beats = await page.evaluate(() => window.footbeats)
  console.log('蹄声', beats.length, '次')
  assert.ok(beats.length >= 3 && beats.every((q) => Math.abs(q.pan) <= 1 && q.gain > 0 && q.gain <= 1))
  assert.ok(a.stage.progress > 0 && a.stage.progress < 1)
  await shot('04-等我', 930)
  const b = await info()
  console.log('停步时走到', a.stage.progress, b.stage.progress)
  assert.ok(Math.abs(a.stage.progress - b.stage.progress) < 0.057)
  await press('Escape')
  await waitMode('pause')
  await save('鹿径中途')
  await page.reload()
  await t.ready()
  await cmd('continue')
  await waitMode('play')
  const after = await info()
  assert.ok(Math.abs(after.stage.progress - b.stage.progress) < 0.02)
  await shot('05-读档')
  await meet('deerPost', '06')
  await meet('deerWind', '07', true)
  await meet('deerLake', '08', true)
  await wait(790)
  assert.ok((await info()).known && (await info()).stage.follow)
  await walk('overlook')
  await shot('09-风车下', 1774)
  const near = await info()
  console.log('跑向风车', near)
  assert.ok(near.visible && near.dx < 5.4 && near.dx > 0.74)
  await press('b')
  await waitMode('bag')
  await shot('10-同行')
  await cmd('companion')
  await waitMode('play')
  assert.equal((await info()).stage.follow, false)
  const before = await info()
  assert.ok(before.dx < 6)
  await shot('10-告别', 1746)
  await page.waitForFunction(
    () => window.preview.island.hart.root.position.distanceTo(window.preview.player.pos) > 10,
    null,
    { timeout: 8500 }
  )
  await press('b')
  await cmd('companion')
  await waitMode('play')
  await shot('11-召回', 1872)
  assert.ok((await info()).dx < 4)
  await save('同行')
  await page.reload()
  await t.ready()
  await cmd('continue')
  await waitMode('play')
  await wait(450)
  assert.ok((await info()).dx < 4 && (await info()).visible)
  await walk('indoor', { halt: false })
  await shot('12-进屋')
  assert.equal((await info()).visible, false)
  await walk('bell')
  await shot('13-出门', 1200)
  assert.ok((await info()).visible && (await info()).dx < 6)
  assert.deepEqual(t.issues, [])
  console.log('拾月支线、镜头、读档、召回和屋内外跟随均通过')
} finally {
  await t.browser.close()
}
