import test from 'node:test'
import assert from 'node:assert/strict'
import { check, fresh, finish, knows, restart, rewind } from '../src/story/model'
import { enterStroll } from '../src/story/stroll'
import { encodeSave, decodeSave } from '../src/story/portable'
import { depart, enterStation, kinematics, resetRide, rideCamera, tickRide, validRail, visit } from '../src/rail/trip'
import { MusicPlan } from '../src/audio/score'

test('只在普通离岛及真结局开放月台，车票和座位分两步验证', () => {
  let s = fresh()
  assert.equal(enterStation(s), false)
  for (const id of ['11', 'keeper', 'ferryman', 'exchange', 'letter'] as const) {
    finish(s, id)
    assert.ok(!enterStation(s))
    restart(s)
  }
  for (const id of ['12211221', 'dawn'] as const) {
    s = fresh()
    s.run.stage = 'fork'
    check(s)
    finish(s, id)
    assert.ok(enterStation(s))
    assert.ok(!depart(s))
    visit(s, 'seat')
    assert.equal(s.rail?.stage, 'walk')
    visit(s, 'ticket')
    assert.ok(s.rail?.checked)
    assert.equal(s.rail?.destination, 'board')
    visit(s, 'board')
    visit(s, 'seat')
    assert.ok(depart(s))
    const old = JSON.stringify(s.run)
    s.rail!.open = true
    for (let i = 0; i < 720; i++) tickRide(s, 1 / 30)
    s = decodeSave(encodeSave(s))!
    assert.ok(Math.abs(s.rail!.seconds - 24) < 0.00001)
    assert.equal(rideCamera(s.rail!), 1)
    assert.ok(s.rail?.open)
    assert.equal(tickRide(s, 40.5), true)
    assert.equal(tickRide(s, 0.5), false)
    assert.ok(knows(s, 'ticketHome'))
    assert.ok(s.memory.once.includes('let-air-in'))
    assert.equal(s.rail!.seconds, 64)
    assert.equal(JSON.stringify(s.run), old)
    assert.equal(s.result, id)
    resetRide(s.rail!)
    assert.equal(s.rail!.seconds, 0)
    assert.equal(s.rail!.checked, true)
    rewind(s)
    assert.ok(!s.rail)
    assert.equal(s.result, null)
    assert.equal(s.run.stage, 'fork')
    assert.ok(decodeSave(encodeSave(s)))
  }
})
test('加减速距离由时间积分决定，60 与 120 帧的行程一致', () => {
  for (const rate of [20, 30, 60, 120]) {
    let meters = 0
    for (let i = 0; i < 64 * rate; i++) {
      const m = kinematics(i / rate)
      const n = kinematics((i + 1) / rate)
      meters += (m.speed + n.speed) / (2 * rate)
      assert.ok(m.speed >= 0 && m.speed <= 20)
      assert.ok(n.distance >= m.distance)
      assert.ok(Math.abs(n.distance - meters) < 0.002)
    }
    assert.ok(Math.abs(meters - 1080) < 0.0001)
  }
  assert.equal(kinematics(0).distance, 0)
  assert.equal(kinematics(10).distance, 100)
  assert.equal(kinematics(54).distance, 980)
  assert.equal(kinematics(64).distance, 1080)
  assert.equal(kinematics(64).speed, 0)
})
test('站台恢复拒绝坏位置、重复条目和越界机位，换回散步保留原结局', () => {
  const s = fresh()
  finish(s, 'dawn')
  enterStation(s)
  const r = s.rail!
  assert.ok(validRail(r))
  assert.ok(!validRail({ ...r, anchor: { ...r.anchor, z: 990 } }))
  assert.ok(!validRail({ ...r, seen: ['mail', 'mail'] }))
  assert.ok(!validRail({ ...r, view: 6 }))
  assert.ok(!validRail({ ...r, seconds: NaN }))
  assert.ok(!validRail({ ...r, stage: 'arrival' }))
  assert.ok(!decodeSave(encodeSave({ ...s, result: '11' })))
  assert.ok(enterStroll(s))
  assert.equal(s.rail, undefined)
  assert.equal(s.stroll!.ending, 'dawn')
})
test('站前、出发与返岛分开选曲', () => {
  const p = new MusicPlan()
  assert.equal(p.choose('station', 0.38, 1, true), 'russet')
  assert.equal(p.choose('riding', 1, 12, true), 'windowsill')
  assert.equal(p.choose('land', 0, 80, true), 'shoreTheme')
})

