import { chromium } from 'playwright'
import { resolve } from 'node:path'
import { mkdir } from 'node:fs/promises'

await mkdir('临时/植物', { recursive: true })
const browser = await chromium.launch({ channel: 'chrome', headless: true })
const page = await browser.newPage({ viewport: { width: 640, height: 360 }, deviceScaleFactor: 1 })
// 只在本地试景页忽略开发服务器的热更新，避免数百个视角比较中途切换代码版本。
await page.routeWebSocket(/^ws:\/\/127\.0\.0\.1:5177\//, () => {})
page.on('console', (m) => {
  if (m.type() === 'error') {
    console.log(m.type(), m.text().slice(0, 1500))
    process.exitCode = 1
  }
})
page.on('pageerror', (err) => {
  console.error(err)
  process.exitCode = 1
})
try {
  await page.goto('http://127.0.0.1:5177/tools/flora/probe.html?' + (process.env.QUERY ?? ''))
  await page.waitForFunction(() => window.floraProbe, {}, { timeout: 20000 })
  const total = await page.evaluate(() => window.floraProbe.probes.length)
  const count = Math.min(Number(process.env.LIMIT || total), total)
  const results = []
  for (let i = 0; i < count; i += 32) {
    const data = await page.evaluate(
      ([start, end]) => {
        const { test, probes } = window.floraProbe
        return probes
          .slice(start, end)
          .map((v) => test(v))
          .filter(Boolean)
      },
      [i, Math.min(i + 32, count)]
    )
    results.push(...data)
  }
  console.log('采样', count, '个视角，排除主动收镜隐藏角色后剩', results.length)
  for (let k = 0; k < 3; k++) {
    const name = ['面部发丝', '双发带', '衣裙肢体'][k]
    const rows = [...results].sort((a, b) => b.ratio[k] - a.ratio[k])
    const defects = rows.filter((o) => o.ratio[k] > 1)
    const serious = rows.filter((o) => o.ratio[k] > 10)
    const mean = (100 * rows.reduce((s, r) => s + r.loss[k], 0)) / rows.reduce((s, r) => s + r.count[k], 0)
    console.log(name, '遮挡率', mean.toFixed(3) + '%', '超1%和超10%的视角数', defects.length, serious.length)
    if (k === 0 && (serious.length || !rows.length)) process.exitCode = 1
    if (process.env.STATS) console.log(JSON.stringify(rows.slice(0, 4)))
    if (rows.length && rows[0].ratio[k]) {
      await page.evaluate((v) => window.floraProbe.test(v), rows[0].v)
      await page.screenshot({ path: resolve('临时/植物/' + (process.env.PREFIX ?? '') + name + '.png') })
    }
  }
} finally {
  await browser.close()
}
