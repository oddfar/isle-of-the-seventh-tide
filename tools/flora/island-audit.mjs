import { chromium } from 'playwright'
import { mkdir, writeFile } from 'node:fs/promises'
import { setTimeout as pause } from 'node:timers/promises'

const dir = '临时/植物/巡岛'
const label = process.env.PREFIX ?? '通行'
const match = new RegExp(process.env.FILTER || '.')
await mkdir(dir, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome', headless: true })
const viewport = { width: Number(process.env.WIDTH ?? 416), height: Number(process.env.HEIGHT ?? 234) }
const page = await browser.newPage({ viewport, deviceScaleFactor: 1 })
await page.routeWebSocket(/^ws:\/\/127\.0\.0\.1:5177\//, () => {})
page.on('console', (m) => {
  if (m.type() === 'error') {
    console.error(m.text().slice(0, 600))
    process.exitCode = 1
  }
})
page.on('pageerror', (e) => {
  console.error(e)
  process.exitCode = 1
})
try {
  await page.goto('http://127.0.0.1:5177/tools/flora/island-audit.html?' + (process.env.QUERY ?? ''))
  await page.waitForFunction(() => window.islandAudit, undefined, { timeout: 24000 })
  const { stats, views, init } = await page.evaluate(() => ({
    stats: window.islandAudit.stats,
    views: window.islandAudit.views,
    init: window.floraPreview.init,
  }))
  const tests = []
  const ids = views.map((v, i) => (match.test(v.id) ? i : -1)).filter((i) => i >= 0)
  const { lanes, ways, deer, rush } = stats
  const report = (arr) => ({
    count: arr.length,
    samples: arr.reduce((s, v) => s + v.count, 0),
    min: Math.min(...arr.map((v) => v.clearance)),
    fails: arr.filter((v) => v.clearance <= 0 || v.empty || v.reached === false),
  })
  const pass = {
    roads: report(lanes),
    paths: report(ways),
    deer: report(deer),
    rush,
    interaction: ways.filter((v) => v.reached === true).length,
  }
  console.log({ init, viewport, views: ids.length, pass: JSON.stringify(pass) })
  // 分小批取样，避免长期独占浏览器的绘图队列。
  for (let i = 0; i < ids.length; i += 5) {
    const sample = await page.evaluate((list) => list.map((i) => window.islandAudit.test(i)), ids.slice(i, i + 5))
    tests.push(...sample)
    await pause(80)
  }
  const metrics = ['头部', '绸带', '衣裙', '目标', '目标头部'].map((name, i) => {
    const data = tests.filter((v) => v.count[i] > 8)
    const byRisk = data.slice().sort((a, b) => b.percent[i] - a.percent[i])
    return {
      name,
      count: data.length,
      lost: data.filter((v) => v.loss[i] > 0).length,
      max: byRisk.slice(0, 4).map((v) => [v.id, v.percent[i], v.loss[i]]),
    }
  })
  console.log(JSON.stringify(metrics))
  const hidden = tests.filter((v) => v.hidden && v.target === '无')
  const absent = tests.filter((v) => v.target !== '无' && v.count[3] + v.count[4] < 9)
  console.log({ hidden: hidden.map((v) => v.id), absent: absent.map((v) => v.id) })
  await writeFile(
    dir + '/' + label + '.json',
    JSON.stringify({ viewport, pass, stats, views, tests, metrics }, null, 2)
  )
  if ([pass.roads, pass.paths, pass.deer].some((p) => p.fails.length) || pass.rush.clearance <= 0 || !tests.length)
    process.exitCode = 1
} finally {
  await browser.close()
}
