import { makeSession } from './session.mjs'
import assert from 'node:assert/strict'
import { writeFile, readFile } from 'node:fs/promises'
const dir = process.env.DIR || '临时/普通通关'
const t = await makeSession({ url: process.env.ISLE_URL || 'http://127.0.0.1:4188/', width: 1440, height: 810, dir })
const {
  page,
  load,
  wait,
  press,
  cmd,
  state,
  shot,
  waitMode,
  waitStage,
  line,
  next,
  advance,
  choose,
  forward,
  aim,
  main,
  go,
  waitSettled,
} = t
const fast = !!process.env.QUICK
const snap = async (name, ms = 430) => {
  const s = fast ? (console.log(name, JSON.stringify(await state())), await state()) : await shot(name, ms)
  const saved = await page.evaluate(() => localStorage.getItem('seventh-tide.v1'))
  if (saved) await writeFile(dir + '/' + name + '.json', saved)
  return s
}
const interact = async () => {
  await press('f')
  await waitMode('talk')
}
async function start() {
  await cmd('new')
  await advance()
  await waitMode('play')
  await interact()
  await advance()
  await main()
  await interact()
  await advance()
  await choose(2)
  await advance()
  await main(true)
  await interact()
  await advance()
  await choose(1)
  await waitMode('fishing')
  for (let i = 0; i < 6 && (await t.mode()) === 'fishing'; i++) await press('f', 248)
  await advance()
  await waitMode('play')
}
async function camp() {
  await main(true)
  await snap('01-火塘')
  await interact()
  await advance()
  await waitStage('camp')
  await snap('02-向晚')
  await go('shore')
  await snap('03-岸边')
  await interact()
  await advance()
  await choose(1)
  await snap('04-脚步')
  await advance()
  await waitStage('rush')
}
async function rush() {
  await snap('05-惊醒', 180)
  await press('q', 75)
  await t.aim()
  await forward(() => window.preview.game.mode !== 'play', 11300, true)
  await snap('06-相遇')
  await advance()
  await waitStage('trust')
}
async function trust() {
  await snap('07-相信谁')
  await go('trust')
  await interact()
  await advance()
  await choose(1)
  await waitStage('home')
  await snap('08-赶往药舍')
}
async function house() {
  await go([3.8, -12.6], false, 0.43)
  await go([4.32, -16.97], false, 0.31)
  await press('t', 400)
  await go([6.77, -18.48], false, 0.32)
  await go('indoor', false, 0.48)
  await snap('09-药舍')
  await interact()
  await snap('10-解释')
  await advance()
  await snap('11-抉择')
  await choose(1)
  await waitStage('wood')
}
async function wood() {
  await snap('12-收集')
  await go([4.38, -17], false, 0.41)
  await go([2.57, -13.33], false, 0.45)
  await go('timber')
  await snap('13-海边船板')
  await interact()
  await advance()
  await go([2.3, -11.33], true)
  await go([8.43, -10.19], true)
  await go([13.15, -11.2], true)
  await go([18.7, -17.5], true)
  await go('plank')
  await snap('14-柴棚')
  await interact()
  await advance()
  await waitStage('hunted')
  await snap('15-追逐', 280)
  await press('q')
  await press('f')
  await waitMode('talk')
  await snap('16-背包')
  await choose(2)
  await snap('17-打火机')
  await advance()
  await waitStage('sail')
}
async function sail() {
  await snap('18-再次天亮')
  await go([17.6, -16.8])
  await go([13.43, -10.37], true)
  await go([6.15, -11.21], true)
  await go([2.13, -11.04], true)
  await go([-2.4, -12.51], true)
  await go([-4.59, -12.66], false, 0.32)
  await aim()
  await snap('19-栈桥入口')
  // 到达浮木的互动范围即可。继续一直压住 W 时，引路会把角色留在码头上。
  await go('drift')
  await snap('20-浮木')
  assert.equal((await state()).near, 'drift')
  await interact()
  await advance()
  await choose(1)
  await advance()
  await waitStage('note')
  await snap('21-又回到岛上')
  await advance()
}
async function fork() {
  await go([74.44, -33.5], true)
  await go([69.88, -36.5], true)
  await go([62.52, -38.22], true)
  await go('note')
  await snap('22-枯树字条')
  await interact()
  await advance()
  await waitStage('fork')
  await snap('23-最后的岔路')
  await go([60, -45.42])
  await go([56.77, -48.3])
  await snap('24-血痕')
  await go('left')
  await waitMode('end', 27000)
  const s = await snap('25-原作通关', 1150)
  assert.equal(s.result, '12211221')
  const m = await page.evaluate(() => window.preview.game.data.memory)
  console.log('通关', JSON.stringify(m))
}
try {
  await load()
  const resume = process.env.FROM
  if (resume) {
    const raw = await readFile(dir + '/' + resume + '.json', 'utf8')
    await page.evaluate((raw) => localStorage.setItem('seventh-tide.v1', raw), raw)
    await page.reload()
    await t.ready()
    await cmd('continue')
    await waitSettled()
  } else await start()
  const stage = (await state()).stage
  const path = { cook: camp, rush, trust, home: house, wood, sail, note: fork }
  for (const key of Object.keys(path).slice(Object.keys(path).indexOf(stage))) await path[key]()
  assert.deepEqual(t.issues, [])
} catch (e) {
  await shot('断点', 120)
  throw e
} finally {
  await t.browser.close()
}
