import { expedition } from './expedition.mjs'
import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
import path from 'node:path'
const t = await expedition('动态帧率')
const { page, load, restore, waitMode, shot, press, wait, state, walk, advance } = t
const report = []
async function sample(name, ms = 5510) {
  const block = await page.evaluate(async (ms) => {
    const { render: r, game: g } = window.preview
    const frames = [],
      draws = [],
      calls = []
    let previous = performance.now(),
      start = previous
    do {
      await new Promise((resolve) => requestAnimationFrame(resolve))
      const now = performance.now()
      frames.push(now - previous)
      previous = now
      draws.push(r.info.render.triangles)
      calls.push(r.info.render.calls)
    } while (previous - start < ms)
    const pc = (list, q) => Math.round(list.sort((x, y) => x - y)[Math.floor((list.length - 1) * q)] * 10) / 10
    return {
      fps: Math.round((frames.length * 10000) / (previous - start)) / 10,
      p50: pc(frames, 0.5),
      p95: pc(frames, 0.95),
      p99: pc(frames, 0.99),
      long: frames.filter((v) => v > 50).length,
      highest: pc(frames, 1),
      calls: pc(calls, 0.5),
      triangles: pc(draws, 0.5),
      m: g.mode,
      programs: r.info.programs.length,
      geometries: r.info.memory.geometries,
      gpuTextures: r.info.memory.textures,
    }
  }, ms)
  console.log(name, block)
  report.push({ name, ...block })
}
try {
  await load()
  await t.cmd('new')
  await advance()
  await waitMode('play')
  await wait(696)
  await page.keyboard.down('ArrowRight')
  await sample('风铃坡环看')
  await page.keyboard.up('ArrowRight')
  await press('j')
  await t.cmd('track-fisher')
  await press('Escape')
  await press('t', 356)
  await page.keyboard.down('Shift')
  await page.keyboard.down('w')
  await sample('林道冲刺', 7200)
  await page.keyboard.up('w')
  await page.keyboard.up('Shift')
  await restore('tests/存档/绳栏真相-经过-woman.json')
  await waitMode('play')
  await wait(530)
  await page.keyboard.down('ArrowLeft')
  await sample('夜里环看')
  await page.keyboard.up('ArrowLeft')
  await restore('tests/存档/归航灯-经过-moor.json')
  await waitMode('play')
  await press('m')
  await t.cmd('sail-to-north')
  await page.keyboard.down('w')
  await sample('寻灯号航行', 7500)
  await page.keyboard.up('w')
  await restore('tests/存档/邮局全程二-石门下.json')
  await waitMode('play', 15000)
  await wait(713)
  await page.keyboard.down('ArrowRight')
  await sample('洞中环看')
  await page.keyboard.up('ArrowRight')
  await press('t', 353)
  await page.keyboard.down('w')
  await sample('洞中行走')
  await page.keyboard.up('w')
  if (!process.env.BASIC) {
    await restore('tests/存档/试飞二-在空中.json')
    await waitMode('play')
    await wait(874)
    await sample('纸鸢飞行', 3541)
    await restore('tests/存档/逐浪甲-星砂礁-已放生.json')
    await waitMode('play')
    await press('f')
    await waitMode('angling')
    await wait(735)
    await press('b')
    await press('f')
    await page.waitForFunction(() => window.preview.game.angling.flow.phase === 'reel')
    await press('t')
    await press('t')
    await sample('垂钓近景', 3825)
    await press('j')
    await wait(680)
    await sample('鱼谱转台', 3568)
    await restore('tests/存档/全站纪念一-全站.json')
    await waitMode('play', 21000)
    await wait(1821)
    await sample('窗边乘车', 7336)
  }
  await writeFile(path.join(t.dir, '动态采样.json'), JSON.stringify(report, null, 2))
  assert.deepEqual(t.issues, [])
} catch (e) {
  await shot('断点')
  throw e
} finally {
  await t.browser.close()
}
