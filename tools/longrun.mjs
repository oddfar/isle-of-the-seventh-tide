/** 单页反复换乘。全程使用界面读入已经走过的档案，不刷新页面，检查前一个世界是否完全退出。 */
import { makeSession } from './session.mjs'
import { readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import assert from 'node:assert/strict'
const env = process.env,
  cycles = Number(env.LOOPS || 5)
const dir = env.DIR || '临时/跨区长测'
const t = await makeSession({ url: env.ISLE_URL || 'http://127.0.0.1:4188/', width: 1366, height: 768, dir })
const { page, load, cmd, wait, press, waitMode, shot } = t
const plan = [
  ['日暮', '随潮普通-02-向晚'],
  ['空中', '试飞二-在空中'],
  ['地下', '邮局全程二-送达-after'],
  ['海面', '海试二-经过-north'],
  ['列车', '归乡站丙-行驶中'],
  ['夜间', '绳栏真相-经过-woman'],
  ['散步', '潮后散步一-带走线索'],
  ['钓鱼', '逐浪甲-星砂礁-已放生'],
  ['替潮', '重看-替潮'],
]
const log = [],
  begin = Date.now()
const metrics = () =>
  page.evaluate(() => {
    const { game: g, render: r, island: w } = window.preview
    return {
      d: document.body.dataset.pane,
      stage: g.data.run.stage,
      end: g.data.result,
      layers:
        Number(!!g.cave?.active) +
        Number(!!g.railway?.active) +
        Number(!!g.sailing.active) +
        Number(!!g.skyway.active),
      cave: !!g.cave?.active,
      train: !!g.railway?.active,
      sea: !!g.sailing.active,
      fly: !!g.skyway.active,
      textures: r.info.memory.textures,
      geometries: r.info.memory.geometries,
      programs: r.info.programs.length,
      children: w.scene.children.length,
      audio: g.audio.status,
      tracks: g.audio.loaded,
      errors: g.audio.errors,
      contextLost: r.getContext().isContextLost(),
    }
  })
async function switchTo(title, stem, loop) {
  const filename = path.join('tests/存档', stem + '.json')
  const s = JSON.parse(await readFile(filename, 'utf8'))
  await waitMode('saves', 11000)
  await page.locator('#read-progress').setInputFiles(filename)
  await waitMode('ask')
  await cmd('accept-import')
  await waitMode(s.result && !s.rail ? 'end' : 'play', 24500)
  await wait(421)
  const status = await metrics()
  assert.equal(status.stage, s.run.stage)
  assert.equal(status.end, s.result)
  assert.equal(status.train, !!s.rail)
  assert.equal(status.cave, !!s.run.below)
  assert.equal(status.sea, !!s.run.sailing)
  assert.equal(status.fly, !!s.run.flight)
  assert(status.layers <= 1)
  if (title === '替潮') {
    const saved = () => page.evaluate(() => localStorage.getItem('seventh-tide.v1'))
    const text = await saved()
    await cmd('replay-exchange')
    await waitMode('film', 17000)
    await wait(3690)
    await press('p')
    await wait(167)
    if (loop === 0) await shot('湖上停帧', 50)
    await press('Escape')
    await waitMode('end', 17000)
    assert.equal(await saved(), text)
  } else if (title === '钓鱼') {
    await press('f')
    await waitMode('angling', 13000)
    await press('j')
    await wait(430)
    await press('Escape')
    await wait(272)
    if ((await t.mode()) === 'angling') await press('Escape')
    await waitMode('play')
  } else if (title === '列车') {
    await press('q')
    await press('t')
    await wait(1406)
  } else if (title === '散步') {
    await press('n')
    await waitMode('clock')
    await press('Escape')
    await waitMode('play')
    await press('c')
    await waitMode('camera')
    await press('Escape')
    await waitMode('play')
  } else if (title === '日暮' || title === '地下' || title === '海面') {
    await press('m')
    await waitMode('map')
    await press('Escape')
    await waitMode('play')
  } else {
    await page.keyboard.down('ArrowLeft')
    await wait(417)
    await page.keyboard.up('ArrowLeft')
  }
  await wait(Number(env.EXTRA || 520))
  if (loop === 0 || loop === cycles - 1) await shot(loop + 1 + '-' + title, 103)
  const now = await metrics()
  assert.deepEqual(now.errors, [])
  assert.equal(now.contextLost, false)
  assert.equal(now.audio, 'running')
  assert.deepEqual(t.issues, [])
  log.push({ 轮次: loop + 1, 场景: title, 秒: Math.round((Date.now() - begin) / 1000), ...now })
  console.log(loop + 1, title, now.textures, now.geometries, now.programs, now.children)
  await writeFile(path.join(dir, '跨区.json'), JSON.stringify(log, null, 2))
  if (title === '替潮') {
    await cmd('title')
    await waitMode('title')
    await cmd('saves')
  } else if (title === '列车') {
    await press('Escape')
    await waitMode('rail')
    await cmd('rail-saves')
  } else {
    await press('p')
    await waitMode('pause')
    await cmd('saves')
  }
}
try {
  await load()
  await cmd('saves')
  for (let i = 0; i < cycles; i++) for (const [title, stem] of plan) await switchTo(title, stem, i)
  console.log('跨区检查完成', cycles, '轮', log.length, '次，耗时', log.at(-1).秒, '秒')
} catch (e) {
  console.log('异常前的状态', await metrics().catch(() => null))
  await shot('中断', 27).catch(() => {})
  throw e
} finally {
  await t.browser.close()
}
