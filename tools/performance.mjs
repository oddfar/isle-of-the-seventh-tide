import { makeSession } from './session.mjs'
import { writeFile, mkdir } from 'node:fs/promises'
import path from 'node:path'
import assert from 'node:assert/strict'
const dir = process.env.DIR || '临时/性能'
const report = []
const plans = [
  ['日常', 1366, 768, 1, 'high'],
  ['清晰', 1920, 1080, 1, 'high'],
  ['省电', 1366, 768, 1, 'low'],
  ['手机横向', 844, 390, 2, 'auto'],
]
for (const [name, width, height, dpr, quality] of plans) {
  if (process.env.ONLY && !process.env.ONLY.split(',').includes(name)) continue
  const t = await makeSession({
    url: process.env.ISLE_URL || 'http://127.0.0.1:4188/',
    width,
    height,
    dpr,
    dir,
    touch: name.includes('手机'),
  })
  const { page, load, wait, press, cmd, advance, waitMode } = t
  try {
    await page.addInitScript(
      (q) => localStorage.setItem('seventh-tide.prefs', JSON.stringify({ quality: q })),
      quality
    )
    const start = Date.now()
    await load()
    const startup = Date.now() - start
    await cmd('new')
    await advance()
    await waitMode('play')
    await wait(830)
    const frame = await page.evaluate(async () => {
      const { island: w, render: r } = window.preview
      const samples = []
      const begin = performance.now()
      let prev = begin
      do {
        await new Promise((resolve) => requestAnimationFrame(resolve))
        const now = performance.now()
        samples.push(now - prev)
        prev = now
      } while (prev - begin < Number(4700) && samples.length < 340)
      samples.shift()
      samples.sort((a, b) => a - b)
      const pc = (t) => Math.round(samples[Math.floor((samples.length - 1) * t)] * 10) / 10
      const fps = Math.round((samples.length * 10000) / samples.reduce((x, y) => x + y, 0)) / 10
      const canvas = r.domElement
      const info = {
        fps,
        median: pc(0.5),
        p95: pc(0.95),
        p99: pc(0.99),
        dpr: devicePixelRatio,
        w: canvas.width,
        h: canvas.height,
        calls: r.info.render.calls,
        tris: r.info.render.triangles,
        ...r.info.memory,
        programs: r.info.programs.length,
      }
      const sheets = []
      w.scene.traverseVisible((o) => {
        if (!o.geometry || !o.material || !o.material.visible) return
        const n =
          (Math.min(o.geometry.drawRange.count, o.geometry.index?.count || o.geometry.attributes.position.count) /
            3) *
          (o.count ?? 1)
        if (n < 18000) return
        sheets.push([o.name || o.parent?.name || '图元', Math.round(n), o.count || 1])
      })
      return { ...info, drawn: sheets.sort((a, b) => b[1] - a[1]).slice(0, 20) }
    })
    await page.screenshot({ path: path.join(dir, name + '.png') })
    console.log(JSON.stringify({ name, startup, ...frame }))
    report.push({ name, startup, ...frame })
    assert.deepEqual(t.issues, [])
  } finally {
    await t.browser.close()
  }
}
await writeFile(path.join(dir, '帧采样.json'), JSON.stringify(report, null, 2))
