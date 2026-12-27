import * as T from 'three'
import { createWildlife } from '../../src/flora/wildlife'
import { IslandWings } from '../../src/flora/fauna/wings'
import { Habitat } from '../../src/flora/fauna/shared'
import type { Bloom } from '../../src/flora/meadow'
import { growIsland, type Trunk } from '../../src/world/forest'
import { boulders, type Rock } from '../../src/world/ground'
import { createBuilding, type BuildingKind } from '../../src/buildings/index'
import { LAKE, HOUSE, PIER, PIER_YAW, locations } from '../../src/world/atlas'
import { surface, height, lakeRadius } from '../../src/world/terrain'
import { Collision } from '../../src/engine/collision'
import type { XZ } from '../../src/engine/math'

declare const process: { argv: string[]; env: Record<string, string | undefined> }
const low = process.argv.includes('低')
const hz = Number(process.env.HZ || 30),
  dt = 1 / hz
const rocks: Rock[] = [],
  trees: Trunk[] = [],
  walls = new Collision()
const flora = growIsland(trees, low)
boulders(rocks)
for (const r of rocks) walls.circle(r)
for (const t of trees) walls.circle(t, '树木')
function structure(kind: BuildingKind, [x, z]: XZ, yaw = 0, y = height(x, z)) {
  walls.structure({ x, y, z, yaw }, createBuilding(kind).blocks, kind)
}
structure('stall', locations.stall, 0.15)
structure('cottage', [HOUSE.x, HOUSE.z], HOUSE.yaw, HOUSE.y)
structure('lighthouse', locations.lighthouse)
structure('shrine', locations.shrine)
structure('pier', PIER, PIER_YAW, 0.76)
structure('wreck', locations.wreck, -0.27)
structure('windmill', [62.1, -17.1], Math.PI / 2)
structure('shed', [15.3, -20.3])
for (const [x, z] of [locations.fisher, locations.granny, locations.girl]) {
  const y = surface(x, z)
  walls.circle({ x, z, radius: 0.276, base: y, top: y + 1.55 }, '人物')
}
function check(test: unknown, msg: string) {
  if (!test) throw Error(msg)
}
const life = createWildlife(low)
life.bind(flora, walls)
const root = life.root
let vertices = 0
for (const o of root.children) {
  if (!(o instanceof T.Mesh)) continue
  const g = o.geometry as T.BufferGeometry
  for (const a of Object.values(g.attributes)) {
    const data = a.array
    for (let i = 0; i < data.length; i++) check(Number.isFinite(data[i]), o.name + ' 的几何数据异常')
  }
  for (const i of g.index!.array) check(i >= 0 && i < g.attributes.position.count, o.name + ' 的索引越界')
  vertices += g.attributes.position.count
}
const focus = new T.Vector3(),
  camera = new T.PerspectiveCamera(72, 1.77, 0.061, 380)
const mesh = (name: string) => root.getObjectByName(name) as T.InstancedMesh
const matrix = new T.Matrix4(),
  point = new T.Vector3()
function center(o: T.InstancedMesh, i = 0) {
  check(o.count > i, o.name + ' 没有可见实例')
  o.getMatrixAt(i, matrix)
  return point.setFromMatrixPosition(matrix)
}
function visit(x: number, z: number, dx: number, dz: number, alt = 1.51) {
  focus.set(x, surface(x, z), z)
  camera.position.set(x + dx, focus.y + alt, z + dz)
  camera.lookAt(x, focus.y + 0.38, z)
}
let clock = 0,
  calls = 0,
  maxTri = 0,
  maxCalls = 0
