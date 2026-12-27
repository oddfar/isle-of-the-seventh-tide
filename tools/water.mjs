import { makeSession } from './session.mjs'
import { writeFile } from 'node:fs/promises'
import path from 'node:path'
import assert from 'node:assert/strict'

const dir = process.env.DIR || '临时/岸影'
const url = process.env.ISLE_URL || 'http://127.0.0.1:4188/'
const { browser, page, load, issues } = await makeSession({ url, dir, width: 1320, height: 742 })
const shots = [
  ['鹿饮', [38, 3.54, -12.17], [45.15, 3.21, -11.62], 0.22],
  ['月下鹿影', [37.88, 3.41, -14.55], [44.82, 3.43, -13.65], 1],
  ['湖边树影', [26.02, 3.8, -14.24], [39, 2.77, -16.73], 0],
  ['湖边暮色', [27.23, 4.59, -15.27], [39, 3.4, -13.7], 0.5],
  ['旧栈桥', [-5.7, 1.8, -10.11], [-12.6, 1.02, -15.88], 0],
  ['船身', [83, 2.32, 7.44], [89.85, 1.12, 3.8], 0.31],
  ['望回海岸', [-17, 2.81, -12.1], [12.2, 3.8, -12.3], 0.38],
  ['雨天', [-7.74, 0.87, 10.66], [-11.8, 0.22, -10.04], 0.47],
  ['礁石', [-23, 1.86, -69], [-49, 2.55, -98], 0],
  ['子夜', [-23, 1.86, -69], [-49, 2.55, -98], 1],
  ['踏水', [-11.11, 1.28, 7.1], [-6, 0.48, 10.1], 0.21, [-9.26, 9.98]],
]
try {
  await load()
  for (const [name, eye, aim, phase, hero] of shots) {
    const sample = await page.evaluate(
      ({ eye, aim, phase, hero, name }) => {
        const { island: w, player: p, render: r, game: g } = window.preview
        const old = w.framing
        const deer = name.includes('鹿')
        g.begun = true
        w.phase = phase
        w.time = 12.4
        w.climate = name === '雨天' ? 'rain' : 'clear'
        if (deer) {
          p.teleport([45.76, -12.2], -1)
          w.sync(g.data)
          w.hart.onStage = { at: [44.95, -12.95], facing: -1.73, mode: name === '鹿饮' ? 'graze' : 'gaze' }
          for (let i = 0; i < 55; i++) w.hart.frame(0.03, w.time + i * 0.03, phase === 1 ? 1 : 0)
        } else {
          w.hart.onStage = undefined
          w.sync(g.data, true)
        }
        if (hero) p.teleport(hero, -0.27)
        w.framing = () => {
          w.rig.fadeBody = !hero
          w.camera.position.set(...eye)
          w.camera.lookAt(...aim)
          w.camera.fov = 52
          w.camera.updateProjectionMatrix()
          w.camera.updateMatrixWorld()
        }
        const result = []
        for (const enabled of [false, true]) {
          w.mirror.enabled = enabled
          w.update(0, true)
          result.push(r.domElement.toDataURL())
        }
        w.framing = old
        return { images: result, info: [w.sky.water.uniforms.echoWeight.value, w.mirror.calls, w.mirror.triangles] }
      },
      { eye, aim, phase, hero, name }
    )
    if (name.includes('鹿')) assert.ok(sample.info[1] > 0)
    console.log(name, ...sample.info)
    for (const i of [0, 1])
      await writeFile(
        path.join(dir, name + (i ? '乙' : '甲') + '.png'),
        Buffer.from(sample.images[i].split(',')[1], 'base64')
      )
  }
  assert.deepEqual(issues, [])
} finally {
  await browser.close()
}
