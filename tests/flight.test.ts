import test from 'node:test'
import assert from 'node:assert/strict'
import {
  Airborne,
  bearing,
  deckY,
  firstKite,
  kites,
  kiteFlag,
  onPlatform,
  readyToLaunch,
  walkDeck,
  wingCount,
} from '../src/skyway/gliding'
import { Collision } from '../src/engine/collision'
import { gap, rng } from '../src/engine/math'
import { copyRun, fresh, remember } from '../src/story/model'
import { apply, resumeAction } from '../src/story/journey'
import { act } from '../src/story/dialogue'
import { readSave } from '../src/story/storage'

test('修灯后登台，不改变海岛锚点，回到塔门可接着走主线', () => {
  const s = fresh(),
    anchor = { ...s.run.anchor }
  apply(s, act('loft'))
  assert.equal(s.run.flight, undefined)
  remember(s, 'lamp')
  apply(s, act('loft'))
  assert.ok(s.run.flight?.deck)
  assert.deepEqual(s.run.anchor, anchor)
  const loaded = readSave(JSON.stringify(s))!
  assert.ok(loaded.run.flight?.deck)
  assert.equal(loaded.run.flight.y, deckY)
  assert.equal(resumeAction(loaded).kind, 'idle')
  apply(loaded, act('descend'))
  assert.equal(loaded.run.below, undefined)
  apply(loaded, act('downTower'))
  assert.deepEqual(loaded.run.anchor, anchor)
})
test('观测台四面和望远镜底座不能穿过，起飞板可以走到', () => {
  const p = readyToLaunch()
  for (let n = 0; n < 50; n++) walkDeck(p, 0, 0.1)
  assert.ok(p.z + 55.5 > 7 && p.z + 55.5 < 7.25)
  const random = rng(731)
  for (let i = 0; i < 10000; i++) {
    walkDeck(p, (random() - 0.5) * 0.51, (random() - 0.5) * 0.37)
    assert.ok(onPlatform(p.x - 24, p.z + 55.5))
  }
  assert.ok(!onPlatform(-2.32, 5.56))
})
test('以不同步长模拟，转向辅助能带两档空速依次飞过七只纸燕', () => {
  const solids = new Collision()
  for (const frame of [15, 30, 60, 120])
    for (const forward of [0, 1]) {
      const p = readyToLaunch(),
        d = new Airborne(p, solids)
      const flags: string[] = []
      d.launch()
      for (let i = 0; i < frame * 38 && flags.length < 7; i++) {
        const n = firstKite(flags),
          k = kites[n]
        const end = d.step(1 / frame, { turn: 0, forward, fast: false, guide: bearing(p.x, p.z, k.p) })
        assert.ok(!end)
        if (gap([p.x, p.z], k.p) < 2.13 && Math.abs(p.y + 1.5 - k.height) < 2.56) flags.push(kiteFlag(n))
      }
      assert.equal(wingCount(flags), 7)
    }
})
test('飞行存档中途恢复，借风有冷却，收翼后能落地', () => {
  const s = fresh()
  remember(s, 'lamp')
  apply(s, act('loft'))
  const solid = new Collision(),
    p = s.run.flight!
  const d = new Airborne(p, solid)
  d.launch()
  const input = { turn: 0, forward: 0.1, fast: false }
  for (let i = 0; i < 76; i++) d.step(1 / 45, input)
  const backup = copyRun(s.run)
  assert.ok(d.boost())
  assert.ok(!d.boost())
  assert.equal(backup.flight!.charge, 0)
  const loaded = readSave(JSON.stringify(s))
  assert.ok(loaded && loaded.run.flight)
  const next = new Airborne(loaded.run.flight, solid)
  assert.ok(!next.boost())
  loaded.run.flight.fold = true
  let arrival
  for (let i = 0; i < 420 && !arrival; i++) arrival = next.step(1 / 40, input)
  assert.equal(arrival?.reason, 'land')
  assert.ok(arrival?.point)
})
test('不会把坠海的坐标覆盖到陆地，非法飞行状态不接受', () => {
  const s = fresh()
  s.run.flight = { ...readyToLaunch(), x: -17, z: 22, deck: false, fold: true, y: 0.22, vertical: -4 }
  const a = new Airborne(s.run.flight, new Collision())
  const finish =
    a.step(0.092, { turn: 0, forward: 0, fast: false }) ||
    a.step(0.092, { turn: 0, forward: 0, fast: false }) ||
    a.step(0.092, { turn: 0, forward: 0, fast: false })
  assert.equal(finish?.reason, 'sea')
  assert.equal(finish?.point, undefined)
  assert.equal(s.run.anchor.x, 0)
  s.run.flight.yaw = Infinity
  assert.equal(readSave(JSON.stringify(s)), null)
})
