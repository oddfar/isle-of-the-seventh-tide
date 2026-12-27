import * as T from 'three'
import { kinematics } from '../../src/rail/trip'
import { createTrainRide } from '../../src/flora/trainride'

declare const process: { env: Record<string, string | undefined> }

const low = Boolean(process.env.LOW)
const offset = Number(process.env.CLOCK || 0)
const rate = Number(process.env.HZ || 30)
const ride = createTrainRide(low)
const route = ride.root.getObjectByName('沿线实景')!
const gulls = ride.root.getObjectByName('归途 · 同行的白鸟') as T.InstancedMesh
const boats = route.children.filter((c) => c.name === '港中的小艇')
const dummy = new T.Vector3(),
  m = new T.Matrix4(),
  local = new T.Matrix4()
const groups = {
  白鸟: { gap: Infinity, kind: '', t: 0, x: 0, z: 0 },
  帆船: { gap: Infinity, kind: '', t: 0, x: 0, z: 0 },
}
type Obstacle = keyof typeof groups
type Sample = { p: T.Vector3; r: number; kind: Obstacle; t: number; id: number }
type Cell = { low: number; high: number; list: Sample[] }
const bins = new Map<number, Cell>()
const stats = new Map<string, number>()
const size = 2.14
let visits = 0
function monitor(p: T.Vector3, r: number, kind: Obstacle, t: number, id: number) {
  const xi = Math.floor(p.x / size),
    zi = Math.floor(p.z / size)
  const k = xi * 256 + zi
  let row = bins.get(k)
  if (!row) {
    row = { low: Infinity, high: -Infinity, list: [] }
    bins.set(k, row)
  }
  row.low = Math.min(row.low, p.y - r)
  row.high = Math.max(row.high, p.y + r)
  row.list.push({ p: p.clone(), r, kind, t, id })
  visits++
}
for (let frame = 0; frame <= rate * 64; frame++) {
  const t = frame / rate,
    time = offset + t
  const { distance: d, speed } = kinematics(t)
  ride.update({ distance: d, speed, time, dt: 1 / rate, night: 0 })
  if (gulls.visible)
    for (let k = 0; k < gulls.count; k++) {
      gulls.getMatrixAt(k, m)
      dummy.setFromMatrixPosition(m)
      dummy.x += d
      monitor(dummy, m.getMaxScaleOnAxis() * 75, '白鸟', t, k)
    }
  if (frame % 15 === 0) {
    for (const boat of boats) {
      boat.updateMatrix()
      for (const [x, r] of [
        [-4.32, 0.81],
        [-3.23, 1.02],
        [-1.81, 1.33],
        [0, 1.51],
        [1.81, 1.36],
        [3.23, 0.99],
        [4.32, 0.69],
      ]) {
        dummy.set(x, 0.31, 0).applyMatrix4(boat.matrix)
        monitor(dummy, r * boat.scale.x, '帆船', t, boats.indexOf(boat))
      }
    }
  }
}
ride.update({ time: 0, dt: 0, night: 0, speed: 0, distance: 0 })
ride.root.updateMatrixWorld(true)
const box = new T.Box3()
const triangle = new T.Triangle()
const pad = 3.24
const area = new T.Box3(new T.Vector3(129, -24, -106), new T.Vector3(1221, 34, 205))
let triangles = 0,
  hits = 0
function visit(o: T.Object3D) {
  if (
    !(o instanceof T.Mesh) ||
    o.name.startsWith('海面') ||
    o.parent?.name === '港中的小艇' ||
    o.material instanceof T.ShaderMaterial
  )
    return
  const g = o.geometry as T.BufferGeometry,
    ps = g.attributes.position
  const n = g.index?.count ?? ps.count
  function at(i: number, p: T.Vector3) {
    p.fromBufferAttribute(ps, g.index ? g.index.getX(i) : i).applyMatrix4(m)
  }
  const count = o instanceof T.InstancedMesh ? o.count : 1
  if (!g.boundingBox) g.computeBoundingBox()
  for (let j = 0; j < count; j++) {
    if (o instanceof T.InstancedMesh) {
      o.getMatrixAt(j, local)
      m.multiplyMatrices(o.matrixWorld, local)
    } else m.copy(o.matrixWorld)
    box.copy(g.boundingBox!).applyMatrix4(m)
    if (!box.intersectsBox(area)) continue
    for (let i = 0; i < n; i += 3) {
      at(i, triangle.a)
      at(i + 1, triangle.b)
      at(i + 2, triangle.c)
      box.makeEmpty().expandByPoint(triangle.a).expandByPoint(triangle.b).expandByPoint(triangle.c)
      if (!box.intersectsBox(area)) continue
      const x0 = Math.floor((box.min.x - pad) / size),
        x1 = Math.floor((box.max.x + pad) / size)
      const z0 = Math.floor((box.min.z - pad) / size),
        z1 = Math.floor((box.max.z + pad) / size)
      triangles++
      for (let x = x0; x <= x1; x++)
        for (let z = z0; z <= z1; z++) {
          const row = bins.get(x * 256 + z)
          if (!row || row.low > box.max.y + 1.1 || row.high < box.min.y - 1.1) continue
          for (const v of row.list) {
            if (box.distanceToPoint(v.p) > v.r + 0.96) continue
            const gap = triangle.closestPointToPoint(v.p, dummy).distanceTo(v.p) - v.r
            const result = groups[v.kind]
            if (gap < result.gap) {
              result.gap = gap
              result.kind = o.name
              result.t = v.t
              result.x = v.p.x
              result.z = v.p.z
            }
            if (gap < 0.46) {
              const name = v.kind + v.id + ' ' + o.name
              stats.set(name, Math.min(stats.get(name) ?? 99, gap))
            }
            if (gap < 0 && hits++ < 12 && process.env.TRACE) console.log(v.kind, v.p.toArray(), o.name, gap)
          }
        }
    }
  }
}
route.traverse(visit)
console.log({ low, offset, visits, boats: boats.length, bins: bins.size, triangles, hits })
console.table(
  Object.fromEntries(
    Object.entries(groups).map(([k, row]) => [
      k,
      {
        ...row,
        gap: Number.isFinite(row.gap) ? +row.gap.toFixed(5) : '大于搜索半径',
      },
    ])
  )
)
console.log([...stats])
if (hits) throw Error('海鸟或小船碰触到场景')
