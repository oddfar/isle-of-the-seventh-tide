import assert from 'node:assert/strict'
import { expedition } from '../expedition.mjs'

// 在临时浏览器上下文中用真实按键走到三处钓点、收线、翻阅鱼谱并放生。只读取开发版调试状态。
process.env.DIR ||= '临时/植物/逐浪实机'
process.env.ISLE_URL ||= 'http://127.0.0.1:5177/'
const test = await expedition('逐浪实机')
const { page, press, shot, waitMode, wait, walk, save } = test
const species = ['silver', 'coral', 'chime', 'veil', 'mist', 'moon']
const sites = ['angleBay', 'angleLake', 'angleEast']
const snapshot = () =>
  page.evaluate(() => {
    const g = window.preview.game,
      s = g.angling,
      q = s?.flow
    return {
      mode: g.mode,
      page: s?.page,
      kind: q?.kind,
      charge: q?.charge,
      assist: q?.assist,
      phase: q?.phase,
      progress: q?.progress,
      age: q?.age,
      book: g.data.memory.angling,
    }
  })
async function phase(name, delay = 0) {
  await page.waitForFunction(
    ([p, t]) => {
      const f = window.preview.game.angling?.flow
      return f?.phase === p && f.age >= t
    },
    [name, delay],
    { timeout: 13500 }
  )
}

async function gauge(name) {
  const info = await page.evaluate(() => {
    const { game, island: w, player } = window.preview
    const v = game.angling.view
    const pos = player.pos.clone()
    const area = document.getElementById('fish-prize').getBoundingClientRect()
    const xy = [Infinity, Infinity, -Infinity, -Infinity]
    let n = 0,
      hidden = 0
    v.record.traverse((piece) => {
      if (!piece.isSkinnedMesh) return
      const surface = piece.geometry.attributes.position
      for (let i = 0; i < surface.count; i++) {
        piece
          .applyBoneTransform(i, pos.fromBufferAttribute(surface, i))
          .applyMatrix4(piece.matrixWorld)
          .project(w.camera)
        const x = (0.5 + 0.5 * pos.x) * innerWidth,
          y = (0.5 - 0.5 * pos.y) * innerHeight
        n++
        if (x > area.left && x < area.right && y > area.top && y < area.bottom) hidden++
        xy[0] = Math.min(xy[0], x)
        xy[1] = Math.min(xy[1], y)
        xy[2] = Math.max(xy[2], x)
        xy[3] = Math.max(xy[3], y)
      }
    })
    const line = v.thread.mesh,
      points = line.geometry.attributes.position
    const a = pos.clone().fromBufferAttribute(points, points.count - 2)
    const b = pos.clone().fromBufferAttribute(points, points.count - 1)
    const end = a.lerp(b, 0.5).applyMatrix4(line.matrixWorld)
    const gap = v.fish.mouth.getWorldPosition(pos).distanceTo(end) * 1000
    return {
      投影范围: xy.map(Math.round),
      信息板: [area.left, area.top, area.right, area.bottom].map(Math.round),
      遮挡率: +(hidden / n).toFixed(3),
      线端误差毫米: +gap.toFixed(5),
    }
  })
  console.log('镜头复核', name, JSON.stringify(info))
}

async function cast(i) {
  const name = species[i]
  await phase('ready')
  await page.keyboard.down('Space')
  await page.waitForFunction((q) => window.preview.game.angling.flow.charge >= q, i % 2 ? 0.716 : 0.169)
  await page.keyboard.up('Space')
  await phase('wait', 0.34)
  assert.equal((await snapshot()).kind, name)
  if (i === 0 || i === 4) await shot(name + '-候鱼', 0)
  await phase('reel')
  await page.keyboard.down('Space')
  try {
    await phase('reel', 0.54)
    await shot(name + '-收线', 0)
    await phase('land', 1.17)
  } finally {
    await page.keyboard.up('Space')
  }
  const result = await snapshot()
  assert.ok(result.book[name]?.longest > 0)
  await shot(name + '-相遇', 133)
  await gauge(name)
  await press('j', 416)
  assert.equal((await snapshot()).page, 'journal')
  await press(String(i + 1), 331)
  await shot(name + '-鱼谱', 177)
  await press('j', 197)
  await press('Space', 213)
  await shot(name + '-放生', 26)
  await phase('ready')
  await save('经过-' + name)
}
try {
  await page.routeWebSocket(/^ws:\/\/127\.0\.0\.1:5177\//, () => {})
  await page.addInitScript((low) => {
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
    )
  }, Boolean(process.env.LOW))
  if (process.env.WIDTH)
    await page.setViewportSize({ width: Number(process.env.WIDTH), height: Number(process.env.HEIGHT) })
  await test.start()
  for (let j = Number(process.env.START || 0); j < Number(process.env.END || 3); j++) {
    await walk(sites[j])
    await shot(sites[j] + '-钓点', 121)
    await press('f')
    await waitMode('angling')
    await phase('ready')
    await wait(361)
    if (!(await snapshot()).assist) await press('b')
    assert.ok((await snapshot()).assist)
    if (!process.env.FAR) await cast(j * 2)
    if (!process.env.NEAR) await cast(j * 2 + 1)
    await press('Escape')
    await waitMode('play')
    await save('离开-' + sites[j])
  }
  console.log('记录', await snapshot())
  console.log('浏览器异常', test.issues)
} catch (e) {
  console.error('现场状态', await snapshot().catch(() => ({})))
  await shot('中途检查', 0).catch(() => {})
  throw e
} finally {
  await test.browser.close()
}
