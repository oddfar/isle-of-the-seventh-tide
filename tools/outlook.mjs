import { makeSession } from './session.mjs'
import assert from 'node:assert/strict'
import path from 'node:path'
const dir = process.env.DIR || '临时/风景'
const { page, browser, load, issues, wait } = await makeSession({
  url: process.env.ISLE_URL || 'http://127.0.0.1:5177/',
  dir,
  width: Number(process.env.W || 1440),
  height: Number(process.env.H || 810),
})
const names = process.env.ONLY?.split(',')
const frames = [
  ['标题'],
  ['初见', null, null, 0],
  ['入口', [22.9, 5.1, 4.35], [23.65, 4.17, -2.14], 0, 46],
  ['拱崖', [-28.4, 3.8, -73.25], [-49.5, 6.1, -97], 0, 50],
  ['回望', [23.2, 12.42, -59.19], [8, 3, -12], 0, 45],
  ['西海', [-16, 3.2, -26], [-48, 1.3, -99], 0, 58],
  ['海角', [93.65, 3.15, -7], [102, 2.1, -29], 0.15, 55],
  ['石门', [-38, 3.8, -75.5], [-49.5, 8.2, -97], 0.49, 55],
  ['潮汐', [-43, 3.8, -81.4], [-49.5, 7.2, -97], 0.82, 58],
  ['落日', [-8, 3.1, -17], [-84, 12, -60], 0.48, 58],
  ['夜月', [0, 3.1, 2.41], [-23, 13, -95], 1, 47],
  ['海岛', [43, 64, 78], [24, 4, -12], 0, 57],
  ['树下', [1.21, 3.47, 1.15], [4.13, 3.61, -3.69], 0, 57],
]
try {
  await load()
  for (const [name, eye, aim, phase, fov] of frames) {
    if (names && !names.includes(name)) continue
    await page.evaluate(
      ({ name, eye, aim, phase, fov }) => {
        const w = window.preview.island
        if (name !== '标题') document.getElementById('panels').style.display = 'none'
        if (phase != null) w.phase = phase
        if (!eye) return
        w.framing = () => {
          w.rig.fadeBody = true
          w.camera.position.set(...eye)
          w.camera.lookAt(...aim)
          w.camera.fov = fov
          w.camera.updateProjectionMatrix()
          w.camera.updateMatrixWorld()
        }
        w.update(0.017)
      },
      { name, eye, aim, phase, fov }
    )
    await wait(97)
    await page.screenshot({ path: path.join(dir, name + '.png') })
    console.log(name, await page.evaluate(() => [window.preview.info.calls, window.preview.info.triangles]))
  }
  assert.deepEqual(issues, [])
} finally {
  await browser.close()
}
