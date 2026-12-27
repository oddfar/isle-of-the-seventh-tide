import * as T from 'three'
import { createAfterStation } from '../../src/buildings/afterstation'
import { gauge, railTop, trackZ } from '../../src/buildings/rail/shared'
import { createTrainRide } from '../../src/flora/trainride'
import { land, sea } from '../../src/flora/railscape/terrain'
import { smooth } from '../../src/engine/math'

declare const process: { env: Record<string, string | undefined> }

const low = Boolean(process.env.LOW)
let problems = 0
function check(value: boolean, why: string) {
  if (!value && problems++ < 18) console.error(why)
}
const start = performance.now()
const ride = createTrainRide(low)
const init = performance.now() - start
const station = createAfterStation(low)
ride.root.updateMatrixWorld(true)
station.root.updateMatrixWorld(true)
const track = ride.root.getObjectByName('沿线实景')!
const platform = station.root.getObjectByName('归乡月台')!
const from = -191,
  step = 0.073,
  count = Math.ceil((1451 - from) / step)
const railA = new Float32Array(count).fill(-99),
  railB = new Float32Array(count).fill(-99)
const floor = new Float32Array(count).fill(-99),
  bed = new Float32Array(count).fill(-99),
  pier = new Float32Array(count).fill(-99)
const a = new T.Vector3(),
  b = new T.Vector3(),
  c = new T.Vector3(),
  temp = new T.Vector3()
const matrix = new T.Matrix4(),
  local = new T.Matrix4()
const sets = new Set<T.BufferGeometry>()
let vertices = 0,
  faces = 0,
  objects = 0,
  instances = 0,
  bytes = 0
const fix = (x: number) => +x.toFixed(5)

function scan(line: number, out: Float32Array) {
  if (line < Math.min(a.z, b.z, c.z) - 0.00001 || line > Math.max(a.z, b.z, c.z) + 0.00001) return
  const ux = b.x - a.x,
    uz = b.z - a.z,
    vx = c.x - a.x,
    vz = c.z - a.z
  const det = ux * vz - uz * vx
  if (Math.abs(det) < 0.00001) return
  const i0 = Math.max(0, Math.ceil((Math.min(a.x, b.x, c.x) - from - 0.00001) / step))
  const i1 = Math.min(count - 1, Math.floor((Math.max(a.x, b.x, c.x) - from + 0.00001) / step))
  for (let i = i0; i <= i1; i++) {
    const dx = from + i * step - a.x,
      dz = line - a.z
    const u = (dx * vz - dz * vx) / det,
      v = (dz * ux - dx * uz) / det
    if (u < -0.00001 || v < -0.00001 || u + v > 1.00001) continue
    out[i] = Math.max(out[i], a.y + (b.y - a.y) * u + (c.y - a.y) * v)
  }
}
function piece(o: T.Object3D, stop = false) {
  if (!(o instanceof T.Mesh) || o instanceof T.InstancedMesh) return
  const earth = o.name.startsWith('窗外')
  const road = o.name.startsWith('窗下 · 正线')
  const bridge = o.name.startsWith('高架')
  if (!(earth || road || bridge || stop)) return
  const g = o.geometry as T.BufferGeometry,
    ps = g.attributes.position
  const n = g.index?.count ?? ps.count
  function at(i: number, p: T.Vector3) {
    p.fromBufferAttribute(ps, g.index ? g.index.getX(i) : i).applyMatrix4(o.matrixWorld)
  }
  for (let i = 0; i < n; i += 3) {
    at(i, a)
    at(i + 1, b)
    at(i + 2, c)
    if (earth) {
      scan(trackZ, floor)
      continue
    }
    const y0 = Math.min(a.y, b.y, c.y),
      y1 = Math.max(a.y, b.y, c.y)
    if (road || stop) {
      if (Math.abs(y0 - railTop - 0.003) < 0.00012 && Math.abs(y1 - y0) < 0.00012) {
        scan(trackZ + gauge * 0.5, railA)
        scan(trackZ - gauge * 0.5, railB)
      }
      if (Math.abs(y0 - railTop + 0.6065) < 0.0001 && Math.abs(y1 - y0) < 0.00001) scan(trackZ, bed)
    }
    if (bridge && y0 > -1.81 && y1 < -1.67) scan(trackZ, pier)
  }
}
platform.traverse((o) => piece(o, true))
track.traverse((o) => piece(o))

let clearance = Infinity,
  overlap = Infinity,
  worst = 0
