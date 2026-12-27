import { Raycaster, Vector3 } from 'three'
import { Island } from '../../src/world/island'
import { Hud } from '../../src/ui/hud'
import { fresh } from '../../src/story/model'
import { defaults } from '../../src/story/storage'
import { still } from '../../src/engine/player'
import { Skyway } from '../../src/skyway/skyway'
import { launchLocal, scopeLocal, liftLocal, readyToLaunch, tower, onPlatform } from '../../src/skyway/gliding'
import type { XZ } from '../../src/engine/math'

const island = new Island(document.querySelector('canvas')!)
const hud = new Hud(document.getElementById('hud')!, island)
const air = new Skyway(
  island,
  () => {},
  () => {}
)
const state = fresh()
const options = defaults()
state.run.stage = 'gift'
state.memory.clues.push('lamp')
island.sync(state)
island.framing = (dt) => air.frame(dt)
const frame = (dt = 1 / 60) => {
  air.step(still(), dt)
  island.update(dt, true)
}
function board(local: XZ, yaw = Math.PI, phase = 0) {
  air.reset()
  if (!onPlatform(local[0], local[1])) throw new Error('站位与活动范围不符 ' + local)
  state.run.flight = { ...readyToLaunch(), x: tower[0] + local[0], z: tower[1] + local[1], yaw }
  island.time = 8.135
  island.phase = phase
  air.sync(state, hud, options)
  frame()
}
type Pose = { p?: XZ; yaw?: number; phase?: number; scope?: number; fly?: number }
const poses: Record<string, Pose> = {
  登台: {},
  登台夕: { phase: 0.484 },
  登台夜: { phase: 1 },
  塔口下楼: { p: liftLocal, yaw: 0 },
  近镜站位: { p: scopeLocal },
  取图站位: { p: [1.36, 5.22], yaw: Math.PI / 2 },
  塔上跳板: { p: [0, 7.19] },
  展翼: { fly: 0.033 },
  迎风: { fly: 0.294 },
  离台: { fly: 0.58 },
  离台夕: { fly: 1.04, phase: 0.48 },
}
const landmarks = ['停针湖', '潮神社', '潮音石阵', '旧栈桥', '红线岭', '风车垭', '无姓冢', '青萝径']
for (const [i, name] of landmarks.entries()) poses['遥看' + name] = { p: scopeLocal, scope: i }
function draw({ p = launchLocal, yaw, phase, scope, fly }: Pose) {
  board(p, yaw, phase)
  if (scope !== undefined) {
    air.interact()
    if (!air.usingScope) throw new Error('望远镜未响应')
    for (let i = 0; i < scope; i++) air.guideNext()
    frame()
    frame()
  } else if (fly !== undefined) {
    air.launch()
    for (let j = 1; j < Math.round(fly * 60); j++) air.step(still(), 1 / 60)
    frame()
  }
  const stat = island.renderer.info.render
  const label = document.getElementById('landmark')?.textContent || document.getElementById('interact')?.textContent
  return [stat.calls, stat.triangles, label]
}
function render(name: string) {
  return draw(poses[name])
}
Object.assign(window, { draw, render, poses, air, hud, island, board, frame, Raycaster, Vector3, landmarks })
render('登台')
