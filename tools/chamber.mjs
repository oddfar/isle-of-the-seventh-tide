import { makeSession } from './session.mjs'
import assert from 'node:assert/strict'
import path from 'node:path'
const dir = process.env.DIR || '临时/听潮窟'
const t = await makeSession({
  url: 'http://127.0.0.1:5177/',
  dir,
  width: Number(process.env.W || 1376),
  height: Number(process.env.H || 774),
})
const { page, load, wait } = t
const plan = [
  ['初入'],
  ['全景', [31, 9.21, 15.46], [32, 3.8, -18], 58],
  ['邮局', [34.6, 4.7, -8.46], [32, 4.9, -24], 52],
  ['西路', [18.4, 6.45, 12], [10.61, 4.72, -9.6], 52],
  ['鲸骨', [12.1, 5.08, -1.7], [10, 4.5, -8.2], 52],
  ['机房', [51.55, 5.23, 0.7], [55.22, 5.07, -6.83], 52],
  ['瀑布', [47.55, 4.78, -14.91], [52, 5.6, -21.5], 51],
  ['大厅', [32, 4.56, -18.54], [32, 3.75, -25.34], 55],
  ['俯视', [33, 29, -1.2], [32, 2, -6.4], 91],
  ['退潮', [32.6, 7.85, 9.7], [32, 1.71, -4.32], 56, true],
  ['沉船', [33.7, 2.4, 3.3], [32, 0.84, -1.84], 58, true],
  ['童年', [32.9, 4.89, -15.6], [32.6, 4.31, -25.8], 50, true],
]
try {
  await load()
  await page.evaluate(async (low) => {
    const { Chamber } = await import('/src/cavern/chamber.ts')
    const { marks, firstStep } = await import('/src/cavern/layout.ts')
    const { fresh } = await import('/src/story/model.ts')
    const { island: w } = window.preview
    document.getElementById('panels').style.display = 'none'
    const s = fresh()
    s.run.below = { anchor: firstStep(), drum: [1, 3, 1] }
    const room = new Chamber(w.renderer, low)
    window.hollow = { s, room, marks, firstStep }
    room.sync(s, true)
    w.alternate = (dt) => {
      room.update(w.time, dt)
      return true
    }
  }, !!process.env.LOW)
  const check = async (power) =>
    page.evaluate((power) => {
      const { s, room: v, marks, firstStep } = window.hollow
      s.memory.once = power ? ['mail-power'] : []
      v.sync(s, true)
      return Object.entries(marks).map(([k, p]) => [k, v.trail.nav.path([32, 19], p).length])
    }, power)
  console.log('干路', await check(true), '水路', await check(false))
  for (const [name, eye, aim, fov, on] of plan) {
    if (process.env.ONLY && !process.env.ONLY.split(',').includes(name)) continue
    await page.evaluate(
      ({ eye, aim, fov, on }) => {
        const { room, s } = window.hollow
        if (on) {
          s.memory.once = ['mail-power']
          room.sync(s, true)
        }
        if (eye) room.survey(eye, aim, fov)
        else room.clearSurvey()
      },
      { eye, aim, fov, on }
    )
    await wait(265)
    await page.screenshot({ path: path.join(dir, name + '.png') })
    console.log(name, await page.evaluate(() => [window.preview.info.calls, window.preview.info.triangles]))
  }
  assert.deepEqual(t.issues, [])
} finally {
  await t.browser.close()
}
