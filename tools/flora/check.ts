import * as T from 'three'
import { createFlora, type PlantKind } from '../../src/flora'
import { growIsland, type Trunk } from '../../src/world/forest'
import { TREE, locations } from '../../src/world/atlas'
import { height } from '../../src/world/terrain'

function check(test: unknown, detail: string): asserts test {
  if (!test) throw new Error(detail)
}

function totals(root: T.Group) {
  let triangles = 0,
    draws = 0
  root.traverseVisible((obj) => {
    if (!(obj instanceof T.Mesh)) return
    const base = (obj.geometry.index?.count ?? obj.geometry.getAttribute('position').count) / 3
    if (obj instanceof T.InstancedMesh) {
      check(obj.count <= obj.instanceMatrix.count, obj.name + ' 实例数越界')
      triangles += obj.count * base
    } else triangles += base
    ++draws
  })
  return { triangles, draws }
}

/** 分离静态几何、动态布料和地表可见实例，逐类排除坏法线和越界。 */
function finiteGeometry(root: T.Group) {
  let vertices = 0,
    flat = 0
  root.traverse((obj) => {
    if (!(obj instanceof T.Mesh)) return
    const geo = obj.geometry
    const count = geo.attributes.position.count
    check(
      count && count === geo.attributes.color.count && count === geo.attributes.normal.count,
      obj.name + ' 顶点通道不同长'
    )
    for (const attr of Object.values(geo.attributes) as T.BufferAttribute[]) {
      for (let i = 0; i < attr.array.length; i++) check(Number.isFinite(attr.array[i]), obj.name + ' 存在非法数值')
    }
    const normal = geo.attributes.normal
    for (let i = 0; i < count; ++i) {
      if (normal.getX(i) ** 2 + normal.getY(i) ** 2 + normal.getZ(i) ** 2 < 0.95) ++flat
    }
    vertices += count
    if (geo.index) for (const index of geo.index.array) check(index < count, obj.name + ' 索引越界')
  })
  check(flat === 0, '存在退化法线 ' + flat)
  return vertices
}

function cloth(root: T.Group, tick: (time: number, night: number, ring: number, point: T.Vector3) => void) {
  const mesh = root.getObjectByName('风铃 · 贝纹')
  check(mesh, '铃体缺失')
  const tails = ['旧铃 · 朱红绸', '旧铃 · 里衬'].map((name) => root.getObjectByName(name))
  const pos = new T.Vector3(),
    s = new T.Vector3(),
    t = new T.Vector3()
  const minimum = [Infinity, Infinity, Infinity]
  const maxAngle = [0, 0, 0]
  const focus = new T.Vector3(0, height(0, 0), 0)
  ;[0, 0.4, 1].forEach((power, i) => {
    for (let k = 0; k < 480; k++) {
      const time = k * 0.0871
      tick(time, 0.5 + 0.5 * Math.sin(time), power, focus)
      root.updateMatrixWorld()
      mesh.getWorldPosition(pos)
      if (!power) {
        check(
          Math.abs(pos.x - locations.bell[0]) < 0.045 && Math.abs(pos.z - locations.bell[1]) < 0.045,
          '铃心与场景触发点偏离 ' + pos.toArray()
        )
        check(Math.abs(pos.y - (height(...TREE) - 0.235 + 2.94)) < 0.035, '铃心高度超差')
      }
      for (const cloth of tails) {
        check(cloth instanceof T.Mesh, '布条缺失')
        const a = cloth.geometry.attributes.position
        const n = cloth.geometry.attributes.normal
        s.fromBufferAttribute(a, 2).applyMatrix4(cloth.matrixWorld)
        t.fromBufferAttribute(a, a.count - 3).applyMatrix4(cloth.matrixWorld)
        minimum[i] = Math.min(minimum[i], t.x - s.x)
        maxAngle[i] = Math.max(maxAngle[i], Math.hypot(t.x - s.x, t.y - s.y, t.z - s.z))
        for (let j = 0; j < a.count; ++j) {
          check(Number.isFinite(a.getX(j) + a.getY(j) + a.getZ(j)), '布条顶点越界')
          check(Number.isFinite(n.getX(j) + n.getY(j) + n.getZ(j)), '布条法线越界')
        }
      }
    }
  })
  console.log('正向展开最小长度与最远端距离', minimum, maxAngle)
  check(
    minimum.every((n) => n > 0),
    '风铃绸带方向翻转'
  )
}

const kinds: PlantKind[] = ['grass', 'daisy', 'lily', 'blue', 'reed', 'fern', 'bush']
const single = createFlora()
for (const [i, kind] of kinds.entries()) {
  single.plant(kind, i, 0, 0, 1, 0.1, i)
  single.plant(kind, i + 144, 0, 0, 1, 0.1, i)
}
single.finish()
single.finish()
for (const x of [0, 144, 0, 144]) {
  single.update(1, 0, 0, new T.Vector3(x, 0, 0))
  let total = 0
  single.root.traverseVisible((m) => {
    if (m instanceof T.InstancedMesh) total += m.count
  })
  check(total === kinds.length, '镜头移动后近景实例未正确切换')
}

const anchors = [
  [0, 0],
  [40, -36],
  [27, -16],
  [70, 16],
  [0, 0],
]
const trees: Trunk[] = [],
  lowTrees: Trunk[] = []
const rich = growIsland(trees),
  low = growIsland(lowTrees, true)
check(JSON.stringify(trees) === JSON.stringify(lowTrees), '高低档树干碰撞体不一致')
for (const [mode, flora] of [
  ['常规', rich],
  ['低画质', low],
] as const) {
  const stats = []
  for (const [x, z] of anchors) {
    flora.update(3, 0, 0, new T.Vector3(x, height(x, z), z))
    stats.push(totals(flora.root))
  }
  check(stats[0].triangles === stats[4].triangles, '回程可见植被数量不稳定')
  console.log(mode, trees.length, '棵树', finiteGeometry(flora.root), '个原型顶点', stats)
}
cloth(rich.root, rich.update)
console.log('植物专项检查通过')
