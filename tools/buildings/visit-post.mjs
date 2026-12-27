import { makeSession } from '../session.mjs'
import assert from 'node:assert/strict'
import path from 'node:path'

const width = Number(process.env.W || 1152)
const height = Number(process.env.H || Math.round((width * 9) / 16))
const engine = process.env.ENGINE || 'chrome'
const dir = process.env.DIR || '临时/建筑/邮局实测/' + engine + '-' + width
const session = await makeSession({ engine, width, height, dir })
const { page, browser } = session
try {
  page.on('console', (message) => {
    if (message.type() === 'log') console.log(message.text())
  })
  await page.goto(process.env.PREVIEW_URL || 'http://127.0.0.1:5177/tools/buildings/cavern.html')
  await page.waitForFunction(() => window.hall && window.render)
  await page.evaluate(async () => {
    await import('/tools/buildings/verify-post.ts')
  })
  const frames = process.argv.slice(2)
  if (frames.length === 0)
    frames.push('洞中邮局', '实景机房', '实景潮前', '实景小花', '实景汤面', '实景抵达', '邮局远眺')
  for (const name of frames) {
    const data = await page.evaluate((label) => {
      const stats = window.render(label)
      const gl = window.renderer.getContext()
      return { draws: stats[0], faces: stats[1], code: gl.getError() }
    }, name)
    assert.equal(data.code, 0, '渲染异常 ' + name)
    await page.screenshot({ path: path.join(dir, name + '.png') })
    console.log(name, data.draws, data.faces)
  }
  assert.equal(session.issues.length, 0, '页面出现错误或警告')
  console.log('洞窟正式场景已通过', engine, width, height)
} finally {
  await browser.close()
}
