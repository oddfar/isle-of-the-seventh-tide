import { chromium, webkit } from 'playwright'
import { mkdir } from 'node:fs/promises'
import path from 'node:path'
import assert from 'node:assert/strict'

/** 只通过页面按键和鼠标推进剧情。开发版额外读取镜头、脚下坐标和触发状态以便复现。 */
export async function makeSession({
  url = 'http://127.0.0.1:5177/',
  width = 1440,
  height = 810,
  dpr = 1,
  dir = '临时/试玩',
  touch = false,
  engine = 'chrome',
  debug = true,
  headed = false,
} = {}) {
  const browser =
    engine === 'webkit'
      ? await webkit.launch({ headless: true, executablePath: process.env.WEBKIT_PATH })
      : await chromium.launch({
          channel: 'chrome',
          headless: !headed,
          args: ['--enable-gpu', '--disable-background-timer-throttling', '--disable-renderer-backgrounding'],
        })
  const context = await browser.newContext({ viewport: { width, height }, hasTouch: touch, deviceScaleFactor: dpr })
  const page = await context.newPage()
  const issues = []
  await mkdir(dir, { recursive: true })
  const warn = (e) => {
    issues.push(e)
    console.log('浏览器异常', e.slice(0, 600))
  }
  page.on('console', (m) => {
    if (['warning', 'error'].includes(m.type())) warn(m.text())
  })
  page.on('pageerror', (e) => warn(e.message + e.stack))
  page.on('response', (r) => {
    if (r.status() >= 400) warn(r.url() + ' ' + r.status())
  })
  page.on('requestfailed', (r) => {
    if (!r.failure()?.errorText.includes('ABORTED')) warn('请求未成功 ' + r.url())
  })
  page.setDefaultTimeout(7500)
  async function ready() {
    await page.waitForSelector('#splash', { state: 'detached', timeout: 14500 })
    await page.waitForSelector('.title-screen')
  }
  async function load() {
    await page.goto(url)
    await ready()
  }
  const wait = (ms) => page.waitForTimeout(ms)
  const press = async (key, ms = 90) => {
    await page.keyboard.press(key)
    if (ms) await wait(ms)
  }
  const cmd = async (command) => {
    await page
      .locator('[data-cmd="' + command + '"]:visible')
      .first()
      .click()
    await wait(126)
  }
  const mode = () => page.evaluate(() => document.body.dataset.pane)
  const state = () =>
    page.evaluate(() => {
      const p = window.preview
      if (!p)
        return { mode: document.body.dataset.pane, text: document.querySelector('#panels')?.innerText.slice(0, 120) }
      const { game: g, player, controls, rig, island } = p
      const r = (n) => Math.round(n * 100) / 100
      return {
        mode: g.mode,
        stage: g.data.run.stage,
        result: g.data.result,
        choice: g.talk?.id,
        index: g.talk?.index,
        px: r(player.pos.x),
        y: r(player.pos.y),
        pz: r(player.pos.z),
        heading: r(rig.heading),
        lock: controls.locked,
        target: g.hud.way?.site,
        near: g.hud.close?.site,
        portal: !!g.portal,
      }
    })
  const shot = async (name, ms = 440) => {
    if (ms) await wait(ms)
    const s = await state()
    console.log(name, JSON.stringify(s))
    await page.screenshot({ path: path.join(dir, name + '.png') })
    return s
  }
  const waitMode = async (m, timeout = 7100) =>
    page.waitForFunction(
      (mode) =>
        document.body.dataset.pane === mode &&
        !window.preview?.game?.portal &&
        !document.getElementById('veil')?.className,
      m,
      { timeout }
    )
  const waitStage = async (stage) =>
    page.waitForFunction(
      (stage) => window.preview?.game.data.run.stage === stage && !window.preview.game.portal,
      stage,
      { timeout: 8500 }
    )
  const line = () => page.locator('.words').innerText()
  const next = async (n = 1) => {
    for (let i = 0; i < n; ++i) await press('f', 100)
  }
  const advance = async (limit = 24) => {
    for (let i = 0; i < limit; ++i) {
      if ((await mode()) !== 'talk') break
      if ((await page.locator('.answers').count()) > 0) break
      await next()
      if (debug && (await page.evaluate(() => !!window.preview?.game.portal))) break
    }
  }
  const choose = async (n) => {
    await page.waitForSelector('.answer')
    await press(String(n))
    await wait(130)
  }
  const waitSettled = async () => {
    await page.waitForFunction(() => !window.preview?.game?.portal)
    await wait(120)
  }
  const forward = async (until, timeout = 9000, sprint = false) => {
    if (sprint) await page.keyboard.down('Shift')
    await page.keyboard.down('w')
    try {
      await page.waitForFunction(until, undefined, { timeout })
    } finally {
      await page.keyboard.up('w')
      if (sprint) await page.keyboard.up('Shift')
    }
    await wait(240)
  }
  const aim = async () => {
    await press('t', 316)
  }
  const main = async (fast = false) => {
    await waitMode('play')
    if ((await state()).near !== (await state()).target) {
      await aim()
      await forward(
        () => {
          const g = window.preview.game
          return g.mode !== 'play' || g.hud.close?.site === g.hud.way?.site
        },
        9300,
        fast
      )
    }
  }
  const go = async (site, sprint = false, epsilon = 0.53, timeout = 13500) => {
    await waitMode('play')
    const [x, z] = typeof site === 'string' ? await page.evaluate((k) => window.preview.island.steps[k], site) : site
    const held = new Set()
    const setKeys = async (keys) => {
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
    const start = Date.now()
    try {
      for (;;) {
        const { px, pz, mode, heading, near } = await state()
        if (mode !== 'play') break
        const dx = x - px,
          dz = z - pz,
          d = Math.hypot(dx, dz)
        if (d <= epsilon || near === site) break
        const a = Math.atan2(dx, -dz) - heading
        const f = Math.cos(a),
          r = Math.sin(a)
        const keys = []
        if (f > 0.39) keys.push('w')
        if (f < -0.39) keys.push('s')
        if (r > 0.39) keys.push('d')
        if (r < -0.39) keys.push('a')
        if (sprint && d > 1.3) keys.push('Shift')
        await setKeys(keys)
        await wait(43)
        if (Date.now() > start + timeout)
          throw Error('走不到 ' + JSON.stringify(site) + ' ' + JSON.stringify(await state()))
      }
    } finally {
      await setKeys([])
    }
    await wait(192)
  }
  return {
    browser,
    context,
    page,
    load,
    ready,
    wait,
    press,
    cmd,
    state,
    shot,
    mode,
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
    issues,
  }
}
