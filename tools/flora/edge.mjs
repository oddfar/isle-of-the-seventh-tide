import { chromium } from 'playwright'
import { writeFile, mkdir } from 'node:fs/promises'

// 在同一台摄影机和同一帧内比较色彩插值方式。只读独立巡检页，无存档。
const browser = await chromium.launch({ channel: 'chrome', headless: true })
const page = await browser.newPage({ viewport: { width: 864, height: 486 }, deviceScaleFactor: 1 })
await page.routeWebSocket(/^ws:\/\/127\.0\.0\.1:5177\//, () => {})
page.on('pageerror', (err) => {
  console.error(err)
  process.exitCode = 1
})
page.on('console', (m) => {
  if (m.type() === 'error') {
    console.error(m.text())
    process.exitCode = 1
  }
})
const dir = '临时/植物/巡岛'
const results = []
try {
  await mkdir(dir, { recursive: true })
  await page.goto('http://127.0.0.1:5177/tools/flora/island-audit.html?' + (process.env.QUERY ?? ''))
  await page.waitForFunction(() => window.islandAudit)
  for (const name of [
    'opening',
    'opening-night',
    'lane-6',
    'lane-11',
    'lane-13',
    'go-angleLake',
    'go-overlook',
    'go-mirror',
    'rush-4-back',
    'see-deerLake-1',
  ]) {
    const row = await page.evaluate((name) => {
      const { world: w } = window.islandAudit
      window.floraPreview.view(name, 4.71)
      const gl = w.renderer.getContext()
      const width = gl.drawingBufferWidth,
        height = gl.drawingBufferHeight
      const old = new Uint8Array(width * height * 4),
        now = old.slice()
      const get = (out) => {
        w.renderer.render(w.scene, w.camera)
        gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, out)
      }
      const restore = []
      const seen = new Set()
      for (const obj of w.flora.root.children) {
        const mat = obj.material
        if (seen.has(mat)) continue
        seen.add(mat)
        const compile = mat.onBeforeCompile,
          key = mat.customProgramCacheKey
        restore.push(() => {
          mat.onBeforeCompile = compile
          mat.customProgramCacheKey = key
          mat.needsUpdate = true
        })
        mat.onBeforeCompile = function (shader, renderer) {
          compile.call(mat, shader, renderer)
          shader.vertexShader = shader.vertexShader.replace('centroid varying vec4 vColor', 'varying vec4 vColor')
          shader.fragmentShader = shader.fragmentShader.replace('centroid varying vec4 vColor', 'varying vec4 vColor')
        }
        mat.customProgramCacheKey = () => key.call(mat) + '-试验色'
        mat.needsUpdate = true
      }
      get(old)
      for (const fn of restore) fn()
      get(now)
      const lum = (img, i) => img[i] * 0.25 + img[i + 1] * 0.6 + img[i + 2] * 0.15
      let differs = 0,
        light = 0,
        dark = 0,
        worse = 0,
        better = 0,
        max = 0
      const spike = (i, img) => {
        const x = lum(img, i)
        const adjacent = [lum(img, i - 4), lum(img, i + 4), lum(img, i - width * 4), lum(img, i + width * 4)]
        return Math.max(Math.min(...adjacent) - x, x - Math.max(...adjacent), 0)
      }
      for (let y = 1; y < height - 1; y++)
        for (let x = 1; x < width - 1; x++) {
          const i = (y * width + x) * 4
          const l = lum(now, i) - lum(old, i)
          if (Math.abs(l) < 10) continue
          differs++
          if (l > 35) light++
          if (l < -35) dark++
          const a = spike(i, old),
            b = spike(i, now)
          if (a - b > 25) better++
          if (b - a > 25) worse++
          max = Math.max(max, Math.abs(l))
        }
      return { name, differs, light, dark, better, worse, max: Math.round(max) }
    }, name)
    results.push(row)
    console.log(JSON.stringify(row))
  }
  await writeFile(dir + '/边缘检查.json', JSON.stringify(results, null, 2))
} finally {
  await browser.close()
}
