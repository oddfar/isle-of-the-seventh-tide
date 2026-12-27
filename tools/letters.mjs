import { expedition } from './expedition.mjs'
const t = await expedition('拆信')
const { page, load, restore, shot, wait } = t
try {
  await load()
  await restore(process.env.SOURCE || 'tests/存档/邮局全程二-收到-cascade.json')
  await t.waitMode('play')
  await page.evaluate(() => {
    const g = window.preview.game
    g.read('cascade')
    g.talk.index = 1
    g.renderLine()
  })
  await wait(1460)
  for (const [name, r, f, y, depth, h, fov] of [
    ['甲', 0.44, -0.13, 1.67, 0.337, 1.08, 43],
    ['乙', 0.41, 0.03, 1.61, 0.337, 1.12, 45],
    ['丙', 0.51, -0.066, 1.46, 0.337, 1.09, 44],
    ['丁', -0.37, -0.01, 1.63, 0.337, 1.12, 47],
    ['戊', 0.32, 0.052, 1.47, 0.337, 1.122, 51],
    ['己', 0.44, -0.11, 1.55, 0.337, 1.16, 34],
  ]) {
    await page.evaluate(
      ({ r, f, y, depth, h, fov }) => {
        const c = window.preview.game.cave,
          p = c.player.pos,
          t = c.player.facing
        const x = Math.sin(t),
          z = -Math.cos(t)
        c.survey(
          [p.x + x * f - z * r, p.y + y, p.z + z * f + x * r],
          [p.x + x * depth, p.y + h, p.z + z * depth],
          fov
        )
      },
      { r, f, y, depth, h, fov }
    )
    await shot(name, 170)
  }
  console.log(t.issues)
} finally {
  await t.browser.close()
}
