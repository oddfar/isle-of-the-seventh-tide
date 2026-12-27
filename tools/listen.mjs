import { expedition } from './expedition.mjs'
import { writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'

/** 只从游戏音频总线取样，不接触麦克风和系统其他应用。 */
const t = await expedition('声场')
const { page, load, restore, waitMode, press, wait } = t
const report = []
const running = async (name, timeout = 10650) => {
  await page.waitForFunction(
    (id) => {
      const a = window.preview.game.audio
      return a.status === 'running' && a.track === id && a.beds.get(id)?.playing
    },
    name,
    { timeout }
  )
}
async function inspect(name) {
  const summary = await page.evaluate(async () => {
    const a = window.preview.game.audio
    const ac = a.ac,
      analyser = ac.createAnalyser()
    analyser.fftSize = 4096
    a.master.connect(analyser)
    const raw = new Float32Array(analyser.fftSize)
    let top = 0,
      avg = 0
    for (let i = 0; i < 34; i++) {
      await new Promise((done) => requestAnimationFrame(done))
      analyser.getFloatTimeDomainData(raw)
      for (let j = 0; j < raw.length; j++) {
        top = Math.max(Math.abs(raw[j]), top)
        avg += raw[j] * raw[j]
      }
    }
    a.master.disconnect(analyser)
    const calc = (n) => Math.round(n * 1e6) / 1e6
    return {
      title: a.title,
      id: a.track,
      muted: a.options.muted,
      peak: calc(top),
      rms: calc(Math.sqrt(avg / raw.length / 34)),
      clips: [...a.clips.keys()],
      memory: Math.round(
        [...a.clips.values()].reduce((total, buffer) => total + buffer.length * buffer.numberOfChannels * 4, 0) /
          1048576
      ),
      errors: a.errors,
    }
  })
  console.log(name, summary.title, summary.peak, summary.rms, summary.memory, summary.errors)
  assert.ok(summary.peak < 1.001)
  assert.deepEqual(summary.errors, [])
  if (summary.muted) assert.ok(summary.peak < 0.00005)
  else assert.ok(summary.peak > 0.00001)
  report.push({ name, ...summary })
  await writeFile(t.dir + '/实测.json', JSON.stringify(report, null, 2))
}
try {
  await load()
  await t.cmd('new')
  await t.advance()
  await waitMode('play')
  await running('shoreTheme')
  await wait(1624)
  await inspect('海滩')
  await press('v', 910)
  await inspect('静音')
  await press('v', 680)
  await inspect('恢复')
  if (!process.env.BRIEF) {
    await running('orchard', 132000)
    await wait(9116)
    await inspect('第二首接续')
    assert.ok(!report.at(-1).clips.includes('shoreTheme'))
  }
  for (const [name, id, source] of [
    ['暮色', 'russet', '随潮普通/02-向晚'],
    ['夜访', 'nightSea', '绳栏真相/经过-woman'],
    ['候潮邮局', 'postbox', '邮局全程二/石门下'],
    ['寻灯号', 'crosswind', '海试二/经过-north'],
    ['纸鸢', 'swallows', '试飞二/在空中'],
    ['归乡', 'homeDate', '引路主线/25-原作通关'],
  ]) {
    await restore('tests/存档/' + source.replace('/', '-') + '.json')
    await running(id)
    await wait(1353)
    await inspect(name)
  }
  assert.deepEqual(t.issues, [])
} catch (e) {
  console.log(
    await t.state(),
    await page.evaluate(() => [window.preview.game.audio.track, window.preview.game.audio.errors])
  )
  throw e
} finally {
  await t.browser.close()
}
