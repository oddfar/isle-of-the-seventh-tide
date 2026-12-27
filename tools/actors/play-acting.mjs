import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { expedition } from '../expedition.mjs'
import { pinPreview } from '../buildings/pin-preview.mjs'

/** 真机按键检查主线表演。回放使用工程附带存档，逐场核对回放前后的存档文本。 */
process.env.ISLE_URL ??= 'http://127.0.0.1:5177/'
const t = await expedition('人物/实机表演复测')
const { page, wait, press, cmd, shot, state, waitMode } = t
const plan = process.env.SCENES?.split(',')
const wants = (id) => !plan || plan.includes(id)
const at = async (name, seconds, hide = false) => {
  await page.waitForFunction((time) => window.preview.game.films.t >= time, seconds, { timeout: 21000 })
  if (hide) await press('p', 16)
  console.log(
    name,
    await page.evaluate(() => {
      const { game, island } = window.preview
      return [game.films.id, game.films.t.toFixed(3), island.directorPose?.action || '']
    })
  )
  await shot(name, 0)
  if (hide) await press('p', 0)
}

async function coast() {
  await cmd('new')
  await t.advance()
  await waitMode('play')
  await t.walk('coconut')
  await press('f')
  await waitMode('talk')
  assert.equal((await state()).choice, 'coconut')
  await shot('初遇-青椰', 331)
  for (const name of ['初遇-椰汁', '初遇-捧起']) {
    const i = (await state()).index
    for (let n = 0; n < 3 && (await state()).index === i; n++) await press('f', 42)
    await shot(name, i ? 84 : 536)
  }
  for (const [age, name] of [
    [0.43, '初遇-碰唇'],
    [0.76, '初遇-喝下'],
    [1.46, '初遇-放下'],
    [2.62, '初遇-回眸'],
  ]) {
    await page.waitForFunction(
      (t) =>
        window.preview.island.directorPose?.action === 'drink' && window.preview.island.directorPose?.actionTime >= t,
      age
    )
    await shot(name, 0)
  }
  await t.advance()
  await waitMode('play')
  await page.waitForFunction(() => !window.preview.island.hero.root.getObjectByName('一捧椰汁')?.visible)
  // 先向前冲刺，越过小径上的落叶，停稳再走至婆婆面前。
  await page.keyboard.down('w')
  await page.keyboard.down('Shift')
  try {
    await page.waitForFunction(() => window.preview.player.speed > 4.7)
    await shot('海滩-冲刺', 0)
    await press('Space', 37)
    await page.waitForFunction(() => !window.preview.player.grounded)
    await shot('海滩-腾空', 43)
  } finally {
    await page.keyboard.up('Shift')
    await page.keyboard.up('w')
  }
  await page.waitForFunction(() => window.preview.player.grounded)
  await shot('海滩-落地', 32)
  await t.walk('granny')
  await press('f')
  await waitMode('talk')
  assert.equal((await state()).choice, 'granny')
  await shot('海滩-送鱼', 413)
  await shot('海滩-谈话', 623)
  for (const name of ['海滩-烤鱼', '海滩-生疑']) {
    const i = (await state()).index
    for (let n = 0; n < 3 && (await state()).index === i; n++) await press('f')
    await shot(name, 488)
  }
  await t.advance()
  await t.choose(1)
  await waitMode('film')
  await at('海滩-咬鱼', 0.847)
  await at('海滩-愣住', 1.431)
  await at('海滩-捂胸', 2.476)
  await at('海滩-跪地', 3.263)
  await waitMode('end')
  assert.equal((await state()).result, '11')
  await press('r')
  await waitMode('play')
  await t.walk('granny')
  await press('f')
  await waitMode('talk')
  await shot('海滩-再见', 764)
  await t.advance()
  await t.choose(2)
  await t.advance()
  await waitMode('play')
  await t.waitStage('fish')
}

