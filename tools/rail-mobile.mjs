/** 在手机尺寸的独立 Chrome 页面用触屏操作检票、寄信、登车和重读行程。 */
import { makeSession } from './session.mjs'
import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
const env = process.env
const wide = env.WIDE === '1'
const width = Number(env.W || (wide ? 844 : 390)),
  height = Number(env.H || (wide ? 390 : 844))
const t = await makeSession({
  url: env.ISLE_URL || 'http://127.0.0.1:4188/',
  width,
  height,
  dpr: 1,
  touch: true,
  dir: env.DIR || '临时/触控车站' + (wide ? '横' : '竖'),
})
const { page, context, load, ready, wait, shot, waitMode, mode } = t
const input = await context.newCDPSession(page)
const finger = async (type, at) =>
  input.send('Input.dispatchTouchEvent', {
    type,
    touchPoints: at ? [{ ...at, radiusX: 2, radiusY: 2, force: 1, id: 0 }] : [],
  })
const tap = async (id, pause = 163) => {
  const el = page.locator('[data-cmd="' + id + '"]:visible').first()
  await el.tap({ timeout: 5800 })
  await wait(pause)
}
const inspect = () =>
  page.evaluate(() => {
    const g = window.preview.game,
      r = g.railway,
      z = g.data.rail
    return {
      mode: g.mode,
      stage: z?.stage,
      near: r?.room.near,
      punch: z?.checked,
      tip: r?.show,
      heading: r?.room.yaw,
      where: r?.room.here,
      reply: z?.reply,
      open: z?.open,
      seconds: z?.seconds,
      seen: z?.seen,
      shot: r?.room.current,
      mute: g.options.muted,
      finished: g.data.result,
    }
  })
const loadSlot = async (m) => {
  await page.reload()
  await ready()
  await tap('continue')
  await waitMode(m, 23000)
}
async function approach(id, save = false) {
  await tap('rail-guide')
  if (save) await shot('03-导览')
  await tap('rail-to-' + id)
  await waitMode('play')
  if ((await inspect()).near !== id) {
    const box = await page.locator('#stick').boundingBox()
    assert(box && box.width > 0)
    const p = { x: box.x + 0.5 * box.width, y: box.y + 0.5 * box.height }
    await finger('touchStart', p)
    try {
      await finger('touchMove', { x: p.x, y: p.y - box.width * 0.475 })
      await page.waitForFunction((k) => window.preview.game.railway.room.near === k, id, { timeout: 18900 })
    } finally {
      await finger('touchEnd')
    }
    await wait(246)
  }
  assert.equal((await inspect()).near, id)
  console.log('触屏到达', id)
}
async function speak(id, number) {
  await tap('rail-use')
  await waitMode('rail')
  let clipped = false
  for (let i = 0; i < 13 && (await mode()) === 'rail'; i++) {
    if (i === 0) await shot(id + '-会面', 524)
    if ((await page.locator('.answers').count()) > 0) {
      await shot(id + '-选择', 415)
      await tap('rail-answer-' + number)
      break
    }
    const cue = await page.evaluate(() => window.preview.game.railway.room.speech?.cue)
    if (cue === 'punch' && !clipped) {
      clipped = true
      await shot(id + '-剪票', 841)
      await wait(1430)
    }
    await page.locator('.more').tap()
    await wait(145)
  }
  await waitMode('play')
}
try {
  await load()
  const src = await readFile(env.FROM || 'tests/存档/随潮普通-25-原作通关.json', 'utf8')
  await page.evaluate((v) => localStorage.setItem('seventh-tide.v1', v), src)
  await loadSlot('end')
  await shot('01-离岛', 809)
  await tap('afterstation')
  await waitMode('play', 21000)
  await shot('02-站前', 690)
  await approach('ticket', true)
  await shot('04-窗口')
  await speak('检票', 0)
  assert((await inspect()).punch)
  await approach('mail')
  await speak('寄信', 1)
  assert.equal((await inspect()).reply, 2)
  await tap('rail-leaf')
  await shot('05-车票')
  await tap('rail-back')
  await approach('board')
  await shot('06-车门')
  await approach('seat')
  await speak('临窗', 0)
  assert.equal((await inspect()).stage, 'seated')
  await shot('07-落座')
  await tap('rail-open')
  await shot('08-开窗', 921)
  await wait(1407)
  await tap('rail-go')
  await wait(836)
  await shot('09-发车')
  await tap('rail-pause')
  await shot('10-暂停')
  const s = await inspect()
  assert.equal(s.stage, 'travel')
  assert(s.open)
  await tap('rail-mute')
  assert.notEqual(s.mute, (await inspect()).mute)
  await tap('rail-mute')
  assert.equal((await inspect()).seconds, s.seconds)
  await loadSlot('play')
  assert(Math.abs((await inspect()).seconds - s.seconds) < 0.99)
  await shot('11-续乘')
  await tap('rail-leaf')
  await shot('12-旅程票')
  await tap('rail-back')
  await tap('rail-look')
  await tap('rail-photo')
  await wait(626)
  await tap('rail-look')
  await shot('13-换景')
  await tap('rail-look')
  await tap('rail-look')
  await shot('14-车外')
  if (env.ALBUM === '1') {
    await tap('rail-pause')
    await tap('rail-album')
    await waitMode('album')
    await page.waitForFunction(() => document.querySelector('#panels')?.innerText.includes('归乡途中'))
    await shot('15-相册')
    await tap('back')
    await waitMode('rail')
    await tap('rail-back')
  }
  await tap('rail-end')
  assert.equal((await inspect()).stage, 'arrival')
  await shot('16-到站', 1860)
  await tap('rail-leave')
  await waitMode('end')
  assert.equal((await inspect()).finished, JSON.parse(src).result)
  await shot('17-原终点')
  assert.deepEqual(t.issues, [])
  console.log('通过', width, height)
} catch (e) {
  console.log('未通过', await inspect())
  await shot('未通过', 100)
  throw e
} finally {
  await t.browser.close()
}
