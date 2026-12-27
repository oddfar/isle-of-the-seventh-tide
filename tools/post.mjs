import { expedition } from './expedition.mjs'
import assert from 'node:assert/strict'
const t = await expedition('邮局通关')
const { page, wait, press, cmd, state, shot, waitMode, advance, choose, visit, save } = t
const chamber = () =>
  page.evaluate(() => {
    const g = window.preview.game,
      c = g.cave
    return {
      mode: g.mode,
      id: g.talk?.id,
      index: g.talk?.index,
      stage: g.data.run.stage,
      result: g.data.result,
      underground: c?.active,
      pos: c?.player.pos.toArray(),
      near: c?.near,
      mark: c?.dest,
      leading: c?.trail.leading,
      heading: c?.rig.heading,
      level: c?.level,
      s: g.data.run.below,
      land: g.data.run.anchor,
      clues: g.data.memory.clues,
      flags: g.data.memory.once,
      bag: g.data.run.bag,
    }
  })
const log = async () => console.log(JSON.stringify(await chamber()))
const walk = async (to) => {
  await waitMode('play')
  let snap = await chamber()
  const pending = Date.now()
  if (snap.near === to) return
  if (snap.mark === to && !snap.leading) await press('t', 330)
  else if (snap.mark !== to) {
    await press('m')
    await waitMode('map')
    await cmd('below-' + to)
    await waitMode('play')
  }
  await page.keyboard.down('Shift')
  await page.keyboard.down('w')
  try {
    while (Date.now() - pending < 29000) {
      snap = await chamber()
      if (snap.near === to) break
      if (!snap.leading && Date.now() - pending > 690) {
        console.log('引导中断', snap.pos, snap.near, snap.mark)
        break
      }
      await wait(46)
    }
  } finally {
    await page.keyboard.up('w')
    await page.keyboard.up('Shift')
  }
  await wait(271)
  snap = await chamber()
  console.log('到达', to, snap.pos, snap.near)
  assert.equal(snap.near, to)
}
async function approach(to) {
  await walk(to)
  await press('f')
  await waitMode('talk')
  assert.equal((await chamber()).id, to)
}
const refresh = async () => {
  await press('p')
  await waitMode('pause')
  const before = await chamber()
  await page.reload()
  await t.ready()
  await cmd('continue')
  await waitMode('play', 15000)
  const after = await chamber()
  assert.deepEqual(after.land, before.land)
  assert.deepEqual(after.s.drum, before.s.drum)
  assert.ok(Math.hypot(after.pos[0] - before.pos[0], after.pos[2] - before.pos[2]) < 0.17)
}
const collect = async (id, n) => {
  if ((await chamber()).flags.includes('mail-read-' + id)) return
  await approach(id)
  await shot(n + '-取信-' + id, 326)
  await press('f')
  await shot(n + '-拆信-' + id, 1360)
  await advance()
  await waitMode('play')
  await save('收到-' + id)
}
const send = async (box, index, n) => {
  await approach(box)
  await advance()
  await shot(n + '-选择-' + box)
  await choose(index)
  await shot(n + '-投递-' + box, 1160)
  await shot(n + '-送达-' + box, 1230)
  await advance()
  await waitMode('play')
  await save('送达-' + box)
}
try {
  await t.start()
  if (!(await chamber()).underground) {
    if ((await state()).stage === 'beach') await visit('coconut')
    await visit('hatch', { label: '01-邮路', frame: true, select: [1] })
    await waitMode('play', 15000)
    await shot('02-入洞', 1204)
    await save('石门下')
  }
  const initial = await chamber()
  assert.ok(initial.underground)
  await log()
  if (!initial.flags.includes('mail-power')) {
    await press('m')
    await shot('03-地下邮路')
    await press('m')
    await approach('dynamo')
    await shot('04-发电机')
    await advance()
    await choose(1)
    await waitMode('dials')
    await shot('05-轮盘')
    await cmd('dial-reset')
    await press('1', 581)
    await press('Escape')
    await waitMode('play')
    await refresh()
    await approach('dynamo')
    await advance()
    await choose(1)
    await waitMode('dials')
    await cmd('dial-hint')
    await shot('06-提示')
    for (const n of [1, 1, 1, 2, 3, 3]) await press(String(n), 263)
    await waitMode('talk')
    await shot('07-退潮', 825)
    await press('f')
    await shot('08-邮船', 3124)
    await advance()
    await waitMode('play')
    await save('通电后')
    assert.ok((await chamber()).flags.includes('mail-power'))
  }
  await collect('cascade', '09')
  await collect('rib', '10')
  await collect('hold', '11')
  await press('m')
  await shot('12-退信袋')
  await press('m')
  const flags = (await chamber()).flags
  if (!flags.includes('mail-sent-cascade')) {
    await send('before', 1, '13')
    assert.ok(!(await chamber()).flags.includes('mail-sent-rib'))
    await send('before', 3, '14')
  }
  if (!flags.includes('mail-sent-rib')) await send('now', 1, '15')
  if (!flags.includes('mail-sent-hold')) await send('after', 1, '16')
  assert.ok((await chamber()).clues.includes('messages'))
  await approach('mailwoman')
  await shot('17-柜台')
  await press('f')
  await press('f')
  await press('f')
  await shot('18-签收', 1460)
  await press('f')
  await press('f')
  await shot('19-来信', 1360)
  await advance()
  await choose(1)
  await advance()
  await shot('20-回信')
  await choose(1)
  await waitMode('film')
  await shot('21-送出', 4150)
  await waitMode('end', 17000)
  await shot('22-落戳')
  assert.equal((await chamber()).result, 'letter')
  await save('结局-letter')
  await press('r')
  await waitMode('play')
  await shot('23-重临')
  await press('r')
  await waitMode('talk')
  await choose(1)
  await waitMode('play')
  await shot('24-回岛')
  const finish = await chamber()
  assert.ok(!finish.underground && !finish.s)
  assert.equal(finish.stage, initial.stage)
  assert.deepEqual(finish.bag, initial.bag)
  assert.ok(finish.clues.includes('received'))
  const land = await state()
  assert.ok(Math.hypot(land.px - initial.land.x, land.pz - initial.land.z) < 0.25)
  await log()
  assert.deepEqual(t.issues, [])
} catch (e) {
  await shot('断点', 120).catch(() => {})
  await save('断点')
  await log()
  throw e
} finally {
  await t.browser.close()
}
