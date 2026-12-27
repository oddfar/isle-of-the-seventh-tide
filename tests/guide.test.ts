import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { ShellTrail } from '../src/world/trail'
import type { FollowCamera } from '../src/engine/camera'
import type { Collision } from '../src/engine/collision'
import { still } from '../src/engine/player'
import { apply, dialogueFor } from '../src/story/journey'
import { act } from '../src/story/dialogue'
import { flag, fresh, give, remember, rewind, finish } from '../src/story/model'
import { extraGoals } from '../src/story/targets'
import { errands, history, notes } from '../src/ui/views'
import { enterStroll } from '../src/story/stroll'

test('三种帧率下持续推杆十五秒，抵达时不会自行恢复前进，松手可以自由接管', () => {
  for (const fps of [20, 60, 120]) {
    const nav = {
      path: () =>
        [
          [0, 0],
          [1, 1],
        ] as const,
      straight: () => true,
      init: () => {},
      clearCache: () => {},
    }
    const trail = new ShellTrail({ ground: () => 0 } as Collision, nav as unknown as ShellTrail['nav'])
    trail.mark([0, 0], [1, 1])
    trail.align(true)
    const input = () => ({ ...still(), right: 0.11, forward: 1, fast: true })
    const point = new Vector3(1, 0, 1)
    for (let i = 0; i < fps * 15; i++) {
      if (i > 0 && i % 3 === 0) trail.freeLook()
      const move = input()
      trail.steer([1, 1], move, {} as FollowCamera, 1 / fps, i === 0)
      assert.equal(move.forward, 0)
      assert.equal(move.right, 0)
      trail.update(1 / fps, i / fps, point, 720)
    }
    const release = still()
    trail.steer([1, 1], release, {} as FollowCamera, 1 / fps, true)
    assert.equal(trail.leading, false)
    const next = input()
    trail.steer([1, 1], next, {} as FollowCamera, 1 / fps, true)
    assert.equal(next.forward, 1)
  }
})
test('船板的来源在消耗后仍然保留，车票收好后不会继续提示拾取', () => {
  const s = fresh()
  assert.ok(extraGoals(s).some((t) => t.site === 'token'))
  apply(s, act('vow'))
  assert.ok(!extraGoals(s).some((t) => t.site === 'token'))
  give(s, 'timber')
  give(s, 'boardWreck')
  apply(s, act('light'))
  assert.ok(flag(s, 'usedTimber') && flag(s, 'usedWreck'))
  assert.equal(flag(s, 'usedPlank'), false)
})
test('夜奔不允许在手记里误选支线，终点的重访抉择只能返回、重选或重新登岛', () => {
  const s = fresh()
  s.run.stage = 'rush'
  assert.doesNotMatch(notes(s), /data-cmd="track-/)
  s.run.stage = 'hunted'
  assert.doesNotMatch(notes(s), /data-cmd="track-/)
  finish(s, '12211221')
  assert.doesNotMatch(history(s), /data-cmd="bag"/)
})
test('未选的岔路回溯点面向正中，兼容旧的偏斜记录，普通游玩转向不受影响', () => {
  const s = fresh()
  s.run.stage = 'note'
  s.run.anchor.facing = s.run.anchor.heading = -1.05
  apply(s, act('readNote'))
  assert.equal(s.history[0].anchor.heading, 0)
  s.history[0].anchor.heading = -1.2
  rewind(s)
  assert.equal(s.run.anchor.heading, 0)
  assert.equal(s.run.anchor.pitch, 0.15)
})
test('错过人物后提示可回溯章节，潮后散步时能直接追踪木屋和风铃坡', () => {
  const s = fresh()
  for (const clue of ['fishCharm', 'coat', 'glass', 'diary'] as const) remember(s, clue)
  s.run.stage = 'fork'
  const tips = errands(s)
  assert.match(tips.find((t) => t.title === '半条铜鱼')!.lead, /两双手/)
  assert.match(tips.find((t) => t.title === '旧斗篷')!.lead, /留在这里吗/)
  assert.equal(tips.find((t) => t.title === '夜里的末班船')!.site, undefined)
  finish(s, '12211221')
  enterStroll(s)
  assert.equal(errands(s).find((t) => t.title === '旧斗篷')!.site, 'indoor')
  assert.equal(errands(s).find((t) => t.title === '半条铜鱼')!.site, 'woman')
})
test('对话尊重已经记住的经历，追逐结束后才听见的潮声也不会把轮次说错', () => {
  const s = fresh()
  remember(s, 'received')
  assert.match(dialogueFor('granny', s).lines.at(-1)!.text, /药/)
  remember(s, 'fishCharm')
  remember(s, 'reunion')
  assert.doesNotMatch(dialogueFor('woman', s).lines[1].text, /衣领里有半条鱼/)
  s.run.stage = 'decide'
  remember(s, 'scar')
  assert.deepEqual(dialogueFor('indoor', s).options[0].action, { kind: 'scene', id: 'key' })
  s.memory.tides = 9
  assert.match(dialogueFor('seventh', s).lines[0].text, /传回/)
})

test('浮木过场刚开始就关页，也能记住东岸落脚点，回溯仍在西岸', () => {
  const s = fresh()
  s.run.stage = 'sail'
  s.run.anchor.x = -8.8
  s.run.anchor.z = -15.3
  const flow = apply(s, act('float'))
  assert.equal(flow.transition, 'return')
  assert.equal(s.run.stage, 'note')
  assert.ok(s.run.anchor.x > 70 && s.run.anchor.z < -30)
  assert.ok(s.run.anchor.heading < -1)
  rewind(s)
  assert.equal(s.run.stage, 'sail')
  assert.equal(s.run.anchor.x, -8.8)
})

test('旧栈桥从补丁船回到浮木，桥桩不挡住水面互动', async () => {
  const { createBuilding } = await import('../src/buildings')
  const { Collision: Solids } = await import('../src/engine/collision')
  const { atPier, PIER_YAW, PIER, locations } = await import('../src/world/atlas')
  const { mainGoals } = await import('../src/story/targets')
  const { coord } = await import('../src/ui/hud')
  const s = fresh()
  s.run.stage = 'sail'
  const c = new Solids()
  c.structure({ x: PIER[0], z: PIER[1], y: 0.76, yaw: PIER_YAW }, createBuilding('pier').blocks, '旧栈桥')
  c.structure(
    { x: locations.boat[0], z: locations.boat[1], y: 0, yaw: PIER_YAW + 1.63 },
    createBuilding('boat').blocks,
    '补丁船'
  )
  for (const g of mainGoals(s)) {
    const q = coord(g.site, g.height)
    let samples = 0
    // 重现船边回溯后跑回来的落点，连同甲板可站位置一起检查。
    if (g.site === 'drift') assert.ok(c.visible(new Vector3(-10.25, 1.99, -16.09), q))
    for (let i = -200; i < -40; i++)
      for (let j = -20; j <= 20; j++) {
        const [x, z] = atPier(i / 20, j / 20)
        if (Math.hypot(x - q.x, z - q.z) > g.radius || c.inside(x, 1.2, z, 0.274, true)) continue
        samples++
        assert.ok(c.visible(new Vector3(x, 1.99, z), q), g.label + ' 在 ' + x + '、' + z + ' 处被挡住')
      }
    assert.ok(samples > 1450)
  }
})
