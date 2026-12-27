import { makeSession } from './session.mjs'
const t = await makeSession({
  url: process.env.ISLE_URL || 'http://127.0.0.1:4188/',
  dir: process.env.DIR || '临时/结局取景',
  width: Number(process.env.W || 1152),
  height: Number(process.env.H || 648),
})
const { page, load, shot } = t
const plan = {
  11: ['gift', [0.87, -5.2, 0.17], [0.91, 2.24, 3.54]],
  121: ['camp', [10.06, 14.18, 2.9], [0.7, 2.14]],
  1222: ['trust', [0.33, -6.56, -0.27], [0.92, 1.58, 2.38]],
  12212: ['decide', [6.8, -18.48, 1.04], [0.7, 2.11]],
  122111: ['hunted', [18.32, -18.52, -2.08], [0.76]],
  122113: ['hunted', [-1.45, -13.9, -1.47], [0.85]],
  1221121: ['sail', [-12.36, -17.3, -1.04], [1.04, 3.15, 4.52]],
  12211221: ['fork', [55.9, -50.37, -0.43], [0.38, 4, 8.05, 9.76, 11.33, 13.07, 14.94]],
  12211222: ['fork', [67.983, -50.476, 0.523], [0.23, 0.84, 1.42, 1.77, 2.3]],
  keeper: ['decide', [6.8, -18.48, 1.04], [0.18, 0.98, 1.78, 2.68, 3.54, 4.44]],
  exchange: [
    'decide',
    [26.31, -14.5, 1.19],
    [0.32, 1.93, 2.77, 3.54, 4.6, 5.27, 5.91, 6.52, 6.91, 7.53, 8.48, 9.23, 9.98, 10.56, 11.86],
  ],
  dawn: ['fork', [55.9, -50.37, -0.43], [1.25, 4.18, 7.36, 9.86, 11.3, 12.67, 14.3]],
}
try {
  await load()
  for (const [id, [stage, pose, times]] of Object.entries(plan)) {
    if (process.env.ONLY && !process.env.ONLY.split(',').includes(id)) continue
    await page.evaluate(
      ({ id, stage, pose }) => {
        const { game: g, player, rig } = window.preview
        const w = g.world
        g.films.stop()
        g.data.run.stage = stage
        g.begun = true
        w.phase = stage === 'camp' || stage === 'fork' ? 0.5 : stage === 'sail' || stage === 'gift' ? 0 : 1
        w.sync(g.data)
        player.teleport(pose.slice(0, 2), pose[2])
        rig.center(pose[2], 0.109, true)
        g.data.result = id
        g.showFilm(id)
      },
      { id, stage, pose }
    )
    if (id === '12211221' || id === 'dawn' || id === 'exchange')
      await page.waitForFunction(() => window.preview.game.films.departure)
    for (const n of times) {
      await page.evaluate((n) => (window.preview.game.films.t = n - 0.235), n)
      await shot(id + '-' + n, 171)
    }
  }
  console.log(t.issues)
} finally {
  await t.browser.close()
}