test('车门三点六厘米的落差不会卡住慢走、起步或不同帧率的玩家', async () => {
  const { Collision } = await import('../src/engine/collision')
  const { Player, still } = await import('../src/engine/player')
  const { PlatformRoute } = await import('../src/rail/navigation')
  const c = new Collision(
    (x, z) => (Math.abs(x) < 20 && z < -1.206 ? 0.036 : 0),
    () => -100
  )
  for (const sign of [-1, 1]) {
    c.box({ x: sign * 4.74, z: -1.55, w: 8, d: 0.28, from: -0.4, to: 2.11 })
  }
  const route = new PlatformRoute(c)
  assert.ok(route.path([2.24, 2.1], [-2.8, -3]).length > 2)
  for (const rate of [15, 30, 45, 59.94, 60, 90, 120, 165, 240]) {
    for (const forward of [0.21, 0.42, 0.71, 1]) {
      const p = new Player(c, 0.044)
      p.teleport([0.24, -1.205], 0)
      for (let i = 0; i < rate * 2; i++) p.update(1 / rate, { ...still(), forward })
      assert.ok(p.pos.z < -2.37, rate + ' 帧下未跨过门槛')
      assert.equal(p.pos.y, 0.036)
      assert.ok(p.grounded)
    }
  }
})

test('十六处见闻齐全才盖章，重新进站能认出已寄出的信', async () => {
  const { stopKeys, allVisited } = await import('../src/rail/trip')
  for (const send of [1, 2] as const) {
    const s = fresh()
    finish(s, 'dawn')
    enterStation(s)
    const r = s.rail!
    resetRide(r)
    assert.equal(r.destination, 'ticket')
    for (const id of stopKeys.filter((k) => k !== 'seat')) {
      assert.ok(!allVisited(r))
      if (id === 'mail') r.reply = send
      visit(s, id)
      visit(s, id)
    }
    assert.equal(r.seen.length, 15)
    assert.ok(!allVisited(r))
    visit(s, 'seat')
    assert.ok(allVisited(r))
    const after = decodeSave(encodeSave(s))!
    delete after.rail
    enterStation(after)
    assert.equal(after.rail!.reply, send)
    assert.ok(after.rail!.checked)
    assert.ok(allVisited(after.rail!))
  }
})
test('不接受伪装成数组的地点和矛盾的开窗、到站状态', () => {
  const s = fresh()
  finish(s, '12211221')
  enterStation(s)
  const r = s.rail!
  assert.equal(validRail({ ...r, open: true }), false)
  assert.equal(validRail({ ...r, checked: true, stage: 'travel', seconds: 64 }), false)
  assert.equal(validRail({ ...r, destination: JSON.parse('["ticket"]') }), false)
  assert.equal(validRail({ ...r, seen: JSON.parse('[["gate"]]') }), false)
})
test('归乡站门前的短程保护在存档与重进时分别处理', () => {
  const s = fresh()
  finish(s, '12211221')
  assert.ok(enterStation(s))
  const r = s.rail!
  assert.ok(validRail(r))
  assert.equal(validRail({ ...r, entranceWalk: -0.05 }), false)
  assert.equal(validRail({ ...r, entranceWalk: 3.01 }), false)
  r.entranceWalk = 2.34
  assert.equal(decodeSave(encodeSave(s))?.rail?.entranceWalk, 2.34)
  resetRide(r)
  assert.equal(r.entranceWalk, 0)
})

test('正面引路落点不变，绕到站牌背后、木椅靠背和钟的下方仍可调查', async () => {
  const { RailRoom } = await import('../src/rail/room')
  const { places } = await import('../src/buildings/afterstation/shared')
  const { stopKeys } = await import('../src/rail/trip')
  const room = Object.create(RailRoom.prototype) as InstanceType<typeof RailRoom>
  const pos = { x: 0, z: 0 }
  Object.assign(room, { station: { locations: places }, player: { pos, distance: 5 }, state: {} })
  const checkAt = (expected: string, [x, z]: readonly [number, number]) => {
    Object.assign(pos, { x, z })
    room.closest()
    assert.equal(room.near, expected)
  }
  for (const id of stopKeys) checkAt(id, places[id])
  checkAt('clock', [-5.612, 1.059])
  checkAt('sign', [3.665, 0.375])
  checkAt('bench', [-9.078, 4.52])
})
