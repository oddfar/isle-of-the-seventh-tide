import test from 'node:test'
import assert from 'node:assert/strict'
import { check, fresh, finish, remember, restart, rewind, copyRun } from '../src/story/model'
import { enterStroll, leaveStroll, flowTime, lightAt, hourText, vistas } from '../src/story/stroll'
import { extraGoals, mainGoals } from '../src/story/targets'
import { dialogueFor } from '../src/story/journey'
import { readSave } from '../src/story/storage'
import { surface, waterLevel } from '../src/world/terrain'

test('散步只对离岛或隐藏结局开放，结束后保留原物品、抉择和新线索', () => {
  let s = fresh()
  assert.equal(enterStroll(s), false)
  finish(s, '11')
  assert.equal(enterStroll(s), false)
  restart(s)
  s.run.stage = 'gift'
  check(s)
  s.run.stage = 'fork'
  s.run.bag.push('compass', 'candle', 'match')
  check(s)
  finish(s, '12211221')
  const history = JSON.stringify(s.history),
    run = copyRun(s.run)
  assert.ok(enterStroll(s))
  assert.equal(s.run.stage, 'roam')
  assert.equal(enterStroll(s), false)
  assert.ok(!s.result)
  assert.equal(mainGoals(s).length, 0)
  assert.ok(extraGoals(s).some((e) => e.site === 'indoor'))
  for (const g of extraGoals(s)) assert.ok(dialogueFor(g.site, s).lines.length > 0)
  assert.ok(!dialogueFor('indoor', s).options.some((q) => q.action.kind === 'stage'))
  remember(s, 'wind')
  s.run.bag.push('lens')
  check(s)
  finish(s, 'exchange')
  s = readSave(JSON.stringify(s))!
  assert.ok(leaveStroll(s))
  assert.deepEqual(s.run, run)
  assert.equal(s.result, '12211221')
  assert.deepEqual(s.memory.clues, ['wind'])
  assert.equal(JSON.stringify(s.history), history)
  assert.equal(s.memory.tides, 2)
  assert.equal(s.memory.deaths.exchange, 1)
  assert.equal(s.memory.deaths['12211221'], 1)
})
test('昼夜流转按游戏时间推进，手动选时、地下与暂停不耗时', () => {
  const s = fresh()
  finish(s, 'dawn')
  enterStroll(s)
  const t = s.stroll!
  flowTime(s, 45)
  assert.equal(lightAt(s), 0)
  t.flow = true
  flowTime(s, 90)
  assert.equal(hourText(t.time), '18∶00')
  assert.ok(Math.abs(lightAt(s) - 0.5) < 0.00001)
  flowTime(s, 90)
  assert.equal(lightAt(s), 1)
  flowTime(s, 180)
  assert.equal(lightAt(s), 0)
  s.run.below = { drum: [1, 2, 3], anchor: { ...s.run.anchor } }
  flowTime(s, 60)
  assert.equal(t.time, 12)
  t.climate = 'rain'
  const saved = readSave(JSON.stringify(s))
  assert.ok(saved?.stroll?.flow && saved.stroll.climate === 'rain')
  assert.equal(readSave(JSON.stringify({ ...s, stroll: null })), null)
  t.time = 365
  assert.equal(readSave(JSON.stringify(s)), null)
  for (const {
    anchor: { x, z },
  } of vistas)
    assert.ok(surface(x, z) > waterLevel(x, z) + 0.02)
})
test('从散步回溯任一抉择，或重开新一轮，都不会带入散步状态', () => {
  const s = fresh()
  check(s)
  finish(s, 'letter')
  enterStroll(s)
  rewind(s, 0)
  assert.ok(!s.stroll && s.run.stage === 'beach' && !s.result)
  finish(s, 'keeper')
  enterStroll(s)
  restart(s)
  assert.ok(!s.stroll && !s.result && s.history.length === 0)
})
