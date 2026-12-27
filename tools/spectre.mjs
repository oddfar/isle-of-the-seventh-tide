import { makeSession } from './session.mjs'
import { writeFile } from 'node:fs/promises'
import path from 'node:path'
import assert from 'node:assert/strict'

const dir = process.env.DIR || '临时/惊魂取景'
const { page, browser, load, issues } = await makeSession({
  url: process.env.ISLE_URL || 'http://127.0.0.1:5177/',
  dir,
  width: 856,
  height: 482,
})
try {
  await load()
  for (const name of ['wake', 'haunt']) {
    const result = await page.evaluate(async (name) => {
      const T = await import('/tools/probes.ts')
      const { game, camera, player, rig, island: w, render } = window.preview
      const dem = game.cine.drama
      game.begun = true
      game.data.run.stage = name === 'wake' ? 'camp' : 'wood'
      w.sync(game.data)
      const place = name === 'wake' ? [-0.63, 19.28] : [18.32, -18.52]
      player.teleport(place, -1.03)
      rig.center(-1.03, 0.22, true)
      game.read(name, name === 'wake' ? 'shore' : 'plank')
      w.phase = 1
      const base = w.time
      const sizes = [296, 167]
      const sheet = document.createElement('canvas'),
        dc = sheet.getContext('2d')
      sheet.width = sizes[0] * 4
      sheet.height = sizes[1] * 3
      game.talk.index = name === 'wake' ? 2 : 1
      game.renderLine()
      const tmp = new T.Vector3(),
        ray = new T.Raycaster(),
        eyes = new T.Vector3()
      const dir = new T.Vector3(),
        hands = []
      dem.ghost.root.traverse((node) => {
        if (node.isMesh && (node.name.includes('手') || node.name.includes('袖'))) hands.push(node)
      })
      let missed = 0,
        lost = 0,
        clips = 0,
        blocked = 0,
        frames = 0
      const head = dem.ghost.root.getObjectByName('垂首')
      const frame = w.framing
      for (let i = 0; i < 12; i++) {
        const k = 0.31 + i * 2.08
        for (let j = 0; j <= 7; j++) {
          const elapsed = 0.14 + j * 0.073
          w.time = k + elapsed
          w.framing = () => dem.stare(0.062, elapsed, name === 'haunt')
          if (j === 4) {
            w.update(0)
            dc.drawImage(render.domElement, (i % 4) * sizes[0], Math.floor(i / 4) * sizes[1], ...sizes)
          } else {
            dem.stare(0.062, elapsed, name === 'haunt')
            camera.updateMatrixWorld()
          }
          dem.ghost.root.updateMatrixWorld(true)
          for (const s of [-1, 1]) {
            head.localToWorld(eyes.set(4 * s, 11.86, -10.34))
            const d = dir.subVectors(eyes, camera.position).length()
            const q = tmp.copy(eyes).project(camera)
            if (Math.abs(q.x) > 0.9 || Math.abs(q.y) > 0.8) lost++
            ray.set(camera.position, dir.normalize())
            ray.far = d - 0.025
            const hand = ray.intersectObjects(hands, false)[0]
            if (hand) missed++
            if (hand?.distance < 0.09) clips++
          }
          if (!w.collision.visible(camera.position, eyes)) blocked++
          frames++
        }
      }
      w.framing = frame
      w.time = base
      return { image: sheet.toDataURL(), missed, lost, blocked, clips, frames }
    }, name)
    const { image, ...stats } = result
    console.log(name, stats)
    await writeFile(path.join(dir, name + '.png'), Buffer.from(image.split(',')[1], 'base64'))
  }
  assert.deepEqual(issues, [])
} finally {
  await browser.close()
}
