import * as T from 'three'
import { createAerie } from '../../src/buildings/aerie'
import { deckY, scopeX, scopeZ } from '../../src/buildings/aerie/shared'
import { createBuilding } from '../../src/buildings'
import { Collision } from '../../src/engine/collision'
import type { XZ } from '../../src/engine/math'
import { height } from '../../src/world/terrain'
import {
  launchLocal,
  scopeLocal,
  liftLocal,
  tower,
  deckY as worldDeckY,
  onPlatform,
  readyToLaunch,
  walkDeck,
  deckPoint,
} from '../../src/skyway/gliding'

function check(test: unknown, why: string): asserts test {
  if (!test) throw new Error(why)
}
const lookout = createAerie()
const towerModel = createBuilding('lighthouse')
const old = towerModel.root.getObjectByName('远岬灯塔·构件') as T.Mesh
const deck = lookout.root.getObjectByName('归鸟岬·海鸟观测台·构件') as T.Mesh
const lens = lookout.root.getObjectByName('望远镜·单筒铜镜')!
const silk = lookout.root.getObjectByName('测风筒·绢面') as T.Mesh
const structure = towerModel.blocks
const cam = new T.Raycaster()
const temp = new T.Vector3(),
  position = new T.Vector3()
const q = new T.Quaternion()
const solids = new Collision()
solids.structure({ x: tower[0], z: tower[1], y: height(...tower), yaw: 0 }, structure, '旧灯塔')
check(Math.abs(height(...tower) + deckY - worldDeckY) < 1e-5, '甲板与玩家出生高度不符')
check(
  structure.length === 20 &&
    structure.some((k) => k.w === 4.943 && k.d === 4.943 && k.from === 11.24 && k.to === 14.849),
  '旧灯塔的碰撞体发生变化'
)
towerModel.root.updateMatrixWorld(true)
lookout.root.updateMatrixWorld(true)
let calls = 0,
  faces = 0
lookout.root.traverseVisible((node) => {
  if (!(node instanceof T.Mesh)) return
  const g = node.geometry as T.BufferGeometry
  for (const a of Object.values(g.attributes)) check(a.array.every(Number.isFinite), node.name + ' 有非数值顶点')
  const n = g.getAttribute('normal')
  if (n)
    for (let i = 0; i < n.count; i++) {
      const r = temp.fromBufferAttribute(n, i).lengthSq()
      check(r > 0.97 && r < 1.03, node.name + ' 法线异常 ' + i)
    }
  calls++
  faces += Math.min(g.drawRange.count, g.index?.count ?? g.getAttribute('position').count) / 3
})
console.log('近景模型（不含光晕和浏览器字牌）', calls, '次绘制', faces, '三角面')
check(calls <= 9 && faces < 22000, '超出观测台预算')
const forward = new T.Vector3(0, 0, -1)
cam.near = 0
cam.far = 0.905
for (const y of [12.254, 12.544, 12.863]) {
  for (let i = -13; i <= 13; i++) {
    cam.set(temp.set(i * 0.05, y, 2.64), forward)
    check(!cam.intersectObjects([old, deck], false).length, '灯室开口被栏杆挡住')
  }
  for (const x of [-0.721, 0.721]) {
    cam.set(temp.set(x, y, 2.64), forward)
    check(cam.intersectObject(old, false).length > 0, '灯室出口缺柱')
  }
}
cam.far = 6
for (const y of [1.01, 2.45, 3.83])
  for (const x of [-1, 0, 1]) {
    cam.set(temp.set(x, y, 8), forward)
    check(!cam.intersectObject(deck, false).length, '底部支撑挡住塔门')
  }
console.log('塔门与旧廊实测通过。走廊出口至少宽 1.30 米。')
const down = new T.Vector3(0, -1, 0)
cam.far = 1.96
let samples = 0
for (let i = -16; i <= 16; i++)
  for (let j = 0; j <= 32; j++) {
    const x = i * 0.0798,
      z = 2.58 + 0.15675 * j
    cam.set(temp.set(x, deckY + 1.85, z), down)
    const hit = cam.intersectObject(deck, false)[0]
    check(
      hit && hit.point.y >= deckY - 0.021 && hit.point.y <= deckY + 0.011,
      '起飞通道有障碍或破洞 ' + [x, z, hit?.point.y]
    )
    samples++
  }
const paths: XZ[][] = [
  [liftLocal, launchLocal, [0, 7.19]],
  [liftLocal, [0, 4.63], scopeLocal],
  [liftLocal, [1.36, 3.71], [1.36, 5.22]],
  [scopeLocal, [0, 4.63], [1.36, 5.22]],
  [launchLocal, [0, 4.63], scopeLocal],
  [launchLocal, [1.36, 5.22]],
  [
    [-2.67, 3.14],
    [0, 4.43],
    [2.12, 3.92],
  ],
  [
    [-1.128, 6.17],
    [0, 5.22],
    [1.13, 6.17],
  ],
]
let trips = 0
for (const path of paths)
  for (const route of [path, [...path].reverse()]) {
    const p = readyToLaunch()
    ;[p.x, p.z] = deckPoint(route[0])
    for (const corner of route) {
      const target = deckPoint(corner)
      const dx = target[0] - p.x,
        dz = target[1] - p.z,
        n = Math.max(1, Math.ceil(Math.hypot(dx, dz) * 30))
      for (let i = 0; i < n; i++) {
        walkDeck(p, dx / n, dz / n)
        check(onPlatform(p.x - tower[0], p.z - tower[1]), '角色走出平台')
        position.set(p.x, p.y, p.z)
        solids.resolve(position)
        check(Math.hypot(position.x - p.x, position.z - p.z) < 0.00001, '旧塔碰撞体阻断路线')
      }
      check(Math.hypot(target[0] - p.x, target[1] - p.z) < 0.0001, '路径中断 ' + JSON.stringify(route))
    }
    trips++
  }
console.log('跳板净空', samples, '处通过，登台、铜镜、旧图与起飞路径', trips, '次通过。')

const cloth = silk.geometry.getAttribute('position')
const snapshot = () => [...cloth.array]
const first = snapshot()
const pivot = new T.Vector3(scopeX, deckY + 1.405, scopeZ)
let travel = 0
for (let i = 0; i < 512; i++) {
  const t = i * 0.093,
    yaw = 1.35 * Math.cos(0.741 * t),
    pitch = -1.11 + (1.405 * (i % 64)) / 63
  Object.assign(lookout.root.userData, { scopePitch: pitch, scopeYaw: yaw })
  lookout.update(t, 0.5 + 0.5 * Math.sin(0.93 * t))
  lookout.root.updateMatrixWorld(true)
  check(lens.getWorldPosition(temp).distanceTo(pivot) < 1e-6, '望远镜转轴发生偏移')
  lens.getWorldQuaternion(q)
  temp.set(0, 0, 1).applyQuaternion(q)
  const target = position.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch))
  check(temp.distanceTo(target) < 1e-6, '望远镜视线错误')
  check(cloth.array.every(Number.isFinite), '风筒非数值顶点')
  for (let k = 0; k < 36; k++) check(first[k] === cloth.array[k], '风筒离开口环')
  for (let k = first.length - 36; k < first.length; k++)
    travel = Math.max(travel, Math.abs(cloth.array[k] - first[k]))
}
lookout.update(0, 0)
check(travel > 0.22 && first.every((v, i) => v === cloth.array[i]), '风筒鼓动或定帧回放异常')
console.log('512 组望远镜与测风筒联动通过，尾端最大单轴位移', travel.toFixed(3), '米。')
