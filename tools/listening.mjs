/** 在独立浏览器使用唱片室，所有换片与启停通过按键或界面。验收版额外检查声卡时钟和机械状态。 */
import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { makeSession } from './session.mjs'

const url = process.env.ISLE_URL || 'http://127.0.0.1:4188/'
const dir = process.env.DIR || '临时/潮声室'
const touch = !!process.env.TOUCH
const t = await makeSession({
  url,
  dir,
  width: touch ? 390 : 1440,
  height: touch ? 844 : 900,
  touch,
  engine: process.env.ENGINE || 'chrome',
  debug: false,
})
const { page, load, press, wait, shot, waitMode, cmd } = t
const report = []
const action = async (id) => {
  const b = page.locator('[data-disc="' + id + '"]:visible').first()
  if (touch) await b.tap()
  else await b.click()
  await wait(120)
}
const selected = async () => page.locator('.listen-info h3').innerText()
const checkStored = () =>
  page.evaluate(() =>
    ['seventh-tide.v1', 'seventh-tide.v1.last', 'seventh-tide.v1.swap'].map((k) => localStorage.getItem(k))
  )
const play = async () =>
  page.waitForFunction(() => document.querySelector('.listening-room')?.classList.contains('spinning'), undefined, {
    timeout: 11200,
  })
