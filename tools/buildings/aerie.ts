import * as T from 'three'
import { Island } from '../../src/world/island'
import { fresh } from '../../src/story/model'
import { createAerie } from '../../src/buildings/aerie'
import { deckY } from '../../src/buildings/aerie/shared'
import type { Point } from '../../src/buildings/workshop'

const island = new Island(document.querySelector('canvas')!)
const { scene, rig, player, renderer, camera } = island
const tower = island.built.get('lighthouse')!
const platform = createAerie()
const old = scene.getObjectByName(platform.root.name)
if (old) old.visible = false
platform.root.position.copy(tower.root.position)
scene.add(platform.root)
const state = fresh()
state.memory.clues.push('lamp')
island.sync(state, true)
const at = (p: Point) => new T.Vector3(...p).add(tower.root.position)
type Pose = [Point, Point, number, number?, Point?, number?, number?, number?]
const poses: Record<string, Pose> = {
  观测台: [[6.923, 15.891, 12.473], [0, 12.496, 3.713], 39, 0, [0, 5.22, Math.PI]],
  观测台正: [[-0.863, 14.265, 13.866], [0, 12.79, 4.542], 36, 0, [0, 5.22, Math.PI]],
  观测台夕: [[-6.38, 15.865, 10.87], [0, 12.785, 4.261], 41, 0.462, [0, 5.22, Math.PI]],
  观测台夜: [[5.421, 16.257, 11.284], [0, 12.659, 4.23], 43, 1, [0, 5.22, Math.PI]],
  归鸟岬上: [[-6.704, 15.454, 1.359], [0.23, 12.718, 5.384], 42, 0.047, [0, 5.22, Math.PI]],
  归鸟岬下: [[-8.673, 5.727, 15.638], [0, 7.23, 1.599], 56],
  岬角侧: [[15.474, 8.225, 6.278], [0, 8.369, 2.218], 59],
  岬角远: [[21.65, 7.173, 29.24], [0, 7.448, 1.169], 36],
  甲板俯视: [[0, 20.868, 4.941], [0, 11.94, 4.853], 47],
  灯台门: [[0.811, 2.473, 8.36], [0, 1.421, 2.731], 49, 0, [0.513, 4.756, 0]],
  灯台全景: [[6.914, 7.552, 20.342], [0.148, 7.31, 2.484], 55],
  灯台全景夜: [[10.016, 6.722, 19.817], [0, 7.57, 2.733], 53, 1],
  南向起飞: [[-0.284, 14.171, 2.708], [0, 13.181, 6.128], 55, 0, [0, 5.22, Math.PI]],
  出发点: [[0.114, 14.091, 2.933], [0, 12.796, 6.268], 58, 0.441, [0, 5.22, Math.PI]],
  开口: [[0.161, 13.246, 4.416], [0, 12.425, 2.117], 54],
  远望台: [[0.529, 13.435, 3.116], [-2.163, 12.876, 5.57], 42, 0, [-2.32, 4.63, Math.PI]],
  目镜: [[-1.147, 13.784, 4.237], [-2.292, 13.277, 5.566], 34],
  物镜: [[-3.562, 13.299, 6.952], [-2.312, 13.298, 5.834], 36],
  转筒: [[-3.116, 13.616, 3.741], [-2.38, 13.351, 5.42], 42, 0, undefined, 0.735, 0.183],
  图桌: [[0.716, 13.772, 5.469], [2.537, 12.886, 5.233], 41],
  迁飞图: [[1.956, 13.842, 5.201], [2.467, 12.958, 5.182], 42],
  观风: [[3.783, 15.188, 6.863], [3.843, 14.497, 3.194], 32, 0, undefined, 0, 0, 7.466],
  检风: [[4.231, 15.142, 1.292], [3.666, 14.722, 3.42], 45, 0.35, undefined, 0, 0, 3.18],
}
function draw([eye, aim, fov, phase = 0, place, yaw = 0, pitch = -0.093, time = 7.629]: Pose) {
  const feet = place ?? [0, 5.22, Math.PI]
  const py = feet[1] === 4.756 ? 0 : deckY
  const p = at([feet[0], py, feet[1]])
  player.teleport([p.x, p.z], feet[2])
  player.pos.copy(p)
  island.phase = phase
  island.time = time
  island.framing = () => {
    rig.fadeBody = !place
    island.directorPose = { at: p, offGround: py > 1, facing: feet[2], speed: 0 }
    camera.position.copy(at(eye))
    camera.lookAt(at(aim))
    camera.fov = fov
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    platform.root.userData.scopeYaw = yaw
    platform.root.userData.scopePitch = pitch
    platform.update(time, island.night)
  }
  island.update(1 / 60, true)
  return [renderer.info.render.calls, renderer.info.render.triangles]
}
function render(name: string) {
  return draw(poses[name])
}
Object.assign(window, { draw, render, poses, platform, tower, island })
render('观测台')
