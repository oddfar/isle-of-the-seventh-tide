import test from 'node:test'
import assert from 'node:assert/strict'
import { harbor, gate, keel, channel, plot, Helm, launch, signals, allLights } from '../src/marine/chart'
import { gap, angle, smooth } from '../src/engine/math'
import { fresh, remember, rewind } from '../src/story/model'
import { apply } from '../src/story/journey'
import { act, end } from '../src/story/dialogue'
import { readSave } from '../src/story/storage'

test('四盏引航灯、东岸港和拱洞是可用深水，船底不能穿崖', () => {
  assert.equal(keel(...harbor, 0.48), true)
  for (const light of signals) assert.equal(keel(...light.at, 0), true)
  for (let i = -16; i < 22; i++) assert.equal(keel(...channel(0, i), -0.49), true)
  for (const side of [-1, 1]) assert.equal(keel(...channel(11 * side, 1), -0.49), false)
})
test('绘出的航道能绕过实际岛岸与栈桥', () => {
  const stops = [harbor, ...signals.map((s) => s.at), gate, harbor]
  for (let i = 1; i < stops.length; i++) {
    const path = plot(stops[i - 1], stops[i])
    assert.deepEqual(path.at(-1), stops[i])
    for (let j = 1; j < path.length; j++) {
      const a = path[j - 1],
        b = path[j]
      const theta = Math.atan2(b[0] - a[0], a[1] - b[1])
      for (let k = 0; k <= 100; k++) {
        const t = k / 100
        assert.equal(
          keel(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, theta),
          true,
          '第 ' + i + ' 段 ' + JSON.stringify([a, b, t])
        )
      }
    }
  }
})
test('引航灯记忆在回溯中保留，返航还原陆地进度', () => {
  const s = fresh()
  apply(s, act('sailing'))
  assert.ok(!s.run.sailing)
  remember(s, 'lamp')
  remember(s, 'patch')
  apply(s, act('sailing'))
  assert.ok(s.run.sailing)
  for (const { id } of signals) apply(s, { kind: 'lantern', id })
  assert.ok(allLights(s.memory.once))
  const copy = readSave(JSON.stringify(s))!
  assert.ok(copy.run.sailing)
  apply(copy, end('ferryman'))
  assert.equal(copy.result, 'ferryman')
  rewind(copy)
  assert.ok(copy.run.sailing)
  assert.ok(allLights(copy.memory.once))
  apply(copy, act('disembark'))
  assert.equal(copy.run.sailing, undefined)
  assert.equal(copy.run.stage, 'beach')
})
test('帆船倒车、左右舵、紧急停船和触礁之后数据保持有效', () => {
  const a = new Helm(launch())
  for (let k = 0; k < 2800; k++) {
    const u = { sail: k % 610 < 543 ? 1 : -1, helm: Math.sin(k / 338), fast: true, brake: k % 620 > 600 }
    a.update(1 / 30, u)
    assert.ok(keel(a.state.x, a.state.z, a.state.yaw))
    assert.ok(Math.abs(a.speed) <= 11.201)
  }
  for (let k = 0; k < 60; k++) a.update(1 / 30, { sail: 0, helm: 0, fast: false, brake: true })
  assert.ok(Math.abs(a.speed) < 0.001)
})
