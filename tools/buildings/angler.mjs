import { chromium } from 'playwright'
import { pinPreview } from './pin-preview.mjs'
import { mkdir, writeFile, readFile } from 'node:fs/promises'
import path from 'node:path'

const folder = path.resolve(import.meta.dirname, '../../临时/建筑', process.env.PREVIEW_DIR || '钓点勘测')
await mkdir(folder, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome', headless: true })
const width = Number(process.env.VIEW_WIDTH || 832)
const height = Number(process.env.VIEW_HEIGHT || Math.round((width * 9) / 16))
const page = await browser.newPage({ viewport: { width, height } })
try {
  await pinPreview(page)
  page.on('pageerror', (e) => {
    console.error(e)
    process.exitCode = 1
  })
  page.on('console', (m) => {
    if (m.type() === 'error') console.log(m.text())
  })
  await page.goto('http://127.0.0.1:5177/tools/buildings/angling.html' + (process.env.LOW ? '?low' : ''))
  await page.waitForFunction(() => window.renderSite && window.island.scene.getObjectByName('逐浪垂钓·三处钓场'))
  const grid = path.join(folder, '水域.json')
  let rows
  if (process.env.FINAL)
    rows = await page.evaluate(() =>
      Object.entries(window.sites).map(([id, p]) => ({ id, spots: [{ ...p, hide: true }] }))
    )
  else if (process.env.READ) rows = JSON.parse(await readFile(grid, 'utf8'))
  else {
    rows = await page.evaluate(() => ['bay', 'lake', 'east'].map(window.scan))
    await writeFile(grid, JSON.stringify(rows, null, 2))
    for (const row of rows) {
      console.log(row.id, row.n)
      row.spots.forEach((v, i) =>
        console.log(
          i,
          v.x,
          v.z,
          v.yaw,
          '高',
          v.y,
          '深',
          v.min,
          '路',
          v.path,
          '坡',
          v.grade,
          '原',
          v.old,
          '船',
          v.cutter,
          '区',
          v.label
        )
      )
    }
  }
  const names = process.argv.slice(2)
  for (const name of names) {
    const [, id, index = '0', views] = name.match(/(bay|lake|east)(\d+)?(.*)/)
    const p = rows.find((v) => v.id === id).spots[Number(index)]
    if (!p) continue
    for (const view of views || '后全') {
      const result = await page.evaluate(
        ([q, m, targets]) => window.renderSite(q, m, targets),
        [p, view, !p.hide || !!process.env.TARGETS]
      )
      if (result.gl !== 0 || result.repeat || (await page.locator('vite-error-overlay').count()))
        throw new Error('浏览器绘制异常')
      await page.screenshot({ path: path.join(folder, id + index + view + '.png') })
    }
  }
} finally {
  await browser.close()
}
