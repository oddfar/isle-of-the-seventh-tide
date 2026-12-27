import { railFixture } from './rail-fixture.mjs'
import assert from 'node:assert/strict'
const t = await railFixture('归乡实走')
const { load, restore, waitMode, shot, page, press, cmd, wait, save, info, arrive, inspect, reload } = t
try {
  await load()
  await restore(process.env.FROM || 'tests/存档/随潮普通-25-原作通关.json')
  if (!process.env.RESUME) {
    await waitMode('end')
    await shot('01-入口')
    await cmd('afterstation')
    await waitMode('play', 24000)
    await shot('02-站前', 1055)
    assert.equal((await info()).stage, 'walk')
    await arrive('ticket', true)
    await shot('04-窗口')
    await press('f')
    await waitMode('rail')
    await shot('05-乔姨', 710)
    await press('f')
    await shot('06-回答', 564)
    await press('f')
    await press('f')
    await shot('07-剪票', 896)
    await shot('08-还票', 1130)
    await press('f', 620)
    await press('f')
    await press('f')
    await waitMode('play')
    assert.ok((await info()).checked)
    await save('检票后')
    if (!process.env.FAST) {
      await inspect('mail', 2, '09-写信')
      assert.equal((await info()).reply, 2)
      await press('j')
      await shot('10-车票')
      await press('Escape')
      await inspect('tea', 1, '11-茶铺')
      await inspect('wheat', 1, '12-麦田')
      await inspect('engine', 1, '13-烟囱')
      await inspect('case', 1, '14-皮箱')
      await inspect('clock', 1, '15-时钟')
      await inspect('bench', 1, '16-木椅')
    }
    await arrive('board')
    await shot('17-车门')
    await arrive('aisle')
    await shot('18-车内')
    await save('门厅')
    if (!process.env.FAST) {
      await inspect('bag', 1, '19-行李架')
      await inspect('diner', 1, '20-餐车')
      await inspect('tail', 1, '21-尾窗')
    }
    await inspect('seat', 1, '22-入座')
    assert.equal((await info()).stage, 'seated')
    await save('临窗')
    await shot('23-坐好')
    await press('q')
    await shot('24-开窗', 937)
    await shot('25-开窗后', 1304)
    assert.ok((await info()).window > 0.995)
    await press('f')
    assert.equal((await info()).stage, 'travel')
  }
  if (!process.env.RESUME) {
    await wait(7300)
    await shot('26-车窗')
    await press('Escape')
    await waitMode('rail')
    const before = (await info()).elapsed
    await save('行驶中')
    await wait(380)
    assert.equal((await info()).elapsed, before)
    await reload()
    assert.ok(Math.abs((await info()).elapsed - before) < 0.95)
    assert.ok((await info()).open)
    await shot('27-继续乘车')
  }
  for (const [stamp, title] of [
    [13, '28-跨过麦田'],
    [19, '29-窗外反拍'],
    [27, '30-山村'],
    [35, '31-追尾'],
    [39, '32-脸旁的风'],
    [47, '33-看海'],
    [56, '34-挥别'],
    [63, '35-夜灯'],
  ]) {
    await page.waitForFunction((sec) => window.preview.game.data.rail.seconds >= sec, stamp, { timeout: 25000 })
    await shot(title, 106)
    if (stamp === 47) await press('c')
  }
  await page.waitForFunction(() => window.preview.game.data.rail.stage === 'arrival', null, { timeout: 8000 })
  await shot('36-到站', 1539)
  const end = await info()
  const photos = await page.evaluate(async () => {
    const r = window.preview.game.railway
    return (await r.host.store.list()).map((p) => p.place)
  })
  assert.ok(photos.includes('归乡途中'))
  assert.ok(end.photo)
  assert.equal(end.elapsed, 64)
  await save('到站')
  await press('f')
  await waitMode('end')
  await shot('37-原结局')
  assert.equal((await info()).original, end.original)
  assert.ok(!(await info()).enabled)
  console.log('完整行程', JSON.stringify(end))
  assert.deepEqual(t.issues, [])
} catch (e) {
  console.log('未通过', await info())
  await shot('断点', 20)
  await save('断点')
  throw e
} finally {
  await t.browser.close()
}
