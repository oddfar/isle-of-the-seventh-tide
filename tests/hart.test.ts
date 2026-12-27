import test from 'node:test'
import assert from 'node:assert/strict'
import { check, fresh, knows, restart, rewind } from '../src/story/model'
import { act } from '../src/story/dialogue'
import { apply, dialogueFor } from '../src/story/journey'
import { currentStation, actions, isStation, stations } from '../src/story/hart'
import { extraGoals } from '../src/story/targets'
import { readSave } from '../src/story/storage'
import { deerTrail } from '../src/world/hartpath'
import { locations } from '../src/world/atlas'
import { surface, waterLevel } from '../src/world/terrain'
import { gap } from '../src/engine/math'

test('四站依次解锁，同行属于跨潮汐的记忆，不能提前讲完后面的故事', () => {
  let s = fresh()
  check(s)
  apply(s, act('freeHart'))
  assert.ok(!knows(s, 'antler'))
  for (let i = 0; i < 4; i++) {
    const site = stations[i]
    const goals = extraGoals(s).filter((q) => isStation(q.site))
    assert.equal(goals.length, 1)
    assert.equal(goals[0].site, site)
    assert.equal(currentStation(s), site)
    const scene = dialogueFor(site, s)
    assert.ok(scene.lines.length > 2)
    if (i > 0) {
      const h = s.memory.hart!
      h.progress = 0.63
      apply(s, act(actions[i]))
      assert.equal(h.progress, 0.63)
      assert.ok(!h.follow)
      assert.equal(s.memory.hart?.leg, i)
      s = readSave(JSON.stringify(s))!
      s.memory.hart!.progress = 1
    }
    apply(s, scene.options[0]?.action ?? scene.next)
    assert.equal(s.memory.hart?.leg, Math.min(i + 1, 3))
  }
  assert.ok(knows(s, 'antler') && s.memory.hart?.follow)
  assert.equal(extraGoals(s).filter((q) => isStation(q.site)).length, 0)
  rewind(s)
  restart(s)
  s = readSave(JSON.stringify(s))!
  assert.ok(s.memory.hart?.follow)
  assert.equal(s.history.length, 0)
  assert.equal(s.run.stage, 'beach')
})
test('支线进度损坏时拒绝读取，旧进度和追逐仍然可用', () => {
  const s = fresh()
  assert.ok(readSave(JSON.stringify(s)))
  for (const [leg, progress, follow] of [
    [0, 0, false],
    [0.4, 1, false],
    [1, -0.03, false],
    [4, 1, false],
    [3, 1.02, false],
    [2, 1, true],
    [3, 1, true],
  ] as const) {
    s.memory.hart = { leg, progress, follow }
    assert.equal(readSave(JSON.stringify(s)), null)
  }
  for (const stage of ['rush', 'hunted'] as const) {
    s.run.stage = stage
    assert.ok(!extraGoals(s).some((t) => isStation(t.site)))
  }
})
test('鹿径弧长等分，三段曲线首尾相接且不经过深水和陡坎', () => {
  deerTrail.forEach((way, i) => {
    assert.ok(gap(way.point(0), locations[stations[i]]) < 0.001)
    assert.ok(gap(way.point(1), locations[stations[i + 1]]) < 0.001)
    for (let n = 1; n <= 160; n++) {
      const before = way.point((n - 1) / 160),
        p = way.point(n / 160)
      assert.ok(Math.abs(gap(before, p) - way.length / 160) < 0.004)
      assert.ok(surface(...p) > waterLevel(...p))
      assert.ok(Math.abs(surface(...p) - surface(...before)) < 0.08)
    }
  })
})
