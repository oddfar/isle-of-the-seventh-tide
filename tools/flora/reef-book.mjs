import { expedition } from '../expedition.mjs'
import assert from 'node:assert/strict'

// 全六种鱼存档由 reef-play.mjs 真实按键取得。不同窗口比例下旋转模型，复核有无越界和文字遮挡。
process.env.DIR ||= '临时/植物/鱼谱布局'
process.env.ISLE_URL ||= 'http://127.0.0.1:5177/'
process.env.FROM ||= '临时/植物/逐浪实机/离开-angleEast.json'
const t = await expedition('鱼谱布局')
const { page, press, shot, waitMode, wait } = t
const sizes = (process.env.SIZES || '1280x720 768x768 414x844 844x390 320x568 1024x768 928x924').split(' ')
const kinds = ['silver', 'coral', 'chime', 'veil', 'mist', 'moon']
const spin = Number(process.env.SPIN || 0)
async function probe() {
  return await page.evaluate(() => {
    const session = window.preview.game.angling
    const pool = session.pool,
      cam = pool.camera
    const root = pool.model.root
    const info = document.querySelector('.fish-journal article').getBoundingClientRect()
    const heading = document.querySelector('.fish-journal header').getBoundingClientRect()
    const buttons = document.querySelector('.fish-journal nav').getBoundingClientRect()
    let x0 = 1,
      y0 = 1,
      x1 = 0,
      y1 = 0,
      n = 0,
      hidden = 0,
      offscreen = 0
    const p = root.position.clone()
    root.traverse((piece) => {
      if (!piece.isSkinnedMesh) return
      const surface = piece.geometry.attributes.position
      for (let i = 0; i < surface.count; i += 3) {
        piece.applyBoneTransform(i, p.fromBufferAttribute(surface, i)).applyMatrix4(piece.matrixWorld).project(cam)
        const x = 0.5 + 0.5 * p.x,
          y = 0.5 - 0.5 * p.y
        n++
        if (
          x * innerWidth > info.left &&
          x * innerWidth < info.right &&
          y * innerHeight > info.top &&
          y * innerHeight < info.bottom
        )
          hidden++
        if (x < 0 || x > 1 || y < 0 || y > 1) offscreen++
        x0 = Math.min(x, x0)
        x1 = Math.max(x, x1)
        y0 = Math.min(y, y0)
        y1 = Math.max(y, y1)
      }
    })
    return {
      kind: session.current,
      box: [x0, y0, x1, y1].map((a) => +a.toFixed(3)),
      cover: +(hidden / n).toFixed(4),
      cut: +(offscreen / n).toFixed(4),
      header: +(heading.bottom / innerHeight).toFixed(3),
      nav: +(buttons.top / innerHeight).toFixed(3),
    }
  })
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
  await t.start()
  await waitMode('play')
  await press('f')
  await waitMode('angling')
  await press('j', 377)
  let problems = 0
  for (const size of sizes) {
    const [width, height] = size.split('x').map(Number)
    await page.setViewportSize({ width, height })
    await wait(277)
    for (const i of [0, 1, 2, 3, 4, 5]) {
      await press(String(i + 1), 127)
      const kind = kinds[i]
      const first = await probe()
      assert.equal(first.kind, kind)
      let cover = first.cover,
        cut = first.cut
      if (spin) {
        const panel = await page.locator('#fish-rotate').boundingBox()
        const x = panel.x + panel.width * 0.1,
          y = panel.y + panel.height * 0.52
        await page.mouse.move(x, y)
        await page.mouse.down()
        for (let j = 1; j <= spin; j++) {
          await page.mouse.move(x + (493.7 * j) / spin, y)
          await wait(67)
          const b = await probe()
          cover = Math.max(cover, b.cover)
          cut = Math.max(cut, b.cut)
        }
        await page.mouse.up()
      }
      console.log(size, kind, JSON.stringify(first), { cover, cut })
      if (cover > 0 || cut > 0) problems++
      if (process.env.ALL || i === 5 || cover > 0 || cut > 0) await shot(size + '-' + kind, 0)
    }
  }
  console.log('遮挡与越界', problems, '浏览器异常', t.issues)
} finally {
  await t.browser.close()
}
