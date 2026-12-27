import test from 'node:test'
import assert from 'node:assert/strict'
import { bankDistance, floorY, marks, prepareFloor, rough, walkway, waterHigh, waterLow } from '../src/cavern/layout'
import {
  boxes,
  collected,
  connected,
  dialGoal,
  envelopes,
  generator,
  holding,
  letters,
  receipt,
  postAction,
  sent,
  sentCount,
  startDrums,
  toPower,
  turn,
} from '../src/cavern/letters'
import { Collision } from '../src/engine/collision'
import { Navigation } from '../src/engine/routes'
import { act, end } from '../src/story/dialogue'
import { apply, dialogueFor, resumeAction } from '../src/story/journey'
import { fresh, knows, rewind } from '../src/story/model'
import { readSave } from '../src/story/storage'

test('同向调一轮会带动右邻轮倒转，从任意组合都能找到解', () => {
  for (let n = 0; n < 216; n++) {
    const d = startDrums()
    d[0] = n % 6
    d[1] = Math.floor(n / 6) % 6
    d[2] = Math.floor(n / 36)
    for (let i = 0; i < 3; i++) {
      const count = toPower(d, i)
      for (let j = 0; j < count; j++) turn(d, i)
    }
    assert.ok(connected(d))
    assert.deepEqual(d, dialGoal)
  }
})
test('涨潮时沉船不可达，退潮后九处都有步行路线', () => {
  prepareFloor()
  let sea = waterHigh
  const collision = new Collision(floorY, () => sea),
    n = new Navigation(collision, rough, walkway)
  for (const [name, d] of Object.entries(marks)) assert.equal(!!n.path(marks.up, d).length, name !== 'hold', name)
  sea = waterLow
  n.clearCache()
  for (const d of Object.values(marks)) assert.ok(n.path(marks.up, d).length > 0)
})
test('不能越过退潮机关直接交信，投错不消耗，回溯保留已投递记忆', () => {
  const s = fresh()
  apply(s, act('descend'))
  assert.ok(s.run.below)
  const p = s.run.below
  apply(s, act('power'))
  apply(s, { kind: 'collect', id: 'hold' })
  assert.equal(holding(s.memory.once).length, 0)
  assert.ok(!s.memory.once.includes(generator))
  p.drum = [...dialGoal]
  apply(s, act('power'))
  assert.ok(s.memory.once.includes(generator))
  for (const id of envelopes) {
    apply(s, dialogueFor(id, s).next)
    assert.ok(s.memory.once.includes(collected(id)))
  }
  assert.equal(holding(s.memory.once).length, 3)
  assert.equal(apply(s, { kind: 'post', id: 'rib', box: 'before' }).scene, 'stampError')
  assert.equal(holding(s.memory.once).length, 3)
  apply(s, act('ascend'))
  assert.ok(!s.run.below)
  apply(s, act('descend'))
  for (const id of envelopes) apply(s, { kind: 'post', id, box: letters[id].box })
  assert.equal(sentCount(s.memory.once), 3)
  apply(s, end('letter'))
  assert.equal(s.result, null)
  apply(s, dialogueFor('mailwoman', s).next)
  assert.ok(s.memory.once.includes(receipt) && knows(s, 'received', 'messages'))
  apply(s, end('letter'))
  assert.equal(s.result, 'letter')
  const copy = readSave(JSON.stringify(s))!
  assert.ok(copy)
  rewind(copy)
  assert.ok(copy.run.below)
  assert.equal(copy.result, null)
  assert.equal(sentCount(copy.memory.once), 3)
  assert.equal(resumeAction(copy).kind, 'idle')
})
test('退信从拾起、重读到投递后，三处信件和三个邮筒的按键提示与对白一致', () => {
  for (const id of envelopes) {
    const box = letters[id].box
    const base = [generator]
    const read = [...base, collected(id)]
    const posted = [...read, sent(id)]
    assert.match(postAction(id, base), /捡起|查看鲸骨|检查沉船/)
    assert.equal(postAction(id, read), '重读旧信')
    assert.equal(postAction(id, posted), '查看信留下的凹痕')
    for (const k of boxes) {
      assert.match(postAction(k, base), /^查看/)
      assert.match(postAction(k, read), /^投进/)
      assert.match(postAction(k, posted), /^查看/)
    }
    const another = envelopes.find((k) => k !== id)!
    assert.match(postAction(box, [...posted, collected(another)]), /^查看/)
    assert.match(postAction(letters[another].box, [...posted, collected(another)]), /^投进/)
  }
})
test('海面和地下数据不能同时生效，坏齿轮和异常位置不能进入存档', () => {
  const s = fresh()
  apply(s, act('descend'))
  assert.ok(readSave(JSON.stringify(s)))
  s.run.below!.drum[0] = 7
  assert.equal(readSave(JSON.stringify(s)), null)
  s.run.below!.drum[0] = 0
  s.run.sailing = { x: 100, z: 2, yaw: 0, seconds: 0 }
  assert.equal(readSave(JSON.stringify(s)), null)
  delete s.run.sailing
  s.run.below!.anchor.x = -400
  assert.equal(readSave(JSON.stringify(s)), null)
})