function advance(seconds: number, night = 0) {
  for (let i = 0; i < Math.round(seconds * hz); ++i) {
    clock += dt
    life.update(clock, dt, night, focus, camera)
    let count = 0,
      tri = 0
    for (const o of root.children)
      if (o.visible && o instanceof T.Mesh) {
        count++
        calls++
        const n = o instanceof T.InstancedMesh ? o.count : 1
        tri += (n * o.geometry.index.count) / 3
        if (o instanceof T.InstancedMesh) {
          check(n <= o.instanceMatrix.count, '实例越界')
          for (let j = 0; j < n * 16; j++)
            if (!Number.isFinite(o.instanceMatrix.array[j])) throw Error('实例变换异常')
        }
      }
    maxTri = Math.max(tri, maxTri)
    maxCalls = Math.max(count, maxCalls)
  }
}
visit(0, 0, 0.59, 4.27, 2.01)
advance(2.51)
const butterfly = mesh('蝴蝶 · 触角')
check(butterfly.count >= 2, '开场花丛的两种蝴蝶未能同时显示')
const resting = center(butterfly).clone()
visit(resting.x, resting.z, 0.6, 3.8, 1.6)
advance(0.37)
check(center(butterfly).y - resting.y > 0.44, '接近时蝴蝶未飞离花心')
visit(0, 0, -1.23, 3.87, 2.11)
camera.lookAt(2.89, 4.24, -2.05)
let moth = 0
for (let i = 0; i < hz * 11; i++) {
  advance(dt, 1)
  check(butterfly.count === 0, '深夜仍有白日彩蝶')
  if (mesh('灰月蛾').count > 0) moth++
}
check(moth > 0 && moth < hz * 10, '飞蛾应当时隐时现')
visit(29.54, -16.43, -4.04, 2.81, 1.44)
camera.lookAt(31.3, 2.54, -16.1)
const dragon = mesh('湖面 · 红蜻蜓')
let checkedDragon = 0
for (let i = 0; i < hz * 37; i++) {
  advance(dt)
  for (let j = 0; j < dragon.count; j++) {
    const p = center(dragon, j)
    check(p.y > LAKE.y && lakeRadius(p.x, p.z) < 1.02, '蜻蜓飞出湖岸')
    ++checkedDragon
  }
}
check(checkedDragon > 0, '蜻蜓没有出现')
visit(-4.37, 10.1, 3.37, 2.13)
camera.lookAt(-8.81, 0.18, 10.47)
advance(2.14)
const birds = mesh('金眶鸻 · 背羽')
check(birds.count >= 2, '白沙湾未能看到鸻鸟')
focus.x = -7.19
advance(1.37)
check(mesh('金眶鸻 · 飞羽').count >= 4 && center(birds).y > 0.86, '鸻鸟没有惊飞')
advance(6.91)
check(mesh('金眶鸻 · 飞羽').count === 0 && center(birds).y < 0.51, '鸻鸟没有落地')
visit(-1.73, 23.1, 0.23, -3.18)
camera.lookAt(-1.43, 0.17, 26.99)
advance(0.44)
const crabs = mesh('潮蟹 · 甲壳')
const number = crabs.count
check(number > 0, '眠潮滩没有潮蟹')
const start = center(crabs).clone()
focus.copy(start)
advance(0.97)
check(crabs.count < number, '踩近时没有藏入沙子')
focus.set(-1.73, surface(-1.73, 23.1), 23.1)
advance(6.5)
check(crabs.count >= number, '人走后仍未探头')
visit(129, 90, 4.71, 2.69)
advance(0.3)
check(
  root.children.every((o) => !o.visible),
  '远离海岛仍在提交动物绘制'
)
console.log({ low, vertices, calls, maxTri, maxCalls, moth, checkedDragon, crab: number })

// 连续走访每一片花圃，核对蝴蝶与真实花冠的风摆相位，检查目标点和飞行弧线的安全性。
type Flight = { home: XZ; pos: T.Vector3; air: boolean; to: Bloom; flowers: Bloom[]; panic: number }
const env = new Habitat(new T.Group(), low)
env.collision = walls
const wings = new IslandWings(env)
wings.bind(flora.blooms)
const flights = (wings as unknown as { butterflies: Flight[] }).butterflies
const sources = new Set(flora.blooms)
let perched = 0,
  missing = 0,
  obstacle = 0,
  person = 0,
  worst = 0,
  landings = 0
const debug: unknown[] = []
for (const b of flights) {
  check(b.flowers.length >= 2, '花圃附近缺少可停歇花冠')
  const [x, z] = b.home
  for (let k = 0; k < hz * 94; k++) {
    const t = k / hz,
      near = t > 55
    const px = x + (near ? 1.67 * Math.sin(t * 1.76) : 3.94)
    const pz = z + (near ? 1.83 * Math.cos(t * 1.37) : 0.58)
    visit(px, pz, -1.64, 4.28)
    env.begin(dt, focus, camera)
    const prev = b.air
    wings.update(t, dt, 0)
    if (prev && !b.air) landings++
    if (!b.air) {
      const h = b.to
      const u = Math.sin(t * 1.83 + h.x * 0.93 + h.z * 0.38)
      const w = Math.sin(t * 3.59 + h.x * 1.34 + h.y * 0.4 + h.z * 1.42)
      const q = point.set(
        h.x + h.sway * (-0.44 - 0.49 * u - 0.18 * w),
        h.y + 0.007 - h.sway * 0.062 * Math.abs(u),
        h.z + h.sway * (0.19 * w + 0.23 * u)
      )
      if (!sources.has(h)) missing++
      worst = Math.max(worst, b.pos.distanceTo(q))
      ++perched
    }
    const p = b.pos
    if (walls.inside(p.x, p.y, p.z, 0.042)) {
      if (debug.length < 3) debug.push([x, z, t, '实体', p.toArray()])
      obstacle++
    }
    if (Math.hypot(p.x - px, p.z - pz) < 0.21 && p.y - focus.y < 1.53) person++
  }
}
console.log(
  JSON.stringify({ butterflies: flights.length, landings, perched, missing, obstacle, person, worst, debug })
)
check(missing === 0 && perched > 0 && worst < 0.01, '蝴蝶与花心的位移不同步')
check(!person && !obstacle, '蝶群经过人物身体或实体')
