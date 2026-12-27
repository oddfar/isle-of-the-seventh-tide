import { expedition } from './expedition.mjs'
import assert from 'node:assert/strict'
/** 通过车站导览按钮和实际按键前进，仅读取位置做断言。 */
export async function railFixture(label) {
  const t = await expedition(label)
  const { waitMode, shot, page, press, cmd, wait } = t
  const info = () =>
    page.evaluate(() => {
      const g = window.preview.game,
        r = g.railway,
        room = r?.room
      const p = room?.player
      return {
        mode: g.mode,
        enabled: r?.active,
        modal: r?.show,
        where: room?.near,
        stage: g.data.rail?.stage,
        x: p?.pos.x,
        z: p?.pos.z,
        view: room?.current,
        yaw: room?.rig.heading,
        leading: room?.trail.leading,
        to: g.data.rail?.destination,
        n: r?.conversation?.line,
        clip: room?.actionTime,
        checked: g.data.rail?.checked,
        seen: g.data.rail?.seen,
        reply: g.data.rail?.reply,
        elapsed: g.data.rail?.seconds,
        open: g.data.rail?.open,
        window: room?.window,
        photo: g.data.memory.clues.includes('ticketHome'),
        original: g.data.result,
      }
    })
  const arrive = async (name, snap = false) => {
    await waitMode('play')
    await press('m')
    await waitMode('rail')
    if (snap) await shot('03-导览')
    await cmd('rail-to-' + name)
    await waitMode('play')
    const s = await info()
    if (s.where !== name) {
      await page.keyboard.down('w')
      if (name !== 'aisle' && name !== 'seat') await page.keyboard.down('Shift')
      try {
        await page.waitForFunction((k) => window.preview.game.railway.room.near === k, name, { timeout: 19500 })
      } finally {
        await page.keyboard.up('w')
        await page.keyboard.up('Shift')
      }
      await wait(217)
    }
    const result = await info()
    console.log('站内实走', name, JSON.stringify([result.x, result.z, result.where, result.leading]))
    assert.equal(result.where, name)
  }
  const inspect = async (name, index, label) => {
    await arrive(name)
    await press('f')
    await waitMode('rail')
    if (label) await shot(label, 731)
    for (let i = 0; i < 10 && (await t.mode()) === 'rail'; ++i) {
      if ((await page.locator('.answers').count()) > 0) {
        await press(String(index || 1))
        break
      }
      await press('f', 159)
    }
    await waitMode('play')
  }
  async function reload() {
    await page.reload()
    await t.ready()
    await cmd('continue')
    await waitMode('play', 24000)
  }

  return { ...t, info, arrive, inspect, reload }
}
