/** 在空白游戏内使用手记、地图、键鼠完成六鱼记录，不把鱼写进存档。 */
import { expedition } from './expedition.mjs'
import assert from 'node:assert/strict'
const t = await expedition('逐浪六鱼')
const { page, wait, press, shot, cmd, start, waitMode, save, forward, aim, state } = t
const place = process.env.PLACE
const now = () =>
  page.evaluate(() => {
    const g = window.preview.game,
      c = g.angling,
      r = c?.flow,
      v = c?.view
    return {
      pane: c?.page,
      water: c?.station,
      kind: r?.kind,
      phase: r?.phase,
      sec: r?.age,
      line: r?.tension,
      pressing: r?.hold,
      far: r?.charge,
      assisted: r?.assist,
      progress: r?.progress,
      known: Object.keys(g.data.memory.angling || {}),
      prev: g.data.run.stage,
      tip: v?.tip.toArray(),
      end: v?.endpoint.toArray(),
      error: window.preview.render.getContext().getError(),
    }
  })
const phase = (name, timeout = 15500) =>
  page.waitForFunction((k) => window.preview.game.angling.flow.phase === k, name, { timeout })
async function travel(id, title) {
  await press('j')
  await waitMode('notes')
  await cmd('track-' + id)
  await waitMode('map')
  await shot(title + '-线路')
  await press('Escape')
  await waitMode('play')
  assert.equal((await state()).target, id)
  await aim()
  await forward(
    () => {
      const h = window.preview.game.hud
      return h.close && h.close.site === h.way?.site
    },
    32000,
    true
  )
  await shot(title + '-到岸', 240)
  assert.equal((await state()).near, id)
}
async function catchOne(kind, n) {
  const prefix = String(n).padStart(2, '0') + '-' + kind + '-'
  const first = n === 1
  const scene = (s) => shot(prefix + s, first ? 74 : 55)
  const far = n % 2 === 0
  await page.keyboard.down('f')
  if (far) await page.waitForFunction(() => window.preview.game.angling.flow.charge > 0.83)
  if (far && n === 2) await scene('远投')
  await page.keyboard.up('f')
  await phase('cast')
  if (first) await shot(prefix + '抛投', 446)
  await phase('wait')
  if (first) {
    await wait(541)
    await press('p')
    await page.waitForSelector('.pause-screen')
    const before = (await now()).sec
    await shot(prefix + '暂停', 449)
    assert.equal((await now()).sec, before)
    await press('p')
    await wait(105)
  }
  await shot(prefix + '试探', first ? 603 : 811)
  await phase('bite')
  if (first) await scene('咬钩')
  await page.keyboard.down('f')
  await phase('reel')
  const before = Date.now()
  let pressed = true,
    seen = false
  try {
    while (Date.now() - before < 18500) {
      const r = await now()
      if (r.phase === 'land') break
      assert.equal(r.phase, 'reel')
      if (r.line >= 0.67 && pressed) {
        await page.keyboard.up('f')
        pressed = false
      } else if (r.line <= 0.38 && !pressed) {
        await page.keyboard.down('f')
        pressed = true
      }
      if (!seen && r.progress > 0.31) {
        seen = true
        await scene('收线')
      }
      await wait(52)
    }
  } finally {
    await page.keyboard.up('f')
  }
  await phase('land', 1600)
  await wait(1165)
  await scene('鱼获')
  const after = await now()
  console.log('收线', JSON.stringify(after))
  assert.equal(after.kind, kind)
  assert.equal(after.error, 0)
  assert.ok(after.known.includes(kind))
  await press('c', 488)
  await press('j')
  await page.waitForSelector('.fish-journal')
  await shot(prefix + '鱼谱', 507)
  assert.equal(await page.locator('#fish-rotate').count(), 1)
  await press('j')
  await wait(128)
  await press('f', 312)
  await scene('放生')
  await phase('ready')
  await save(prefix + '已放生')
}
try {
  await start()
  const origin = (await state()).stage
  if (!process.env.FROM) {
    await press('j')
    await waitMode('notes')
    await cmd('fish-book')
    await waitMode('angling')
    await shot('00-空白鱼谱', 477)
    await press('Escape')
    await waitMode('notes')
    await press('Escape')
    await waitMode('play')
  }
  for (const [id, title, pair, n] of [
    ['angleBay', '白沙湾', ['silver', 'coral'], 1],
    ['angleLake', '停针湖', ['chime', 'veil'], 3],
    ['angleEast', '星砂礁', ['mist', 'moon'], 5],
  ]) {
    if (place && place !== id) continue
    if (!process.env.FROM || (await state()).near !== id) await travel(id, title)
    await press('f')
    await waitMode('angling')
    await save(title + '-临水')
    await page.waitForSelector('#rod-grip')
    await shot(title + '-竹竿', 930)
    await catchOne(pair[0], n)
    await catchOne(pair[1], n + 1)
    await press('Escape')
    await waitMode('play')
    assert.equal((await state()).stage, origin)
    await shot(title + '-上岸')
  }
  await page.reload()
  await t.ready()
  await cmd('continue')
  await waitMode('play')
  await press('j')
  await cmd('fish-book')
  await page.waitForSelector('.fish-journal')
  if (!place) {
    assert.equal((await now()).known.length, 6)
    assert.match(await page.locator('.fish-letter').innerText(), /第七条/)
    await press('6')
    await shot('99-第七条鱼')
    await page.mouse.move(374, 300)
    await page.mouse.down()
    await page.mouse.move(526, 314, { steps: 10 })
    await page.mouse.up()
    await shot('99-转动')
  }
  await press('Escape')
  await press('Escape')
  await waitMode('play')
  await press('l')
  await cmd('shelf-photos')
  await page.waitForSelector('.photo-image')
  await shot('99-相册')
  const captured = await page.evaluate(async () => {
    const p = await window.preview.game.gallery.store.list()
    return p.map((k) => k.place)
  })
  assert.equal(captured.length, place ? 2 : 6)
  assert.deepEqual(t.issues, [])
  console.log('鱼谱复读及合影通过', captured)
} catch (e) {
  console.log(await state(), await now())
  await shot('异常', 42)
  await save('断点')
  throw e
} finally {
  await t.browser.close()
}
