import { makeSession } from './session.mjs'
const t = await makeSession({
  url: process.env.ISLE_URL || 'http://127.0.0.1:4188/',
  dir: process.env.DIR || '临时/鹿径演出',
  width: Number(process.env.W || 1160),
  height: Number(process.env.H || 652),
})
const { page, load, shot } = t
const plan = [
  ['deerGrove', 3],
  ['deerPost', 3],
  ['deerWind', 4],
  ['deerLake', 6],
]
try {
  await load()
  for (const [id, n] of plan) {
    if (process.env.ONLY && !process.env.ONLY.split(',').includes(id)) continue
    for (let i = 0; i < n; i++) {
      await page.evaluate(
        ({ id, i, phase }) => {
          const { game: g, player, rig, island: w } = window.preview
          const a = w.steps[id]
          g.data.run.stage = phase > 0.62 ? 'trust' : phase > 0.25 ? 'camp' : 'beach'
          g.begun = true
          w.phase = phase
          g.data.memory.hart = undefined
          w.sync(g.data)
          player.teleport([a[0] - 1.9, a[1] + 0.3], 1.53)
          rig.center(1.53, 0.125, true)
          g.activeSite = id
          if (!i) g.read(id, id)
          g.talk.index = i
          g.renderLine()
        },
        { id, i, phase: Number(process.env.PHASE || 0) }
      )
      await shot(id + '-' + i, id === 'deerLake' && !i ? 1540 : 806)
    }
  }
  console.log(t.issues)
} finally {
  await t.browser.close()
}
