import * as T from 'three'
import { createActor } from '../../src/actors'
import { createCutter } from '../../src/buildings/cutter'
import { waveAt } from '../../src/buildings/swell'
import { Sailing } from '../../src/marine/sailing'
import type { Island } from '../../src/world/island'

function check(test: unknown, why: string) {
  if (!test) throw new Error(why)
}

const ship = createCutter()
const { root, seat } = ship
const shell = root.getObjectByName('寻灯号·构件') as T.Mesh
const tiller = root.getObjectByName('寻灯号·舵柄')!
const needle = root.getObjectByName('寻灯号·罗盘指针')!
const sail = root.getObjectByName('寻灯号·金贝云帆') as T.Mesh
const flag = root.getObjectByName('寻灯号·引路红绸·构件') as T.Mesh
const material = (g: T.Mesh) => [...g.geometry.getAttribute('position').array]
const tmp = new T.Vector3(),
  local = new T.Vector3()
let faces = 0
root.traverse((o) => {
  if (!(o instanceof T.Mesh)) return
  const g = o.geometry as T.BufferGeometry
  for (const attr of Object.values(g.attributes)) check(attr.array.every(Number.isFinite), o.name + ' 顶点不完整')
  faces += (g.index?.count ?? g.getAttribute('position').count) / 3
})
console.log('寻灯号船模三角面（不含光晕和浏览器铭牌）', faces)
const down = new T.Raycaster(seat.clone().add(tmp.set(0, 0.514, 0)), tmp.set(0, -1, 0), 0, 0.61)
root.updateMatrixWorld(true)
const board = down.intersectObject(shell, false)[0]
check(board && Math.abs(board.point.y - seat.y - 0.235) < 0.01, '座板与角色比例不匹配')
ship.update(132.344, 0.52, 4.77, -0.622)
const before = [...material(sail), ...material(flag)]
ship.update(135.81, 1, 0, 1.41)
const after = [...material(sail), ...material(flag)]
check(
  after.some((v, i) => Math.abs(v - before[i]) > 0.06),
  '风帆没有随速度变化'
)
ship.update(132.344, 0.52, 4.77, -0.622)
check(
  [...material(sail), ...material(flag)].every((v, i) => v === before[i]),
  '帆布或旗尾无法按绝对时间回放'
)

// 直接使用游戏里的五点船姿计算，水面取对应的解析波高。
if (typeof matchMedia === 'undefined') {
  Object.defineProperty(globalThis, 'matchMedia', { value: () => ({ matches: false }), configurable: true })
}
const ocean = {
  scene: new T.Scene(),
  mirror: { include: () => {} },
  sky: { sun: new T.DirectionalLight(), water: { uniforms: { vessel: { value: new T.Vector4() } } } },
} as unknown as Island
const sea = new Sailing(
  ocean,
  ship,
  () => {},
  () => {}
)
const points = new Map<string, T.Vector3>()
const pos = shell.geometry.getAttribute('position')
for (let i = 0; i < pos.count; i++) {
  tmp.fromBufferAttribute(pos, i)
  if (Math.abs(tmp.y - seat.y) < 0.00001 && Math.abs(tmp.z) < 1.702)
    points.set(tmp.x.toFixed(5) + ',' + tmp.z.toFixed(5), tmp.clone())
}
const deck = Array.from(points.values())
check(deck.length > 98, '甲板采样异常')
let clearance = Infinity,
  north = 0,
  reach = 0
const hero = createActor('hero')
hero.root.position.copy(seat)
root.add(hero.root)
for (let i = 0; i < 1944; i++) {
  const x = 106.31 + Math.sin(i * 0.053) * 9.347,
    z = -7.132 - Math.cos(i * 0.019) * 18.136
  const t = i * 0.495,
    speed = i % 5 === 0 ? -3.87 : (i % 7) * 1.867
  const turn = 1.41 * Math.sin(i * 0.171)
  sea['pose'](x, z, t * 0.214, speed, turn, t, i % 2)
  root.updateMatrixWorld(true)
  for (const v of deck) {
    tmp.copy(v).applyMatrix4(root.matrixWorld)
    clearance = Math.min(clearance, tmp.y - waveAt(tmp.x, tmp.z, t))
  }
  needle.getWorldDirection(tmp)
  north = Math.max(north, Math.abs(Math.atan2(tmp.x, tmp.z)))
  if (i % 6) continue
  hero.update({
    time: t,
    dt: 1 / 60,
    action: 'helm',
    actionTime: t,
    helm: { speed, turn },
    speed: 0,
    turn: 0,
    airborne: false,
    vy: 0,
    night: 0,
  })
  const grip = tiller.localToWorld(local.set(-0.036, -0.178, -0.715))
  reach = Math.max(reach, hero.handL.getWorldPosition(tmp).distanceTo(grip))
}
console.log('甲板采样数', deck.length * 1944, '最低余量（厘米）', (clearance * 100).toFixed(2))
console.log(
  '掌舵锚点最大偏离把心（厘米）',
  (reach * 100).toFixed(2),
  '罗盘最大水平偏差（度）',
  ((north * 180) / Math.PI).toFixed(3)
)
check(clearance > 0.069, '转向时海面穿透甲板')
check(north < 0.022, '罗盘偏离世界北向')
check(reach < 0.032, '驾驶者左手没有握住舵柄')
