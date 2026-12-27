import { makeSession } from './session.mjs'
const t = await makeSession({
  url: process.env.ISLE_URL || 'http://127.0.0.1:5177/',
  dir: process.env.DIR || '临时/取景',
  width: Number(process.env.W || 1160),
  height: Number(process.env.H || 652),
})
const { load, page, wait, shot } = t
const plan = [
  ['overlook', 'gift', 'overlook', 0, 1.42],
  ['overlook', 'gift', 'overlook', 1, 1.72],
  ['overlook', 'gift', 'overlook', 2, 1.32],
  ['overlook', 'trust', 'overlook', 0, 1.24],
  ['overlook', 'trust', 'overlook', 3, 1.14],
  ['dock', 'gift', 'dock', 0, 1.44],
  ['dock', 'gift', 'dock', 1, 0.6],
  ['dock', 'gift', 'dock', 2, 0.82],
  ['dock', 'trust', 'dock', 0, 1.45],
  ['dock', 'trust', 'dock', 2, 0.79],
  ['float', 'sail', 'drift', 0, 1.3],
  ['float', 'sail', 'drift', 1, 0.65],
  ['float', 'sail', 'drift', 2, 1.5],
  ['wake', 'camp', 'shore', 0, 1.1],
  ['wake', 'camp', 'shore', 1, 1.3],
  ['wake', 'camp', 'shore', 2, 0.36],
  ['wake', 'camp', 'shore', 2, 1.9],
  ['haunt', 'wood', 'plank', 1, 0.37],
  ['haunt', 'wood', 'plank', 2, 0.91],
  ['backpack', 'hunted', 'plank', 0, 1],
  ['scorched', 'hunted', 'plank', 0, 0.54],
  ['scorched', 'hunted', 'plank', 0, 1.5],
  ['mirror', 'camp', 'mirror', 0, 1.05],
  ['mirror', 'camp', 'mirror', 1, 0.83],
  ['mirror', 'camp', 'mirror', 2, 1.12],
  ['truth', 'decide', 'indoor', 1, 1.53],
]
const poses = {
  overlook: [66.49, -15.24, -0.7],
  dock: [-10.74, -16.76, -1.03],
  drift: [-8.67, -15.26, -1.23],
  shore: [-0.63, 19.28, -2.9],
  plank: [18.32, -18.52, -2.08],
  mirror: [26.05, -15.1, 1.57],
  indoor: [6.81, -18.41, 1.04],
}
try {
  await load()
  for (const [id, stage, site, index, delay] of plan) {
    if (process.env.ONLY && !process.env.ONLY.split(',').includes(id)) continue
    await page.evaluate(
      ({ id, stage, site, index, pose }) => {
        const { game: g, player, rig } = window.preview
        const w = g.world
        g.data.run.stage = stage
        g.begun = true
        w.phase = stage === 'gift' ? 0 : stage === 'camp' ? 0.5 : stage === 'sail' ? 0.05 : 1
        w.sync(g.data)
        player.teleport(pose.slice(0, 2), pose[2])
        rig.center(pose[2], 0.109, true)
        g.activeSite = site
        g.read(id, site)
        g.talk.index = index
        g.renderLine()
      },
      { id, stage, site, index, pose: poses[site] }
    )
    await shot(id + '-' + index + '-' + delay + '-' + stage, delay * 1000)
  }
  console.log(t.issues)
} finally {
  await t.browser.close()
}
