import { makeSession } from '../session.mjs'
import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'

// 先运行 PREFIX=鱼湾改后 node tools/flora/island-walk.mjs net，在白沙湾沿岸自动生成这个断点。
const source = process.env.FROM || '临时/植物/巡岛/鱼湾改后/白沙湾-等鱼.json'
const text = await readFile(source, 'utf8')
const sizes = process.env.SIZES || '390x844 844x390 320x568 667x375 568x320 768x1024 1024x768'
const dir = '临时/植物/巡岛/' + (process.env.PREFIX || '触摸')
const t = await makeSession({ url: 'http://127.0.0.1:5177/', width: 390, height: 844, dir, touch: true })
const { page, load, shot, waitMode, wait } = t
const tap = async (id) =>
  page
    .locator('[data-cmd="' + id + '"]:visible')
    .first()
    .tap()
async function look() {
  return await page.evaluate(() => {
    const w = window.preview.island
    const cam = w.camera
    const mesh = w.props.root.getObjectByName('银鳞月尾鱼 · 鱼群')
    const p = window.preview.player.pos.clone()
    const m = cam.matrixWorld.clone()
    const beat = mesh.geometry.attributes.tailBeat
    const body = mesh.geometry.attributes.position
    const title = document.querySelector('.fishing article .overline').getBoundingClientRect()
    const bar = document.querySelector('.fish-track').getBoundingClientRect()
    const button = document.querySelector('[data-cmd="grab"]').getBoundingClientRect()
    const hint = document.querySelector('#fish-tip').getBoundingClientRect()
    const h = document.querySelector('.fishing article h2').getBoundingClientRect()
    const bounds = [title, h, bar, button, hint].filter((b) => b !== title || b.height > 0)
    const shown = (b) =>
      b.width > 0 &&
      b.height > 0 &&
      b.left > -0.5 &&
      b.top > -0.5 &&
      b.right <= innerWidth + 0.5 &&
      b.bottom <= innerHeight + 0.5
    let visible = 0,
      overlap = 0,
      heading = 0
    const boxes = []
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, m)
      const box = [Infinity, Infinity, -Infinity, -Infinity]
      let near = 0
      for (let j = 0; j < body.count; j += 2) {
        p.fromBufferAttribute(body, j)
        const u = Math.max(0, (p.z + 8) / 28.4)
        p.x += u * u * beat.getY(i) * Math.sin(beat.getX(i) - u * 3.83)
        p.y -= p.z * p.z * beat.getZ(i)
        p.applyMatrix4(m)
        if (p.y < mesh.geometry.attributes.surfacePlane.getX(i) - 0.012) continue
        p.project(cam)
        const x = (p.x * 0.5 + 0.5) * innerWidth,
          y = (0.5 - 0.5 * p.y) * innerHeight
        near++
        box[0] = Math.min(box[0], x)
        box[2] = Math.max(box[2], x)
        box[1] = Math.min(box[1], y)
        box[3] = Math.max(box[3], y)
      }
      if (!near) continue
      const hits = (r) => r.left < box[2] && r.right > box[0] && r.top < box[3] && r.bottom > box[1]
      if (hits(title)) heading++
      if (hits(h) || hits(bar) || hits(button)) overlap++
      if (box[0] >= 0 && box[2] <= innerWidth && box[1] >= 0 && box[3] < bounds[0].top) visible++
      boxes.push(box.map(Math.round))
    }
    return {
      visible,
      boxes,
      heading,
      overlap,
      ui: bounds.map((b) => [b.top, b.bottom, Number(shown(b))].map(Math.round)),
      inBounds: bounds.every(shown),
      count: mesh.count,
    }
  })
}
try {
  await page.routeWebSocket(/^ws:\/\/127\.0\.0\.1:5177\//, () => {})
  await page.addInitScript((text) => {
    localStorage.setItem('seventh-tide.v1', text)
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
        quality: 'low',
      })
    )
  }, text)
  await load()
  assert.ok(await page.evaluate(() => matchMedia('(pointer:coarse)').matches))
  await tap('continue')
  await waitMode('play')
  await shot('触屏-浅滩', 221)
  await tap('interact')
  await waitMode('talk')
  await wait(180)
  await page.locator('.more').tap()
  await tap('choice-0')
  await waitMode('fishing')
  await wait(540)
  let problems = 0
  for (const name of sizes.split(' ')) {
    const [width, height] = name.split('x').map(Number)
    await page.setViewportSize({ width, height })
    await wait(229)
    const result = await look()
    await shot('触屏-' + name, 0)
    console.log(JSON.stringify(result))
    if (!result.inBounds || !result.visible || result.overlap || result.count !== 6) problems++
  }
  await page.setViewportSize({ width: 390, height: 844 })
  await wait(230)
  for (let i = 0; i < 3 && (await t.mode()) === 'fishing'; i++) {
    await page.waitForFunction(() => Math.abs(window.preview.game.fishValue - 0.5) < 0.088)
    await tap('grab')
    await wait(190)
  }
  await waitMode('talk')
  const s = await shot('触屏-捞起', 153)
  assert.equal(s.choice, 'catch')
  await page.locator('.more').tap()
  await wait(170)
  await page.locator('.more').tap()
  await waitMode('play')
  assert.equal((await t.state()).stage, 'cook')
  assert.deepEqual(t.issues, [])
  assert.equal(problems, 0)
} catch (e) {
  await shot('断点', 0).catch(() => {})
  throw e
} finally {
  await t.browser.close()
}
