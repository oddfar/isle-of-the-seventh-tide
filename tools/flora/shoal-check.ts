import * as T from 'three'
import { createShoal } from '../../src/flora/shoal'
import { surface, waterLevel } from '../../src/world/terrain'
import { LAKE, locations } from '../../src/world/atlas'
import { shoalWater } from '../../src/flora/fauna/shoal-water'

declare const process: { env: Record<string, string | undefined> }

const low = Boolean(process.env.LOW)
const model = createShoal(low)
const fish = model.root.children[0] as T.InstancedMesh
const spray = model.root.children[1] as T.Mesh
const beat = fish.geometry.attributes.tailBeat,
  water = fish.geometry.attributes.surfacePlane
const xyz = spray.geometry.attributes.position
const cap = low ? 3 : 5
const prev = new Map<number, { time: number; last: T.Vector3; vy: number; seen: number }>()
const p = new T.Vector3(),
  at = new T.Vector3(),
  matrix = new T.Matrix4()
const centers = Array.from({ length: cap }, () => new T.Vector3())
let totalFrames = 0,
  air = 0,
  peakSpray = 0,
  groups = 0,
  individuals = 0,
  issues = 0,
  high = 0,
  glide = 0
let errors = 0,
  minDepth = 99,
  nearest = Infinity,
  crowd = Infinity,
  maxDistance = 0
const fix = (x: number) => +x.toFixed(5)

function check(yes: boolean, what: string) {
  if (!yes) {
    if (issues++ < 10) console.error(what)
  }
}
function inspect(time: number, dt: number) {
  const level = waterLevel(at.x, at.z)
  const lake = Math.abs(at.x - LAKE.x) < 16
  if (spray.visible) {
    const g = spray.geometry,
      n = g.drawRange.count
    check(n <= g.index!.count && n % 3 === 0, '水花超出索引缓冲')
    peakSpray = Math.max(peakSpray, n / 3)
    const last = Math.max(...g.index!.array.subarray(n - 8, n))
    check(last < xyz.count, '水花顶点越界')
    for (let i = 0; i < last; i += 37) {
      p.fromBufferAttribute(xyz, i)
      check(Number.isFinite(p.lengthSq()), '水沫出现无效位置')
    }
  }
  if (!fish.visible) return
  air++
  check(fish.count > 0 && fish.count <= cap, '鱼群容量不符')
  for (let i = 0; i < fish.count; i++) {
    fish.getMatrixAt(i, matrix)
    const v = centers[i].setFromMatrixPosition(matrix)
    const { x, y, z } = v
    const base = waterLevel(x, z),
      depth = base - surface(x, z)
    const waterHeight = shoalWater(x, z, time, base)
    check(matrix.elements.every(Number.isFinite), '鱼跃矩阵包含无效值')
    check(Math.abs(water.getX(i) - waterHeight) < 0.00001, '水面波动不同步')
    check(lake ? base === LAKE.y : base === level, '鱼群不在观察者所在海湾或湖区')
    check(depth > 0.386, '起落接近岸线 ' + [x, z, depth])
    check(fish.boundingSphere!.containsPoint(v), '鱼群超出批次可见范围')
    const gap = Math.hypot(x - at.x, z - at.z)
    minDepth = Math.min(minDepth, depth)
    nearest = Math.min(nearest, gap)
    maxDistance = Math.max(maxDistance, gap)
    for (let j = 0; j < i; j++) crowd = Math.min(crowd, v.distanceTo(centers[j]))
    high = Math.max(high, y - waterHeight)
    const key = beat.getW(i)
    let record = prev.get(key)
    if (!record) {
      record = { time, last: v.clone(), vy: 0, seen: 0 }
      prev.set(key, record)
      individuals++
    }
    const since = time - record.time
    if (record.seen >= 1 && since < dt * 1.1 && since > dt * 0.9) {
      const vy = (y - record.last.y) / dt
      if (record.seen >= 2) glide = Math.max(glide, Math.abs((vy - record.vy) / dt + 9.81))
      record.vy = vy
    } else if (record.seen > 0) errors++
    record.time = time
    record.last.copy(v)
    record.seen++
  }
}

function inspectRoute(origin: readonly [number, number], speed: number, rate: number, duration: number) {
  const dt = 1 / rate
  let first = -1,
    last = -99,
    count = 0,
    active = 0,
    old = individuals
  for (let i = 0; i <= duration * rate; i++) {
    const time = i * dt
    const d = speed > 0 ? (origin[0] === LAKE.x ? 3.9 : 2.79) : 0
    const a = d > 0 ? (time * speed) / d : 0
    at.set(origin[0] + d * Math.sin(a), 0, origin[1] + d * Math.cos(a))
    at.y = speed > 0 ? waterLevel(at.x, at.z) - 1.04 : surface(at.x, at.z)
    model.update({ time, dt, night: 0.5 + 0.5 * Math.cos(time * 0.33), at, swimming: speed > 0 })
    totalFrames++
    if (!model.root.visible) continue
    if (first < 0) first = time
    if (time - last > 3) {
      prev.clear()
      count++
      groups++
    }
    last = time
    active++
    inspect(time, dt)
  }
  check(count > 1, '长时观察没有跃出')
  check(active < duration * rate * 0.289, '鱼跃持续时间过长')
  return {
    x: origin[0],
    z: origin[1],
    speed,
    rate,
    first: fix(first),
    groups: count,
    fish: individuals - old,
    duty: fix(active / (duration * rate)),
  }
}
for (const a of fish.geometry.index!.array) check(a < fish.geometry.attributes.position.count, '鱼体面索引越界')
for (const a of Object.values(fish.geometry.attributes)) check(a.array.every(Number.isFinite), '鱼体属性包含无效值')
for (const hz of [15, 30, 60, 120]) {
  const reference = Number(process.env.DURATION || 92)
  const rows = []
  for (const p of [locations.fish, locations.cove, locations.mirror, locations.girl]) {
    rows.push(inspectRoute(p, 0, hz, reference))
  }
  for (const speed of [2.08, 3.68])
    for (const p of [
      [-15.31, 10.51],
      [94.51, 16.31],
      [LAKE.x, LAKE.z],
    ] as const) {
      rows.push(inspectRoute(p, speed, hz, reference))
    }
  console.table(rows)
  at.set(0, 0, 0)
  for (let i = 0; i < hz * 32; i++) {
    model.update({ time: i / hz, dt: 1 / hz, night: 0, at, swimming: false })
    check(!model.root.visible, '开场多余鱼群')
  }
}
check(glide < 0.073, '离水重力异常')
check(nearest > 0.81, '过近的鱼群 ' + nearest)
check(crowd > 0.15, '鱼群相撞 ' + crowd)
check(high < 0.912, '起跳过高')
console.log({
  low,
  triangles: fish.geometry.index!.count / 3,
  totalFrames,
  air,
  peakSpray,
  groups,
  individuals,
  drops: errors,
  minDepth: fix(minDepth),
  nearest: fix(nearest),
  crowd: fix(crowd),
  maxDistance: fix(maxDistance),
  high: fix(high),
  glide: fix(glide),
  issues,
})
if (issues > 0) throw Error('鱼跃检查失败')