async function replay(save, scenes) {
  if (!Object.keys(scenes).some(wants)) return
  const saved = await readFile('tests/存档/' + save + '.json', 'utf8')
  await page.evaluate((text) => localStorage.setItem('seventh-tide.v1', text), saved)
  await page.reload()
  await t.ready()
  await cmd('archive')
  await waitMode('archive')
  for (const [id, pictures] of Object.entries(scenes)) {
    if (!wants(id)) continue
    await cmd('fate-' + id)
    await cmd('replay-' + id)
    await waitMode('film', 22000)
    await page.waitForSelector('.replay-title')
    await press('h')
    for (const [sec, name] of pictures) await at(name, sec, true)
    await press('h', 42)
    await cmd('skip')
    await waitMode('archive', 15000)
    await wait(52)
    assert.equal(await page.evaluate(() => localStorage.getItem('seventh-tide.v1')), saved)
  }
}

async function truth() {
  await t.restore('tests/存档/支线通关-经过-indoor.json')
  await waitMode('play')
  await t.walk('indoor')
  await press('f')
  await waitMode('talk')
  await t.advance()
  const item = page
    .locator('.answer')
    .filter({ hasText: /斗篷|下午/ })
    .first()
  await item.click()
  await wait(336)
  assert.equal((await state()).choice, 'truth')
  await shot('药舍-对视', 320)
  for (const name of ['药舍-垂纱', '药舍-斜疤', '药舍-认出', '药舍-六十年']) {
    const i = (await state()).index
    for (let n = 0; n < 3 && (await state()).index === i; n++) await press('f')
    await shot(name, 935)
  }
}
try {
  await pinPreview(page)
  await t.load()
  if (wants('beach')) await coast()
  if (wants('truth')) await truth()
  await replay('重看-原作十场', {
    121: [
      [0.797, '夜宿-树影'],
      [1.598, '夜宿-睁眼'],
      [2.319, '夜宿-惊吓'],
    ],
    1222: [
      [0.826, '歧路-回身'],
      [1.144, '歧路-抬手'],
      [1.369, '歧路-格挡'],
      [2.371, '歧路-倒地'],
    ],
    122111: [
      [0.481, '蜡烛-举起'],
      [1.033, '蜡烛-挡脸'],
    ],
    122113: [
      [0.417, '短刀-拔出'],
      [0.984, '短刀-刺出'],
    ],
    1221121: [
      [1.515, '出海-坐船'],
      [3.023, '出海-沉船'],
    ],
    12211221: [
      [1.312, '归途-进站'],
      [8.176, '归途-停步'],
      [11.996, '归途-上车'],
    ],
  })
  await replay('重看-替潮', {
    keeper: [
      [0.239, '守岛-抬手'],
      [0.719, '守岛-挥手'],
      [1.272, '守岛-微笑'],
      [3.233, '守岛-目送'],
    ],
    exchange: [
      [0.718, '镜中-握手'],
      [1.379, '镜中-相视'],
      [2.16, '镜中-开光'],
      [2.35, '镜中-衣纹'],
      [2.615, '镜中-披衣'],
      [2.819, '镜中-松手前'],
      [2.926, '镜中-松手后'],
      [3.646, '镜中-挥手'],
      [4.526, '镜中-前行'],
      [5.694, '镜中-贝壳'],
      [6.496, '镜中-走进光中'],
      [7.935, '镜中-归乡'],
      [10.9, '镜中-倒影'],
    ],
  })
  await replay('携鹿归乡-携鹿归乡', {
    dawn: [
      [1.713, '同行-进站'],
      [6.318, '同行-牵手'],
      [7.996, '同行-相视'],
      [10.482, '同行-回答'],
      [12.703, '同行-上车'],
    ],
  })
  assert.deepEqual(t.issues, [])
} catch (error) {
  await shot('实机异常', 31).catch(() => {})
  throw error
} finally {
  await t.browser.close()
}
