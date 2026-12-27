import { makeSession } from './session.mjs'
import { writeFile, readFile, mkdir } from 'node:fs/promises'
import path from 'node:path'
import assert from 'node:assert/strict'

/** 除非指定断点文件，全程只读世界坐标、使用真实按键，不修改游戏或存档。 */
export async function expedition(name = '支线通关') {
  const dir = process.env.DIR || '临时/' + name
  const t = await makeSession({
    url: process.env.ISLE_URL || 'http://127.0.0.1:4188/',
    width: 1366,
    height: 768,
    dir,
  })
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
  const held = new Set()
  const keyset = async (keys) => {
    for (const k of Array.from(held))
      if (!keys.includes(k)) {
        await page.keyboard.up(k)
        held.delete(k)
      }
    for (const k of keys)
      if (!held.has(k)) {
        await page.keyboard.down(k)
        held.add(k)
      }
  }
  const route = async (dest) =>
    page.evaluate((to) => {
      const { player, island } = window.preview
      return island.trail.nav.path([player.pos.x, player.pos.z], to)
    }, dest)
  const walk = async (dest, { fast = true, center = false, turn = false, halt = true } = {}) => {
    await waitMode('play')
    const start = Date.now()
    const before = await state()
    if (turn) await aim()
    let lastX = before.px,
      lastZ = before.pz,
      lastTick = start,
      stops = 0
    const reset = async () => {
      const list = await route(dest)
      assert.ok(list.length, '没有线路 ' + dest + ' ' + JSON.stringify(await state()))
      return list.slice(1)
    }
    let pts = await reset()
    let i = 0
    try {
      while (i < pts.length) {
        const { px, pz, mode, heading, near, stage } = await state()
        if (mode !== 'play' || stage !== before.stage) break
        if (near === dest && !center) break
        const [x, z] = pts[i]
        const dx = x - px,
          dz = z - pz,
          d = Math.hypot(dx, dz)
        const last = i === pts.length - 1
        if (d < (last ? 0.285 : 0.438)) {
          i++
          continue
        }
        const a = Math.atan2(dx, -dz) - heading
        const f = Math.cos(a),
          r = Math.sin(a)
        const keys = []
        if (f > 0.39) keys.push('w')
        if (f < -0.39) keys.push('s')
        if (r > 0.39) keys.push('d')
        if (r < -0.39) keys.push('a')
        if (fast && d > 1.16) keys.push('Shift')
        await keyset(keys)
        await wait(32)
        if (Date.now() > lastTick + 700) {
          if (Math.hypot(px - lastX, pz - lastZ) < 0.16) {
            stops++
            if (stops > 2)
              throw Error(
                '实际移动被阻挡 ' +
                  dest +
                  '，当前点 ' +
                  pts[i] +
                  '，余下 ' +
                  JSON.stringify(pts.slice(i)) +
                  ' ' +
                  JSON.stringify(await state())
              )
            await keyset([])
            await press('Space', 55)
            pts = await reset()
            i = 0
          }
          lastX = px
          lastZ = pz
          lastTick = Date.now()
        }
        if (Date.now() > start + 53000) throw Error('寻路超时 ' + dest + ' ' + JSON.stringify(await state()))
      }
    } finally {
      await keyset([])
    }
    await wait(182)
    const s = await state()
    if (halt && s.mode === 'play' && typeof dest === 'string' && s.near !== dest) {
      await wait(340)
      if ((await state()).near !== dest) throw Error('目标无法交互 ' + dest + ' ' + JSON.stringify(await state()))
    }
  }
  const save = async (name) => {
    const raw = await page.evaluate(() => localStorage.getItem('seventh-tide.v1'))
    if (raw) await writeFile(dir + '/' + name + '.json', raw)
  }
  const restore = async (source) => {
    const raw = await readFile(source, 'utf8')
    await page.evaluate((raw) => localStorage.setItem('seventh-tide.v1', raw), raw)
    await page.reload()
    await t.ready()
    await cmd('continue')
    await waitSettled()
  }
  const visit = async (site, { label, select = [], check, delay, frame = false, turn = false } = {}) => {
    await walk(site, { turn })
    if (frame) await shot(label + '-现场', 240)
    await press('f')
    await waitMode('talk')
    if (label) await shot(label, delay ?? 360)
    await advance()
    for (const idx of select) {
      await choose(idx)
      await advance()
    }
    await waitSettled()
    if (check) assert.equal((await state()).stage, check)
    await save('经过-' + site)
    const s = await state()
    console.log('到达 ' + site + ' → ' + s.stage + ' ' + s.mode + ' ' + (s.result || ''))
  }
  const start = async () => {
    await load()
    if (process.env.FROM) await restore(process.env.FROM)
    else {
      await cmd('new')
      await advance()
      await waitMode('play')
    }
  }
  const net = async () => {
    await visit('fish', { select: [1] })
    await waitMode('fishing')
    for (let i = 0; i < 6 && (await t.mode()) === 'fishing'; i++) await press('f', 248)
    await advance()
    await waitMode('play')
  }
  return { ...t, dir, start, restore, save, walk, route, visit, net }
}
