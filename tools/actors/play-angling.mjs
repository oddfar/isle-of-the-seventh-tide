import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
import { expedition } from '../expedition.mjs'
import { pinPreview } from '../buildings/pin-preview.mjs'

/** 真机从地面步行到钓点，实际使用按键抛竿、收线和放生。在每段镜头额外核对竹竿尖与鱼线起点。 */
process.env.ISLE_URL ??= 'http://127.0.0.1:5177/'
const t = await expedition('人物/逐浪实钓')
const { page, press, shot, waitMode } = t
const sites = (process.env.SITES ?? 'angleBay').split(',')
const start = (phase, after = 0.01) =>
  page.waitForFunction(
    ([name, point]) => {
      const q = window.preview.game.angling?.flow
      return q?.phase === name && q.age >= point
    },
    [phase, after],
    { timeout: 18700 }
  )
const stamp = async (name) => {
  const mark = await page.evaluate(() => {
    const { game, island } = window.preview
    const { view, flow: q } = game.angling
    const tip = island.hero.rodTip
    const gap = tip.getWorldPosition(tip.position.clone()).distanceTo(view.tip)
    return {
      phase: q.phase,
      kind: q.kind,
      age: +q.age.toFixed(3),
      tension: +q.tension.toFixed(3),
      charge: q.charge,
      turns: q.turns,
      angle: island.hero.root.getObjectByName('偏心铜摇臂与梨木钮').rotation.x,
      view: view.lens,
      rod: tip.visible,
      gap,
    }
  })
  assert.ok(mark.rod && mark.gap < 1e-5, '鱼线和竿尖脱离')
  if (mark.phase === 'reel' && mark.turns !== undefined)
    assert.ok(Math.abs(mark.turns * Math.PI * 2 - mark.angle) < 0.00001, '摇柄没有跟上实际转数')
  console.log(name, JSON.stringify(mark))
  await shot(name, 0)
  return mark
}
async function failures() {
  await page.keyboard.down('Space')
  await page.waitForFunction(() => window.preview.game.angling.flow.charge > 0.991)
  await press('p', 0)
  await page.keyboard.up('Space')
  await t.wait(524)
  await stamp('暂停回落')
  await press('p')
  for (const kind of ['late', 'snap', 'slack']) {
    await press('Space')
    await start('bite')
    if (kind === 'snap') {
      await page.keyboard.down('Space')
      await start('reel', 0.322)
      await stamp('持续拉满')
    } else if (kind === 'slack') {
      await press('Space')
      await start('reel', 0.635)
      await stamp('持续松线')
    }
    await start('missed', 0.091)
    await page.keyboard.up('Space')
    await stamp({ late: '迟起竿', snap: '拉断线', slack: '脱钩' }[kind])
    const reason = await page.evaluate(() => window.preview.game.angling.flow.miss)
    assert.equal(reason, kind)
    await start('missed', 0.635)
    await press('f')
    await start('ready', 0.052)
  }
}

try {
  await pinPreview(page)
  await t.start()
  for (const [index, site] of sites.entries()) {
    await t.walk(site)
    await t.save(site + '-钓点')
    await press('f')
    await waitMode('angling', 18000)
    await press('t')
    if (process.env.TRIAL && !index) await failures()
    if (!index) await press('b')
    await stamp(site + '-01持竿')
    await page.keyboard.down('Space')
    if (!process.env.SHORT) {
      await page.waitForFunction(() => window.preview.game.angling.flow.charge > 0.958)
      await stamp(site + '-02扬竿')
    }
    await page.keyboard.up('Space')
    await start('cast', 0.168)
    await stamp(site + '-03挥竿')
    await start('wait', 0.34)
    await stamp(site + '-04等候')
    await press('t')
    await start('bite')
    await stamp(site + '-05咬钩')
    await start('hook', 0.019)
    await stamp(site + '-06挑竿')
    await press('t')
    await start('reel', 0.13)
    await page.keyboard.down('Space')
    await start('reel', 1.33)
    await stamp(site + '-07收线')
    await page.keyboard.up('Space')
    await t.wait(127)
    const turns = await page.evaluate(
      () => window.preview.island.hero.root.getObjectByName('偏心铜摇臂与梨木钮').rotation.x
    )
    await t.wait(352)
    const stopped = await stamp(site + '-08停轮')
    assert.ok(Math.abs(turns - stopped.angle) < 0.00001, '松开收线键后，摇柄仍在主动旋转')
    await page.keyboard.down('Space')
    await start('land', 1.281)
    await page.keyboard.up('Space')
    await stamp(site + '-09鱼获')
    await press('c')
    await page.waitForFunction(() => window.preview.game.angling.print.includes('已拍下'))
    const photo = await page.evaluate(async () => {
      const { game } = window.preview
      const [snap] = await game.angling.host.store.list()
      if (!snap || snap.temporary) throw Error('鱼获照片没有持久保存')
      const data = await new Promise((resolve) => {
        const file = new FileReader()
        file.onload = () => resolve(file.result)
        file.readAsDataURL(snap.original)
      })
      return { data, place: snap.place, time: snap.time, width: snap.width, height: snap.height }
    })
    await writeFile(t.dir + '/' + site + '-实拍.jpg', Buffer.from(photo.data.split(',')[1], 'base64'))
    console.log('相册', photo.time, photo.place, photo.width, photo.height)
    await press('f', 0)
    await start('release', 0.279)
    await stamp(site + '-10放生')
    await start('ready', 0.163)
    await press('Escape')
    await waitMode('play')
    await page.waitForFunction(() => !window.preview.island.hero.rodTip.visible)
    await shot(site + '-11收竿', 126)
  }
  assert.deepEqual(t.issues, [])
  console.log('实钓完成，退出后竹竿隐藏，鱼线与竿尖一致。')
} catch (error) {
  await shot('现场', 25).catch(() => {})
  throw error
} finally {
  await t.browser.close()
}
