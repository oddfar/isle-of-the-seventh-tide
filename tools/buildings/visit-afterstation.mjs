import { readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import assert from 'node:assert/strict'
import { makeSession } from '../session.mjs'
import { pinPreview } from './pin-preview.mjs'

// 真正从原作结局进入番外。全程只按键走路、交互和乘车，测量数据不会写回角色或场景。
const dir = process.env.DIR || '临时/建筑/归乡实走'
const width = Number(process.env.VIEW_WIDTH || 1280)
const height = Number(process.env.VIEW_HEIGHT || 720)
const t = await makeSession({
  url: 'http://127.0.0.1:5177/',
  width,
  height,
  dir,
  engine: process.env.WEBKIT === '1' ? 'webkit' : 'chrome',
})
const { page, load, ready, wait, press, cmd, waitMode } = t
const file = process.env.FROM || 'tests/存档/随潮普通-25-原作通关.json'
const look = async () =>
  page.evaluate(() => {
    const g = window.preview.game,
      r = g.railway,
      room = r?.room,
      o = room?.player
    const p = o?.pos
    return {
      mode: g.mode,
      active: r?.active,
      near: room?.near,
      stage: g.data.rail?.stage,
      source: g.data.result,
      at: p?.toArray(),
      blocked: p && room.solids.inside(p.x, p.y + 0.691, p.z, 0.257, true),
      speech: room?.speech?.words,
      cue: room?.speech?.cue,
      line: r?.conversation?.line,
      subject: room?.subject,
      seconds: g.data.rail?.seconds,
      checked: g.data.rail?.checked,
      reply: g.data.rail?.reply,
      seen: g.data.rail?.seen,
      open: room?.window,
      view: room?.current,
      action: room?.actionTime,
      guide: room?.trail.leading,
      to: g.data.rail?.destination,
      gl: room?.renderer.getContext().getError(),
      covered: !!document.querySelector('vite-error-overlay'),
    }
  })
async function photograph(name, ms = 139) {
  if (ms) await wait(ms)
  const status = await look()
  assert.equal(status.covered, false)
  assert.equal(status.gl, 0)
  assert.ok(!status.blocked)
  assert.ok(status.at[1] >= 0 && status.at[1] <= 0.05)
  await page.screenshot({ path: path.join(dir, name + '.png') })
  console.log(
    name,
    status.speech ?? status.stage,
    status.at.map((k) => +k.toFixed(3)),
    status.seconds?.toFixed(2)
  )
}
async function arrive(id) {
  await waitMode('play')
  await press('m')
  await waitMode('rail')
  await cmd('rail-to-' + id)
  await waitMode('play')
  if ((await look()).near !== id) {
    const brisk = !['aisle', 'tail', 'seat', 'diner', 'bag'].includes(id)
    await page.keyboard.down('w')
    if (brisk) await page.keyboard.down('Shift')
    try {
      await page.waitForFunction((k) => window.preview.game.railway.room.near === k, id, { timeout: 24000 })
    } finally {
      await page.keyboard.up('w')
      if (brisk) await page.keyboard.up('Shift')
    }
    await wait(217)
  }
  const s = await look()
  assert.equal(s.near, id)
  assert.equal(s.blocked, false)
}
async function visit(id, labels = {}, answer = 1) {
  await arrive(id)
  await press('f')
  await waitMode('rail')
  for (let n = 0; n < 12; n++) {
    const s = await look()
    if (s.mode !== 'rail') break
    assert.equal(s.subject, id)
    if (labels[s.line]) {
      const ms =
        s.cue === 'glass' && id === 'case'
          ? 845
          : s.cue === 'punch'
            ? 1294
            : id === 'wheat' && s.line === 2
              ? 771
              : id === 'engine' && s.line === 1
                ? 741
                : 352
      await photograph(labels[s.line], ms)
      if (id === 'wheat' && s.line === 2) await photograph('麦径-下一刻', 668)
    }
    if (await page.locator('.answers').count()) {
      await press(String(answer), 171)
      break
    }
    if (s.cue === 'punch') await page.waitForFunction(() => window.preview.game.railway.room.actionTime >= 2.41)
    await press('f', 159)
  }
  await waitMode('play')
}
try {
  await pinPreview(page)
  await load()
  const raw = await readFile(file, 'utf8')
  await page.evaluate((raw) => localStorage.setItem('seventh-tide.v1', raw), raw)
  await page.reload()
  await ready()
  await cmd('continue')
  await waitMode('end')
  const original = (await look()).source
  await cmd('afterstation')
  await waitMode('play', 26000)
  await photograph('01月台', 810)
  await visit('gate', { 0: '01出站口' })
  await visit('sign', { 0: '02身高', 1: '03寄语' })
  await visit('board', { 1: '04未检票' })
  await visit('seat', { 0: '05便签' })
  await visit('case', { 0: '06行李条', 2: '07日历' })
  await visit('clock', { 0: '08悬钟' })
  await visit('bench', { 0: '09刻字' })
  await visit('ticket', { 0: '10乔姨', 3: '11剪票' })
  assert.equal((await look()).checked, true)
  await visit('mail', { 0: '12明信片' }, 2)
  assert.equal((await look()).reply, 2)
  await visit('mail', { 0: '13昨天' })
  await visit('tea', { 0: '14茶香', 1: '15茶钱' })
  await visit('tea', { 0: '16欠条' })
  await visit('wheat', { 0: '17麦田', 2: '18麦径来客' })
  await visit('engine', { 1: '19汽笛' })
  await visit('aisle', { 0: '20七号车厢' })
  await visit('bag', { 0: '21旧草帽' })
  await visit('diner', { 0: '22夜餐' })
  await visit('tail', { 0: '23尾窗' })
  await visit('seat', { 0: '24窗边' })
  assert.equal((await look()).stage, 'seated')
  assert.equal((await look()).seen.length, 16)
  await press('j')
  await waitMode('rail')
  await photograph('24十六处纪念章', 294)
  await press('Escape')
  await waitMode('play')
  await writeFile(path.join(dir, '全章临窗.json'), await page.evaluate(() => localStorage.getItem('seventh-tide.v1')))
  await press('q')
  await photograph('25开窗', 913)
  await wait(1694)
  assert.ok((await look()).open > 0.99)
  await press('f')
  assert.equal((await look()).stage, 'travel')
  for (const [seconds, caption] of [
    [4.7, '26出站'],
    [12.59, '27追车'],
    [19, '28车窗'],
    [34.1, '29夜幕'],
    [39.75, '30光影'],
    [48.1, '31海湾'],
    [57.01, '32窗外'],
    [63, '33归途'],
  ]) {
    await page.waitForFunction((sec) => window.preview.game.data.rail.seconds >= sec, seconds, { timeout: 42500 })
    await photograph(caption, 19)
  }
  await page.waitForFunction(() => window.preview.game.data.rail.stage === 'arrival', undefined, { timeout: 12500 })
  const s = await look()
  assert.equal(s.seconds, 64)
  assert.equal(s.seen.length, 16)
  await writeFile(path.join(dir, '全章到站.json'), await page.evaluate(() => localStorage.getItem('seventh-tide.v1')))
  await press('f')
  await waitMode('end')
  const final = await look()
  assert.ok(!final.active)
  assert.equal(final.source, original)
  assert.deepEqual(t.issues, [])
  console.log('真实站内步行、两次过门、检票、十六处调查、开窗和全程乘车完成。')
} catch (error) {
  console.log('失败现场', await look())
  await page.screenshot({ path: path.join(dir, '中断.png') })
  throw error
} finally {
  await t.browser.close()
}
