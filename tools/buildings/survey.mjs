import { chromium } from 'playwright'
import { pinPreview } from './pin-preview.mjs'

const browser = await chromium.launch({ channel: 'chrome', headless: true })
try {
  const page = await browser.newPage({ viewport: { width: 1248, height: 702 } })
  page.on('pageerror', (e) => {
    console.error(e)
    process.exitCode = 1
  })
  await pinPreview(page)
  await page.goto(process.env.PREVIEW_URL || 'http://127.0.0.1:5177/tools/buildings/island.html')
  await page.waitForFunction(() => window.survey, null, { timeout: 15000 })
  const results = await page.evaluate(() => {
    const reports = []
    for (const fps of [30, 60, 120]) {
      for (const fast of [false, true]) {
        for (const reverse of [false, true]) {
          reports.push({ fps, fast, reverse, ...window.survey(fast, reverse, fps) })
        }
      }
    }
    return reports
  })
  let pass = 0,
    fail = 0
  for (const { fps, fast, reverse, reached, issues } of results) {
    pass += reached
    fail += issues.length
    console.log(
      fps + ' 帧',
      fast ? '冲刺' : '步行',
      reverse ? '反向' : '正向',
      '通过',
      reached,
      '受阻',
      issues.length
    )
    for (const issue of issues) console.log(issue)
  }
  console.log('道路模拟通过', pass, '受阻', fail)
  if (fail) process.exitCode = 1
  const angles = await page.evaluate(() => window.inspectAngles())
  for (const { site, visible, close } of angles) {
    console.log(site, '切换到近景的机位', close, '共', visible)
    if (!visible || close !== visible) process.exitCode = 1
  }
} finally {
  await browser.close()
}
