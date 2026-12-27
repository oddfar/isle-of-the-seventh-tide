import test from 'node:test'
import assert from 'node:assert/strict'
import { MusicPlan, scores } from '../src/audio/score'

test('白天两首曲子之间会留出海风，资源没准备好不提前计时', () => {
  const plan = new MusicPlan()
  let i = 0
  for (; i < 50; i++) assert.equal(plan.choose('land', 0, i, false), 'shoreTheme')
  for (; i < 50 + 88; i++) assert.equal(plan.choose('land', 0, i, true), 'shoreTheme')
  for (; i < 50 + 93; i++) plan.choose('land', 0, i, true)
  assert.equal(plan.current, undefined)
  for (; i < 50 + 101; i++) plan.choose('land', 0, i, true)
  assert.equal(plan.current, 'orchard')
  for (; i < 50 + 101 + scores.orchard.seconds + 8; i++) plan.choose('land', 0, i, true)
  assert.equal(plan.current, 'shoreTheme')
})
test('昼夜交界留出迟滞区，登船、入洞、乘风和离岛独立选曲', () => {
  const p = new MusicPlan()
  assert.equal(p.choose('land', 0, 1, true), 'shoreTheme')
  assert.equal(p.choose('land', 0.29, 2, true), 'shoreTheme')
  assert.equal(p.choose('land', 0.39, 3, true), 'russet')
  assert.equal(p.choose('land', 0.29, 4, true), 'russet')
  assert.equal(p.choose('land', 1, 5, true), 'nightSea')
  assert.equal(p.choose('sea', 1, 6, true), 'crosswind')
  assert.equal(p.choose('post', 0.96, 7, true), 'postbox')
  assert.equal(p.choose('air', 1, 8, true), 'swallows')
  assert.equal(p.choose('land', 1, 9, true), 'swallows')
  assert.equal(p.choose('land', 1, 10, true), 'nightSea')
  assert.equal(p.choose('train', 0.5, 11, true), 'homeDate')
  p.reset()
  assert.equal(p.choose('land', 0, 12, true), 'shoreTheme')
})
