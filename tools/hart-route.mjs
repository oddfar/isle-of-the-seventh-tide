import { makeSession } from './session.mjs'
const t = await makeSession({
  url: process.env.ISLE_URL || 'http://127.0.0.1:4188/',
  width: 1066,
  height: 600,
  dir: '临时/鹿径',
})
try {
  await t.load()
  await t.cmd('new')
  await t.advance()
  await t.waitMode('play')
  const rows = await t.page.evaluate(() => {
    const { island: w } = window.preview
    const c = w.collision
    const spots = [
      [9.06, -0.27],
      [12.33, 1.58],
      [14.2, 2.1],
      [17.71, 1.05],
      [20.41, -0.14],
      [23.25, 1.05],
      [27, 2.11],
      [31, 3.5],
      [33.05, 2.35],
      [36.47, 0.05],
      [39.38, -1.62],
      [43, -3.8],
      [45.93, -7.21],
    ]
    const one = (x, z) => {
      const h = c.ground(x, z)
      let r = 0.2
      while (r < 2.6 && !c.inside(x, h + 0.84, z, r, true)) r += 0.1
      return [x, z, h.toFixed(2), r.toFixed(1), c.water(x, z).toFixed(2)]
    }
    const p = spots.map((v) => one(...v))
    const hazards = []
    for (let i = 1; i < spots.length; i++) {
      const a = spots[i - 1],
        b = spots[i]
      for (let j = 0; j <= 32; j++) {
        const u = j / 32,
          x = a[0] + u * (b[0] - a[0]),
          z = a[1] + u * (b[1] - a[1])
        const test = one(x, z)
        if (Number(test[3]) <= 0.72 || +test[2] - test[4] < 0.09) hazards.push(test)
      }
    }
    return { p, hazards: hazards.slice(0, 20) }
  })
  console.log(JSON.stringify(rows))
} finally {
  await t.browser.close()
}