for (let i = 0; i < count; i++) {
  const x = from + i * step
  const h = railTop + 0.003
  const error = Math.max(Math.abs(h - railA[i]), Math.abs(h - railB[i]))
  check(error < 0.0001, '轨顶不连续 ' + x)
  check(bed[i] > -2, '道床中断 ' + x)
  const margin = Math.max(floor[i], pier[i]) - bed[i]
  check(margin > 0.005, '道床悬空 ' + x + ' ' + margin)
  overlap = Math.min(overlap, margin)
  clearance = Math.min(clearance, h - floor[i])
  worst = Math.max(worst, error)
  check(floor[i] < -1.712, '路基侵轨 ' + x)
}
ride.root.traverse((o) => {
  if (!(o instanceof T.Mesh || o instanceof T.Points)) return
  const g = o.geometry as T.BufferGeometry
  const n = o instanceof T.InstancedMesh ? o.instanceMatrix.count : 1
  if (!sets.has(g)) {
    sets.add(g)
    vertices += g.attributes.position.count
    for (const attr of Object.values(g.attributes)) {
      bytes += attr.array.byteLength
      check(attr.array.every(Number.isFinite), '几何出现非有限值 ' + o.name)
    }
    if (g.index) {
      bytes += g.index.array.byteLength
      for (const i of g.index.array) if (i < 0 || i >= g.attributes.position.count) throw Error('三角面顶点越界')
    }
  }
  objects++
  instances += n
  if (o instanceof T.Mesh) faces += ((g.index?.count || g.attributes.position.count) * n) / 3
  if (o instanceof T.InstancedMesh) {
    bytes += o.instanceMatrix.array.byteLength + (o.instanceColor?.array.byteLength || 0)
    if (!o.name.includes('枕木') && !o.name.includes('白鸟') && !o.name.includes('道床')) {
      for (let j = 0; j < n; j++) {
        o.getMatrixAt(j, matrix)
        local.multiplyMatrices(o.matrixWorld, matrix)
        temp.setFromMatrixPosition(local)
        if (Math.abs(temp.z - trackZ) < 1.9) check(false, '装饰物占轨 ' + o.name + temp.toArray())
      }
    }
  }
})
const gulls = ride.root.getObjectByName('归途 · 同行的白鸟') as T.InstancedMesh
const pillars: number[] = []
let minLane = 99,
  cameraDistance = 99,
  smallest = 99
for (let i = 0; i <= 22; i++) {
  const x = 418 + i * 24
  const h = land(x, trackZ)
  check(h > sea - 8, '桥墩未覆盖河底')
  pillars.push(h)
}
const begin = performance.now()
for (let i = 0; i <= 64 * 60; i++) {
  const t = i / 60,
    u = t / 10,
    v = (64 - t) / 10
  const distance =
    t < 10 ? 200 * u ** 3 * (1 - 0.5 * u) : t <= 54 ? 100 + (t - 10) * 20 : 1080 - 200 * v ** 3 * (1 - 0.5 * v)
  const speed = 20 * smooth(0, 10, t) * smooth(64, 54, t)
  const night = smooth(7, 61, t)
  ride.update({ time: 13.24 + t, dt: 1 / 60, night, distance, speed })
  check(Math.abs(track.position.x + distance) < 1e-8, '反向位移错误')
  if (i % 30 === 0) {
    station.root.userData.distance = distance
    station.root.userData.speed = speed
    station.update(13.24 + t, 1 / 60, night)
    check(Math.abs(station.root.children[0].position.x + distance) < 1e-8, '站台与轨道里程不同步')
  }
  if (gulls.visible)
    for (let k = 0; k < gulls.count; k++) {
      gulls.getMatrixAt(k, matrix)
      check(matrix.elements.every(Number.isFinite), '飞禽变换出现无效值')
      const p = temp.setFromMatrixPosition(matrix)
      minLane = Math.min(minLane, Math.abs(p.z - trackZ))
      cameraDistance = Math.min(cameraDistance, Math.hypot(p.x - 2.37, p.y - 1.28, p.z + 2.15))
      const height = p.y - land(p.x + distance, p.z)
      smallest = Math.min(smallest, height)
      if (height < 0.22 && process.env.TRACE) console.log('白鸟接近山坡', t, k, p.toArray(), height)
    }
}
check(minLane > 4.1, '白鸟过于接近车身')
check(smallest > 0.21, '白鸟航迹接近坡面 ' + smallest)
const mean = (performance.now() - begin) / (64 * 60 + 1)
console.log({
  low,
  init: fix(init),
  samples: count,
  checkedRail: fix(count * step),
  worst: fix(worst),
  overlap: fix(overlap),
  clearance: fix(clearance),
  pillars: pillars.length,
  objects,
  geometry: sets.size,
  vertices,
  instances,
  faces,
  memoryMB: fix(bytes / 1e6),
  meanTestFrame: fix(mean),
  minLane: fix(minLane),
  cameraDistance: fix(cameraDistance),
  minBirdHeight: fix(smallest),
  problems,
})
if (problems) throw Error('列车场景专项检查失败')
