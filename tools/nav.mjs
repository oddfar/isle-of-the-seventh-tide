import { makeSession } from './session.mjs'
import assert from 'node:assert/strict'
const t = await makeSession({ url: process.env.ISLE_URL || 'http://127.0.0.1:4188/', dir: '临时/引路' })
try {
  await t.load()
  await t.cmd('new')
  await t.advance()
  const nav = await t.page.evaluate(() => {
    const { island: w } = window.preview
    const n = w.trail.nav
    const L = w.steps
    const places = Object.keys(L)
    const begin = performance.now()
    const paths = places.map((k) => [k, n.path(L.start, k)])
    const ms = (performance.now() - begin) / places.length
    const empty = paths.filter(([, a]) => !a.length)
    const ends = paths.map(([k, a]) => [k, a.length, a.at(-1)?.map((r) => r.toFixed(2))])
    return { ms, empty, ends }
  })
  console.log(JSON.stringify(nav))
  assert.equal(nav.empty.length, 0)
  await t.press('f')
  await t.advance()
  await t.press('t', 330)
  await t.shot('引路')
  await t.press('j')
  await t.cmd('track-fisher')
  await t.shot('鱼市')
  await t.press('Escape')
  await t.press('t', 520)
  await t.shot('远路')
} finally {
  await t.browser.close()
}
