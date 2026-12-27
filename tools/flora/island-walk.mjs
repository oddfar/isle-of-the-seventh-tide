import { expedition } from '../expedition.mjs'
import assert from 'node:assert/strict'

// 每次都打开独立临时浏览器上下文。只读公开演示状态，使用真实按键，不修改角色位置与故事变量。
process.env.DIR = '临时/植物/巡岛/' + (process.env.PREFIX || '实走')
process.env.ISLE_URL = 'http://127.0.0.1:5177/'
const t = await expedition('实走')
const { page, load, restore, state, shot, press, waitMode, wait, walk, advance } = t
const saves = {
  rush: '绳栏真相-经过-shore',
  hunted: '随潮普通-15-追逐',
  lake: '逐浪甲-停针湖-已放生',
  bay: '逐浪甲-白沙湾-已放生',
  east: '逐浪甲-星砂礁-已放生',
  home: '潮后散步一-带走线索',
  sea: '归航灯-经过-moor',
  whale: '海试二-经过-north',
}
const saved = async (name) => {
  await restore('tests/存档/' + saves[name] + '.json')
  await waitMode('play')
}
const begin = async () => {
  await t.cmd('new')
  await advance()
  await waitMode('play')
}
const inspect = async (name) => {
  await walk(name)
  assert.equal((await state()).near, name)
  await press('f')
  await waitMode('talk')
  const s = await shot(name + '-对白', 370)
  assert.equal(s.choice, name)
  if (process.env.PHONE) {
    const from = page.viewportSize()
    await page.setViewportSize({ width: 390, height: 844 })
    await shot(name + '-竖屏', 175)
    await page.setViewportSize(from)
  }
  await advance()
  await waitMode('play')
}
const parts = {
  async start() {
    await begin()
    await shot('初醒', 350)
    await inspect('coconut')
    await inspect('bell')
    await walk('granny')
    await shot('风铃坡', 235)
  },
  async net() {
    await begin()
    await inspect('coconut')
    await walk('granny')
    await press('f')
    await waitMode('talk')
    await advance()
    await t.choose(2)
    await advance()
    await waitMode('play')
    assert.equal((await state()).stage, 'fish')
    await walk('fish')
    await shot('白沙湾-浅滩', 91)
    await press('Escape')
    await waitMode('pause')
    await t.save('白沙湾-等鱼')
    await press('Escape')
    await waitMode('play')
    await press('f')
    await waitMode('talk')
    await advance()
    await t.choose(1)
    await waitMode('fishing')
    const from = page.viewportSize()
    await shot('摸鱼-横屏', 640)
    await page.setViewportSize({ width: 390, height: 844 })
    await shot('摸鱼-竖屏', 240)
    await page.setViewportSize({ width: 844, height: 390 })
    await shot('摸鱼-窄屏', 213)
    await page.setViewportSize(from)
    const start = await page.evaluate(() => window.preview.game.misses)
    await page.waitForFunction(() => window.preview.game.fishValue < 0.134)
    await press('f', 54)
    assert.equal(await page.evaluate(() => window.preview.game.misses), start + 1)
    await shot('摸鱼-失手', 194)
    await page.waitForFunction(() => Math.abs(window.preview.game.fishValue - 0.5) < 0.088)
    await press('f')
    await waitMode('talk')
    const s = await shot('摸鱼-捞起', 322)
    assert.equal(s.choice, 'catch')
    await advance()
    await waitMode('play')
    assert.equal((await state()).stage, 'cook')
  },
  async rush() {
    await saved('rush')
    const s = await state()
    assert.equal(s.stage, 'rush')
    await page.keyboard.down('w')
    await page.keyboard.down('e')
    await shot('夜奔-回头', 560)
    const rear = await page.evaluate(() => window.preview.rig.viewHeading)
    assert.ok(Math.abs(rear - s.heading) > 2.7)
    assert.ok((await state()).pz < s.pz - 1.08)
    await page.keyboard.up('e')
    await press('q', 357)
    await page.keyboard.up('w')
    await shot('夜奔-复位', 214)
    assert.ok(Math.abs((await page.evaluate(() => window.preview.rig.viewHeading)) - s.heading) < 0.035)
    await walk('meet', { halt: false })
    await advance()
    await waitMode('play')
    const end = await shot('夜奔-风铃坡', 225)
    assert.equal(end.stage, 'trust')
  },
  async hunted() {
    await saved('hunted')
    assert.equal((await state()).stage, 'hunted')
    await page.keyboard.down('e')
    await shot('雾夜木棚-回头', 689)
    await page.keyboard.up('e')
    await shot('雾夜木棚-复位', 344)
    await press('f', 208)
    await shot('雾夜木棚-背包', 140)
  },
  async objects() {
    await saved('lake')
    await inspect('grave')
    await saved('home')
    await inspect('oath')
    await saved('east')
    await inspect('token')
  },
  async fishing() {
    for (const key of ['lake', 'east', 'bay']) {
      await saved(key)
      await shot(key + '-钓具', 237)
      await press('f')
      await waitMode('angling')
      await shot(key + '-垂钓', 406)
      await press('Escape')
      await waitMode('play')
    }
  },
  async marine() {
    for (const key of ['sea', 'whale']) {
      await restore('tests/存档/' + saves[key] + '.json')
      const boat = key === 'sea'
      if (boat) await page.keyboard.down('w')
      try {
        await page.waitForFunction(
          (k) => window.preview.game.sailing?.creatures?.landmark().some((l) => l.id === k),
          boat ? 'dolphin' : 'whale',
          { timeout: 12000 }
        )
        await shot(boat ? '航海-逐浪' : '航海-鲸背', boat ? 290 : 655)
      } finally {
        if (boat) await page.keyboard.up('w')
      }
    }
  },
}

try {
  await page.routeWebSocket(/^ws:\/\/127\.0\.0\.1:5177\//, () => {})
  await page.addInitScript(
    (low) =>
      localStorage.setItem(
        'seventh-tide.prefs',
        JSON.stringify({
          master: 0.7,
          music: 0.57,
          fx: 0.8,
          muted: true,
          sensitivity: 1,
          inverted: false,
          reduce: false,
          scare: true,
          guide: true,
          captions: true,
          quality: low ? 'low' : 'high',
        })
      ),
    Boolean(process.env.LOW)
  )
  await page.setViewportSize({ width: Number(process.env.WIDTH ?? 960), height: Number(process.env.HEIGHT ?? 540) })
  await load()
  for (const name of process.argv.length > 2 ? process.argv.slice(2) : ['start', 'rush', 'hunted']) {
    if (!parts[name]) throw new Error('未识别复跑项目 ' + name)
    await parts[name]()
    await wait(150)
  }
  assert.deepEqual(t.issues, [])
} catch (e) {
  await shot('断点', 0).catch(() => {})
  throw e
} finally {
  await t.browser.close()
}