const position = async () => Number(await page.locator('.listen-time input').inputValue())
const slide = async (n, slider = '.listen-time input') => {
  const r = await page.locator(slider).boundingBox()
  const x = r.x + 8 + (r.width - 16) * n
  if (touch) await page.touchscreen.tap(x, r.y + r.height * 0.5)
  else await page.mouse.click(x, r.y + r.height * 0.5)
  await wait(250)
}
const sample = async (quiet = false) => {
  const data = await page.evaluate(async () => {
    const g = window.preview?.game
    if (!g) return
    const d = g.listening.deck,
      c = g.audio.ac,
      meter = c.createAnalyser()
    meter.fftSize = 2048
    g.audio.master.connect(meter)
    const v = new Float32Array(meter.fftSize)
    let top = 0
    for (let i = 0; i < 18; i++) {
      await new Promise((resolve) => requestAnimationFrame(resolve))
      meter.getFloatTimeDomainData(v)
      for (const q of v) top = Math.max(top, Math.abs(q))
    }
    g.audio.master.disconnect(meter)
    return {
      title: d.current.title,
      index: d.index,
      turntable: d.mechanism.track,
      needle: d.mechanism.lift,
      time: d.time,
      playing: d.playing,
      peak: Number(top.toFixed(7)),
      memory: Math.round(
        [...g.audio.clips.values()].reduce((s, z) => s + z.length * z.numberOfChannels * 4, 0) / 1048576
      ),
      errors: g.audio.errors,
    }
  })
  if (!data) return
  console.log(
    data.title,
    '电平峰值',
    data.peak,
    '用时',
    data.time.toFixed(2),
    '唱针',
    data.needle,
    '音频缓存',
    data.memory
  )
  assert.equal(data.index, data.turntable)
  assert.deepEqual(data.errors, [])
  assert.ok(data.memory < 199)
  if (quiet) assert.ok(data.peak < 0.00005)
  else {
    assert.ok(data.peak > 0.00001 && data.peak <= 1)
    assert.ok(data.playing && data.needle < 0.1)
  }
  report.push(data)
}
const stamp = async (name) => {
  const info = await page.evaluate(() => {
    const box = document.querySelector('.listening-room'),
      controls = [...box.querySelectorAll('button,input')].filter(
        (el) => el.offsetWidth > 0 && !el.closest('.listen-shelf')
      )
    return controls
      .filter((el) => {
        const r = el.getBoundingClientRect()
        return r.left < -0.51 || r.top < -0.51 || r.right > innerWidth + 0.51 || r.bottom > innerHeight + 0.51
      })
      .map((v) => v.outerHTML.slice(0, 104))
  })
  assert.deepEqual(info, [])
  await shot(name, 160)
}
try {
  if (url.startsWith('file:')) await page.context().setOffline(true)
  await load()
  // 来自正常关卡的等待结算存档，用来核对歌曲页不会提交或覆盖剧情。
  const saved = await readFile('tests/存档/随潮普通-25-原作通关.json', 'utf8')
  await page.evaluate((raw) => localStorage.setItem('seventh-tide.v1', raw), saved)
  await page.reload()
  await t.ready()
  const preview = await page.evaluate(() => !!window.preview)
  const before = await checkStored()
  await shot('00-标题', 1000)
  await cmd('listen')
  await waitMode('listening')
  await play()
  await wait(1070)
  await stamp('01-进门')
  assert.equal(await selected(), '风铃坡上的人')
  await sample()
  if (touch) {
    await action('list')
    await shot('02-目录')
    await action('track-6')
    await play()
    assert.equal(await selected(), '七纸归风')
    await action('play')
    const mark = await position()
    await wait(520)
    assert.equal(await position(), mark)
    await slide(0.41)
    assert.ok(Math.abs((await position()) - 4100) < 240)
    await action('play')
    await play()
    await action('lens')
    await wait(840)
    await stamp('03-近看')
    await action('hide')
    await page.touchscreen.tap(125, 360)
    await wait(180)
    assert.ok(await page.isVisible('.listen-tools'))
    for (const [width, height] of [
      [320, 568],
      [844, 390],
      [568, 320],
      [390, 844],
    ]) {
      await page.setViewportSize({ width, height })
      await wait(410)
      await stamp('04-' + width)
      await action('list')
      await action('track-8')
      await wait(810)
      assert.equal(await selected(), '六十年后的同一班车')
    }
    await action('return')
  } else {
    await press('Space', 780)
    const n = await position()
    await wait(360)
    assert.equal(await position(), n)
    await sample(true)
    // 选在第一个乐段的中部，避开两段之间的自然停顿。
    await slide(0.36)
    assert.ok(Math.abs((await position()) - 3600) < 170)
    await press('Space')
    await play()
    await press('v', 1040)
    await sample(true)
    await press('v', 650)
    await sample()
    await press('n')
    await press('n', 2400)
    await stamp('02-夜色')
    await press('t', 1250)
    await stamp('03-唱针')
    await press('t', 1240)
    await stamp('04-号角')
    await press('t', 1310)
    await stamp('04-木窗')
    if (preview) assert.ok(await page.evaluate(() => window.preview.game.audio.beds.get('waves').gain > 0))

    await press('r', 750)
    if (preview) assert.equal(await page.evaluate(() => window.preview.game.audio.beds.get('waves').gain), 0)
    await press('n', 450)
    for (const i of [1, 2, 3, 4, 5, 6, 7, 8]) {
      await press(String(i + 1))
      await play()
      await wait(965)
      if (i === 2 || i === 3 || i === 6 || i === 8) await stamp('05-曲目-' + (i + 1))
      await sample()
    }
    assert.equal(await selected(), '六十年后的同一班车')
    await press('ArrowRight')
    await play()
    assert.equal(await selected(), '风铃坡上的人')
    for (const i of [3, 5, 9, 1, 6, 8]) await press(String(i), 63)
    await play()
    assert.equal(await selected(), '风也有一张票')
    await wait(815)
    await sample()
    await action('order')
    assert.equal(await page.locator('.listen-order').getAttribute('aria-label'), '单曲循环')
    await slide(0.994)
    await wait(1105)
    assert.ok((await position()) < 350)
    await action('order')
    await slide(0.993)
    await wait(1357)
    assert.ok((await position()) > 9980)
    assert.ok(!(await page.locator('.listening-room.spinning').count()))
    await action('order')
    await action('play')
    await play()
    await slide(0.994)
    await page.waitForFunction(() => document.querySelector('.listen-info h3').textContent === '六十年后的同一班车')
    await play()
    await press('h', 550)
    await shot('06-纯景')
    await press('h', 310)
    if (preview) {
      const point = await page.evaluate(() => {
        const w = window.preview.game.listening.world
        return ['disc', 'grip'].map((k) => {
          const q = w.machine.root.userData.phonograph[k].clone().project(w.camera)
          return [((1 + q.x) * innerWidth) / 2, ((1 - q.y) * innerHeight) / 2]
        })
      })
      await page.mouse.click(...point[0])
      await wait(430)
      assert.ok(!(await page.locator('.listening-room.spinning').count()))
      await page.mouse.click(...point[1])
      await play()
      assert.equal(await selected(), '风铃坡上的人')
    }
    await press('Escape')
  }
  await waitMode('title')
  assert.deepEqual(await checkStored(), before)
  await cmd('listen')
  await waitMode('listening')
  await play()
  await action('return')
  await waitMode('title')
  assert.deepEqual(await checkStored(), before)
  await cmd('continue')
  await waitMode('end')
  await shot('07-返回原结局')
  assert.deepEqual(t.issues, [])
  await writeFile(path.join(dir, '唱片.json'), JSON.stringify(report, null, 2))
  console.log('检查通过。标题档案保留，能回到原结局。')
} catch (e) {
  await shot('中断').catch(() => {})
  console.log('现场', t.issues)
  throw e
} finally {
  await t.browser.close()
}
