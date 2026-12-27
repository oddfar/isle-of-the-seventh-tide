import test from 'node:test'
import assert from 'node:assert/strict'
import { AnglingFlow, type AnglingPhase } from '../src/angling/flow'
import {
  canAngle,
  collectedFish,
  fishAt,
  kinds,
  markFish,
  rivers,
  species,
  type Water,
  validBook,
} from '../src/angling/book'
import { fresh, check, finish, restart, rewind } from '../src/story/model'
import { encodeSave, decodeSave } from '../src/story/portable'
import { rng } from '../src/engine/math'
import { anglingSites } from '../src/buildings/anglingSites'
import { depth, surface, waterLevel } from '../src/world/terrain'

function simulate(q: AnglingFlow, seconds: number, rate = 60) {
  for (let n = 0; n < Math.floor(seconds * rate); n++) q.update(1 / rate)
}
function until(q: AnglingFlow, phase: AnglingPhase, rate = 60) {
  for (let i = 0; i < 12 * rate && q.phase !== phase; i++) q.update(1 / rate)
  assert.equal(q.phase, phase)
}
function cast(q: AnglingFlow, seconds: number, rate = 60) {
  q.down()
  simulate(q, seconds, rate)
  q.up()
  assert.equal(q.phase, 'cast')
  until(q, 'wait', rate)
  until(q, 'bite', rate)
}
test('三处钓点、近投与远投对应不同鱼种，投线扇面始终落在水中', () => {
  const seen = new Set()
  assert.equal(canAngle('__proto__'), false)
  for (const [name, spot] of Object.entries(anglingSites)) {
    const { x, z, yaw } = spot
    assert.ok(surface(x, z) > waterLevel(x, z) - 0.06, name + '不是干地')
    const water = name as Water
    assert.deepEqual([fishAt(water, 0.34), fishAt(water, 0.76)], rivers[water].pair)
    for (const kind of rivers[water].pair) {
      assert.equal(kinds[kind].water, name)
      seen.add(kind)
    }
    for (let d = 3.5; d <= 8.501; d += 0.1)
      for (let a = -0.3; a <= 0.301; a += 0.025) {
        const dx = x + d * Math.sin(yaw + a),
          dz = z - d * Math.cos(yaw + a)
        assert.ok(depth(dx, dz) > 0.41, name + ' 在 ' + d + ' 米碰到岸边')
      }
  }
  assert.equal(seen.size, 6)
})
test('固定步长下从 15 到 165 帧都能收线、登记和放生，持续收得过紧会断线', () => {
  for (const hz of [15, 30, 45, 60, 90, 120, 165]) {
    for (const area of ['bay', 'lake', 'east'] as const) {
      const q = new AnglingFlow(area, rng(4785))
      for (const long of [false, true]) {
        cast(q, long ? 1.12 : 0.17, hz)
        assert.equal(q.kind, rivers[area].pair[long ? 1 : 0])
        q.down()
        until(q, 'reel', hz)
        for (let i = 0; i < hz * 15 && q.phase === 'reel'; i++) {
          if (q.tension > 0.72) q.up()
          if (q.tension < 0.35) q.down()
          q.update(1 / hz)
          assert(Number.isFinite(q.tension) && q.tension >= 0 && q.tension <= 1)
        }
        assert.equal(q.phase, 'land')
        const [min, max] = kinds[q.kind].size
        assert(q.size >= min && q.size <= max)
        simulate(q, 1.18, hz)
        q.down()
        q.up()
        until(q, 'ready', hz)
      }
      cast(q, 0.93, hz)
      q.down()
      until(q, 'missed', hz)
      assert.equal(q.miss, 'snap')
    }
  }
})
test('晚起竿、鱼线松脱、轻松模式和失焦取消蓄力互不干扰', () => {
  const q = new AnglingFlow('bay', rng(724))
  q.down()
  simulate(q, 0.8)
  q.breakHold()
  q.up()
  assert.equal(q.charge, 0)
  assert.equal(q.castNumber, 0)
  const first = q.biteWindow
  cast(q, 0.6)
  until(q, 'missed')
  assert.equal(q.miss, 'late')
  assert(q.biteWindow > first)
  until(q, 'ready')
  cast(q, 0)
  q.down()
  q.up()
  until(q, 'missed')
  assert.equal(q.miss, 'slack')
  until(q, 'ready')
  q.assist = true
  cast(q, 0.65)
  until(q, 'reel')
  simulate(q, 7)
  assert.equal(q.phase, 'reel')
  q.down()
  until(q, 'land')
  assert.equal(q.failed, 0)
})
test('六种鱼的首遇轮次、个人纪录、夜钓与六鱼后记跨回溯保留，旧存档无需升级', () => {
  const s = fresh()
  assert(decodeSave(encodeSave(s)))
  check(s)
  for (const [i, kind] of species.entries()) {
    const entry = markFish(s, kind, kinds[kind].size[0], false)
    assert(entry.fresh)
    assert.equal(entry.complete, i === 5)
  }
  finish(s, '11')
  rewind(s)
  restart(s)
  const result = markFish(s, 'silver', 32.4, true)
  assert.equal(result.fresh, false)
  assert.equal(result.best, true)
  assert.equal(result.complete, false)
  const data = decodeSave(encodeSave(s))
  assert(data && validBook(data.memory.angling!))
  assert.equal(collectedFish(data.memory.angling).length, 6)
  assert.deepEqual(data.memory.angling!.silver, { longest: 32.4, first: 1, count: 2, night: true })
  for (const invalid of [
    { ...data.memory.angling, other: {} },
    { silver: { longest: 665, count: 1, first: 1, night: false } },
    null,
    [],
  ]) {
    assert.equal(decodeSave(JSON.stringify({ ...s, memory: { ...s.memory, angling: invalid } })), null)
  }
})
