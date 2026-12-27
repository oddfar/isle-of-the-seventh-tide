import { makeSession } from './session.mjs'
const t = await makeSession({
  url: process.env.ISLE_URL || 'http://127.0.0.1:4188/',
  dir: process.env.DIR || '临时/持票',
  width: 1066,
  height: 600,
})
const { page, load, shot } = t
try {
  await load()
  await page.evaluate(() => {
    const { game: g, player, rig, island: w } = window.preview
    g.data.run.stage = 'beach'
    g.begun = true
    w.phase = 0
    w.sync(g.data)
    player.teleport([31.15, 2.65], 1.53)
    rig.center(1.53, 0.125, true)
    g.activeSite = 'deerWind'
    g.read('deerWind', 'deerWind')
    g.talk.index = 1
    g.renderLine()
    const old = w.framing
    w.framing = (dt) => {
      old(dt)
      const hand = w.directorPose.parcel.at.clone()
      const ticket = w.scene.getObjectByName('第零号行李票')
      const [q, slope, palm, grip] = window.drift || [
        [0.133, -0.025, 0],
        [-0.64, 0.52, -0.65],
        [-0.46, 0.72, 0.68],
        0.5,
      ]
      if (q.length === 0) delete w.directorPose.handLink
      else {
        hand.copy(
          ticket.position
            .clone()
            .set(...q)
            .applyQuaternion(ticket.quaternion)
            .add(ticket.position)
        )
        w.directorPose.parcel = { at: hand, fingers: slope, palm, bend: [0.48, -0.89, 0.14], grip }
      }
    }
  })
  let i = 0
  const grips = [
    [[0.138, -0.017, -0.008], [-0.68, 0.46, -0.57], [-0.15, 0.82, 0.59], 0.36],
    [[0.137, -0.017, -0.008], [-0.72, 0.38, -0.6], [-0.75, 0.58, 0.64], 0.69],
    [[0.143, -0.019, -0.008], [-0.52, 0.68, -0.6], [-0.98, 0.37, 0.31], 0.32],
  ]
  const vectors = []
  for (const a of [-0.9, -0.64, -0.35, -0.1])
    for (const x of [0.128, 0.142, 0.159])
      vectors.push([[x, -0.049, -0.003], [a, 0.61, -0.72], [-0.8, -0.25, -0.12], 0.31])
  for (const vector of process.env.FIRST ? grips : vectors) {
    await page.evaluate((v) => (window.drift = v), vector)
    await t.wait(327)
    const result = await page.evaluate(() => {
      const { island: w } = window.preview,
        hero = w.hero
      const paper = w.scene.getObjectByName('第零号行李票')
      const from = hero.handR.getWorldPosition(w.player.pos.clone())
      const diff = w.directorPose.parcel.at.distanceTo(from)
      const xyz = paper.worldToLocal(from)
      return [diff?.toFixed(3), ...xyz.toArray().map((a) => a.toFixed(3))]
    })
    console.log('目标、掌心误差及票面相对位置', vector, result)
    await shot('样本' + ++i, 76)
  }
} finally {
  await t.browser.close()
}
