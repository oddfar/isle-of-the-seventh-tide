/** 在验收版做开场计时，比较首次打开标题、首次互动与第二次开局。 */
import { makeSession } from './session.mjs'
import { writeFile } from 'node:fs/promises'
import path from 'node:path'
import assert from 'node:assert/strict'
const env = process.env
const dir = env.DIR || '临时/开场分析'
const t = await makeSession({
  url: env.ISLE_URL || 'http://127.0.0.1:4188/',
  dir,
  width: 1366,
  height: 768,
  engine: env.ENGINE || 'chrome',
})
const { page, load, cmd, wait, waitMode, advance, press } = t
try {
  await load()
  await page.evaluate(
    (rate) => {
      const { game: g, island: w, controls } = window.preview
      window.marks = []
      const costs = window.marks
      const wrap = (o, k, what, min = 6) => {
        const fn = o?.[k]
        if (typeof fn !== 'function') return
        o[k] = function (...args) {
          const at = performance.now()
          try {
            return fn.apply(this, args)
          } finally {
            const ms = performance.now() - at
            if (ms > min) costs.push([what, Math.round(at), +ms.toFixed(2)])
          }
        }
      }
      for (const [obj, prefix, keys] of [
        [w, '岛', ['update', 'sync', 'poseHero']],
        [w.renderer, '渲染', ['render', 'compile']],
        [w.cast, '人物', ['sync', 'place']],
        [w.props, '物件', ['sync']],
        [w.hart, '鹿', ['sync']],
        [g, '游戏', ['command', 'play', 'sync', 'restore', 'read', 'paint', 'story', 'persist']],
        [g.audio, '声音', ['enable']],
        [g.hud, '界面', ['sync', 'update']],
        [g.hud.chart, '地图', ['render', 'mini', 'draw', 'build', 'paint', 'update', 'init']],
        [w.trail.nav, '引路', ['init', 'path']],
        [controls, '指针', ['capture']],
      ])
        for (const k of keys) wrap(obj, k, prefix + '/' + k)
      const AC = window.AudioContext
      window.AudioContext = class extends AC {
        constructor(opts) {
          const at = performance.now()
          super(rate ? { ...opts, sampleRate: rate } : opts)
          costs.push(['音频设备/' + this.sampleRate, Math.round(at), +(performance.now() - at).toFixed(2)])
        }
      }
      const trace = () =>
        requestAnimationFrame(() => {
          const now = performance.now()
          if (window.endTime && now - window.endTime > 45)
            costs.push(['画面间隔', Math.round(window.endTime), Math.round(now - window.endTime)])
          window.endTime = now
          trace()
        })
      trace()
    },
    Number(env.RATE || 0)
  )
  await wait(1416)
  const entry = await page.evaluate(() => window.preview.game.audio.waiting?.state)
  console.log('手势前', entry)
  assert.notEqual(entry, 'running')
  await cmd('new')
  await waitMode('talk')
  await wait(757)
  await page.waitForFunction(
    () => window.preview.game.audio.status === 'running' && window.preview.game.audio.loaded > 0
  )
  await advance()
  await waitMode('play')
  await wait(472)
  await press('f')
  await advance()
  await waitMode('play')
  await press('t', 740)
  await press('p')
  await waitMode('pause')
  await cmd('title')
  await waitMode('title')
  await cmd('continue')
  await waitMode('play')
  await wait(761)
  const report = await page.evaluate(() => ({
    完成载入: performance.getEntriesByType('navigation')[0].loadEventEnd,
    慢段: window.marks.sort((a, b) => a[1] - b[1]),
  }))
  console.log(report)
  await writeFile(path.join(dir, '开场.json'), JSON.stringify(report, null, 2))
  assert.deepEqual(t.issues, [])
} finally {
  await t.browser.close()
}
