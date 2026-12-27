import test from 'node:test'
import assert from 'node:assert/strict'
import { Player, still } from '../src/engine/player'
import { FollowCamera } from '../src/engine/camera'
import { Collision } from '../src/engine/collision'
import { coastDistance, surface, waterLevel } from '../src/world/terrain'
import { fresh } from '../src/story/model'
import { readSave } from '../src/story/storage'

function trial(fps: number, origin: readonly [number, number], yaw: number, seconds: number, sea = false) {
  const c = new Collision()
  const p = new Player(c),
    rig = new FollowCamera(c)
  let splash = 0,
    kick = 0,
    limit = 0
  p.swimArea = (x, z) => coastDistance(x, z) > -11.53
  p.teleport(origin, yaw)
  p.onEffect = (cue) => {
    if (cue === 'plunge') splash++
    if (cue === 'swim') kick++
    if (cue === 'deep') limit++
  }
  const motion = { ...still(), heading: yaw, forward: 1, fast: true }
  for (let i = 0; i < fps * seconds; i++) p.update(1 / fps, motion)
  assert.ok(p.swimming)
  assert.equal(splash, 1)
  assert.ok(kick > 0)
  assert.equal(limit > 0, sea)
  const { x, y, z } = p.pos
  assert.ok(Math.abs(y - waterLevel(x, z) + 1.05) < 0.015)
  for (let i = 0; i < fps; i++) p.update(1 / fps, { ...still(), jump: true })
  assert.ok(p.swimming && !p.grounded)
  const s = fresh()
  s.run.anchor = rig.anchor(p)
  assert.ok(readSave(JSON.stringify(s)))
  const a = s.run.anchor
  assert.ok(surface(a.x, a.z) >= waterLevel(a.x, a.z))
  for (let i = 0; i < fps * 10 && p.wet; i++) p.update(1 / fps, { ...motion, heading: yaw + Math.PI })
  assert.ok(p.grounded && !p.swimming && !p.wet)
  return [x, z]
}
test('在湖中踩水、游回岸上，途中读档落在干地，四种帧率均稳定', () => {
  const results = [20, 30, 60, 120].map((fps) => trial(fps, [36.5, -6.83], 0, 2.52))
  assert.ok(Math.max(...results.map((q) => q[1])) - Math.min(...results.map((q) => q[1])) < 0.23)
})
test('近海逆流处不会跌出地图，返回海岸后恢复地面控制', () => {
  for (const fps of [20, 30, 60, 120]) trial(fps, [0, 20], -Math.PI / 2, 8, true)
})
test('追逐和地下空间禁用深水通行，保留原本涉水界限', () => {
  const p = new Player(new Collision())
  p.teleport([36.5, -6.83], 0)
  for (let i = 0; i < 300; i++) p.update(1 / 60, { ...still(), forward: 1, fast: true })
  assert.ok(!p.swimming && p.grounded)
  assert.ok(waterLevel(p.pos.x, p.pos.z) - p.pos.y < 0.51)
})
