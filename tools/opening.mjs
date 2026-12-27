import { makeSession } from './session.mjs'
import path from 'node:path'
const dir = process.env.DIR || '临时/开场'
const t = await makeSession({
  url: 'http://127.0.0.1:5177/',
  dir,
  width: Number(process.env.W || 1440),
  height: Number(process.env.H || 810),
})
const { page, load, wait } = t
try {
  await load()
  for (const [name, x, d, e, p, yaw, fov] of [
    ['甲', -1.08, 3.8, 1.81, 0.084, -0.051, 51.25],
    ['乙', -1.2, 3.82, 1.79, 0.084, -0.089, 49.12],
    ['丙', -0.89, 3.67, 1.83, 0.08, -0.115, 51.3],
    ['丁', -0.73, 3.44, 1.78, 0.082, -0.134, 51.7],
    ['戊', -0.62, 3.54, 1.76, 0.068, -0.142, 49.27],
    ['己', -1.22, 3.63, 1.68, 0.07, -0.158, 50.2],
  ]) {
    await page.evaluate(
      ({ x, d, e, p, yaw, fov }) => {
        const w = window.preview.island
        w.framing = () => {
          w.rig.fadeBody = false
          w.camera.position.set(x, w.player.pos.y + e, d)
          w.camera.rotation.set(-p, yaw, 0, 'YXZ')
          w.camera.fov = fov
          w.camera.updateProjectionMatrix()
          w.camera.updateMatrixWorld()
        }
        w.update(0.017)
      },
      { x, d, e, p, yaw, fov }
    )
    for (const overlay of [true, false]) {
      await page.evaluate((v) => (document.querySelector('#panels').style.display = v ? '' : 'none'), overlay)
      await wait(96)
      await page.screenshot({ path: path.join(dir, name + (overlay ? '题' : '景') + '.png') })
    }
  }
  console.log(t.issues)
} finally {
  await t.browser.close()
}
