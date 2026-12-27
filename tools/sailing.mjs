import { expedition } from './expedition.mjs'
import assert from 'node:assert/strict'
const t = await expedition('归航灯')
const { page, press, wait, visit, shot, cmd, choose, advance, waitMode, save } = t
const sea = () =>
  page.evaluate(() => {
    const g = window.preview.game,
      s = g.sailing,
      h = s.helm
    return {
      boat: g.data.run.sailing,
      anchor: g.data.run.anchor,
      lit: g.data.memory.once,
      clues: g.data.memory.clues,
      near: s.interaction,
      dest: s.target,
      route: s.path,
      guide: s.guidance,
      speed: h?.speed,
      hits: h?.hits,
      mode: g.mode,
      result: g.data.result,
    }
  })
const log = async () => console.log(JSON.stringify(await sea()))
const reload = async () => {
  await press('p')
  await waitMode('pause')
  const before = await sea()
  await page.reload()
  await t.ready()
  await cmd('continue')
  await waitMode('play')
  const after = await sea()
  for (const key of ['x', 'z', 'yaw']) assert.equal(after.boat[key], before.boat[key])
  assert.ok(after.boat.seconds >= before.boat.seconds && after.boat.seconds - before.boat.seconds < 1.6)
  assert.deepEqual(after.anchor, before.anchor)
  await shot('03-海上读档')
}
async function sail(n, id) {
  const scene = id === 'home' ? 'seaPort' : 'sea' + id[0].toUpperCase() + id.slice(1)
  if ((await sea()).dest.id === id && !process.env.CHART) await press('t')
  else {
    await press('m')
    await waitMode('map')
    await shot(n + '-选航灯', 282)
    await cmd('sail-to-' + id)
    await waitMode('play')
  }
  assert.equal((await sea()).dest.id, id)
  console.log('引航 ' + id)
  const start = Date.now()
  await page.keyboard.down('Shift')
  await page.keyboard.down('w')
  try {
    await shot(n + '-航行-' + id, 1636)
    while (Date.now() - start < 55000) {
      const o = await sea()
      if (!o.guide || (o.near === scene && Math.abs(o.speed) < 1.9)) break
      await wait(92)
    }
  } finally {
    await page.keyboard.up('w')
    await page.keyboard.up('Shift')
  }
  await wait(512)
  const res = await sea()
  console.log('抵达 ' + id, JSON.stringify({ p: res.boat, target: res.dest, near: res.near, hits: res.hits }))
  assert.equal(res.near, scene, '未能到达 ' + id)
  assert.equal(res.hits, 0)
  await shot(n + '-到达-' + id, 240)
  await press('f')
  await waitMode('talk')
  await shot(n + '-倾听-' + id, 482)
  await advance()
  if (id === 'gate') return
  await choose(1)
  await waitMode('play')
  await save('经过-' + id)
}
try {
  await t.start()
  const g = await sea()
  if (!g.boat) {
    if (!g.clues.includes('lamp')) {
      if ((await t.state()).stage === 'wake' || !g.clues.length) await visit('coconut')
      await visit('fisher')
      await visit('lens')
      await visit('lightDoor')
    }
    await visit('fisher', { label: '01-钥匙' })
    await visit('moor', { frame: true, label: '02-寻灯号', select: [1] })
  }
  await waitMode('play')
  await shot('03-解缆')
  const initial = await sea()
  assert.ok(initial.boat)
  await log()
  if (!initial.lit.includes('sea-east')) {
    await press('m')
    await waitMode('map')
    await shot('04-航海图')
    await press('m')
    await waitMode('play')
    await sail('05', 'east')
    await reload()
  }
  for (const [n, id] of [
    ['06', 'north'],
    ['07', 'west'],
    ['08', 'south'],
  ]) {
    if (!initial.lit.includes('sea-' + id)) await sail(n, id)
  }
  await save('四灯')
  await sail('09', 'gate')
  await shot('10-天门崖')
  await choose(1)
  await waitMode('film')
  await shot('11-飞灯', 3460)
  await waitMode('end', 15000)
  assert.equal((await shot('12-引航人')).result, 'ferryman')
  await save('结局-ferryman')
  await press('r')
  await waitMode('play')
  assert.equal((await sea()).near, 'seaGate')
  await press('f')
  await advance()
  await choose(2)
  await waitMode('play')
  assert.ok((await sea()).clues.includes('homeward'))
  await shot('13-回程')
  if (process.env.MANUAL) await sail('14', 'home')
  else {
    await press('r')
    await advance()
    await choose(1)
  }
  await waitMode('play')
  const landing = await shot('15-返航')
  assert.ok(!landing.result)
  assert.ok(!(await sea()).boat)
  assert.ok(Math.hypot(landing.px - initial.anchor.x, landing.pz - initial.anchor.z) < 0.2)
  await log()
  assert.deepEqual(t.issues, [])
} catch (e) {
  await shot('断点', 120).catch(() => {})
  await save('断点')
  await log()
  console.log(t.issues)
  throw e
} finally {
  await t.browser.close()
}
