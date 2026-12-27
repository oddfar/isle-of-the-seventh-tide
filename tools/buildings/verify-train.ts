import * as T from 'three'
import { createTerminus } from '../../src/buildings/terminus'
import { gauge, railTop, trainOffset, openSlidingDoor } from '../../src/buildings/rail/shared'

function check(test: unknown, why: string) {
  if (!test) throw new Error(why)
}

const station = createTerminus()
const train = station.root.getObjectByName('归乡号')!
const coach = train.getObjectByName('归乡列车·七号车厢')!
const left = coach.getObjectByName('车门·左')!
const right = coach.getObjectByName('车门·右')!
const step = coach.getObjectByName('踏板')!
const wheel = train.getObjectByName('车轮') as T.InstancedMesh
const air = station.root.getObjectByName('汽笛、制动排汽和麦芒') as T.Mesh
const center = air.geometry.getAttribute('centerSize')
const detail = air.geometry.getAttribute('detail')
const samples = [
  0, 0.1, 1, 1.99, 2, 2.01, 3.8, 5.76, 8.29, 8.3, 8.94, 9.131, 9.5, 9.945, 10.1, 10.55, 11.6, 13.42, 14.999, 15,
]

/** 每个关键时刻均先正放再倒放，对照实体变换和蒸汽实例。 */
function snapshot(t: number) {
  station.update(t, 11.56 + t)
  station.root.updateMatrixWorld(true)
  const data = [...center.array, ...detail.array, ...wheel.instanceMatrix.array]
  station.root.traverse((o) => {
    data.push(...o.matrixWorld.elements)
    if (o instanceof T.Sprite) data.push(o.material.opacity)
    if (o instanceof T.Mesh && o.material.color) data.push(...o.material.color.toArray())
  })
  check(data.every(Number.isFinite), '实例中存在不可用的数值')
  return data
}
const first = samples.map(snapshot)
for (let i = samples.length - 1; i >= 0; i--) {
  const curr = snapshot(samples[i])
  check(
    curr.length === first[i].length && curr.every((n, j) => n === first[i][j]),
    '回放位置不一致，秒数 ' + samples[i]
  )
}
console.log('正放与倒放一致，已核验时刻数', samples.length)

let triangles = 0
station.root.traverse((o) => {
  if (!(o instanceof T.Mesh)) return
  const g = o.geometry as T.BufferGeometry
  for (const [k, attr] of Object.entries(g.attributes)) {
    check(attr.array.every(Number.isFinite), o.name + ' 的 ' + k + ' 存在非法数值')
  }
  const n = o instanceof T.InstancedMesh ? o.count : g instanceof T.InstancedBufferGeometry ? g.instanceCount : 1
  triangles += (n * (g.index?.count ?? g.getAttribute('position').count)) / 3
})
console.log('全部实体三角面上限（不含浏览器字牌与光晕）', triangles)

let x = -Infinity,
  op = -Infinity
const m = new T.Matrix4(),
  p = new T.Vector3(),
  s = new T.Vector3(),
  q = new T.Quaternion()
for (let i = 0; i <= 30 * 15; i++) {
  const t = i / 30
  station.update(t, t + 0.48)
  check(train.position.x === trainOffset(t) && train.position.x >= x && train.position.x <= 0, '列车发生倒行')
  check(train.position.z === -3 && train.position.y === 0, '列车偏离轨道')
  if (t >= 8.3) check(Math.abs(train.position.x) < 1e-8, '列车未能如期停稳')
  if (t <= 9) check(openSlidingDoor(t) === 0, '提前开门')
  if (t >= 10.55) check(openSlidingDoor(t) === 1, '未能完全开门')
  check(openSlidingDoor(t) >= op && Math.abs(left.position.x + right.position.x) < 1e-7, '车门不同步')
  check(left.position.z === right.position.z && left.position.z >= 1.546, '门叶未升起')
  x = train.position.x
  op = openSlidingDoor(t)
  for (let j = 0; j < wheel.count; j++) {
    wheel.getMatrixAt(j, m)
    m.decompose(p, q, s)
    check(Math.abs(p.y - s.x - railTop) < 0.00001 && Math.abs(2 * Math.abs(p.z) - gauge) < 0.00001, '轮轴位置错误')
  }
}
console.log('跟轨与开门通过，轮轴位置校验次数', 451 * wheel.count)

const solids: T.Mesh[] = []
for (const parent of [station.root.getObjectByName('归乡月台')!, coach]) {
  parent.traverse((node) => {
    if (node instanceof T.Mesh && !node.material.transparent) solids.push(node)
  })
}
const caster = new T.Raycaster()
const line = (x: number, y: number, z: number, far: number, down = false) => {
  caster.set(p.set(x, y, z), s.set(0, down ? -1 : 0, down ? 0 : -1))
  caster.far = far
  return caster.intersectObjects(solids, false)[0]
}
station.update(8.773, 39)
station.root.updateMatrixWorld(true)
check(line(0.223, 0.621, 0, 2.4)?.object?.name.startsWith('车门'), '关闭的车门存在缺口')
station.update(12.1, 42)
station.root.updateMatrixWorld(true)
check(step.position.y > 0 && step.position.z > 1.59, '未放平踏板')
let clear = 0,
  ground = 0
for (const x of [-0.692, -0.624, -0.345, -0.139, 0, 0.15, 0.35, 0.626, 0.692]) {
  for (const y of [0.09, 0.303, 0.519, 0.815, 1.073, 1.428, 1.655, 1.807, 2.033]) {
    const blocked = line(x, y, 6.492, 9.959)
    check(!blocked, '通道受阻 ' + [x, y, blocked?.object?.name, blocked?.point?.z])
    clear++
  }
  for (const z of [
    6.399, 5.578, 5.32, 4.2, 2.411, 0.18, -0.742, -1.191, -1.294, -1.36, -1.476, -1.57, -1.684, -1.857, -2.539,
    -3.069,
  ]) {
    const floor = line(x, 0.19, z, 0.44, true)
    check(
      floor && floor.point.y > -0.012 && floor.point.y < 0.064,
      '踏面高度异常 ' + [x, z, floor?.point?.y, floor?.object?.name]
    )
    ground++
  }
}
console.log('闭门拦截、双人登车与踏面衔接通过，净空与踏面采样数', clear, ground)
