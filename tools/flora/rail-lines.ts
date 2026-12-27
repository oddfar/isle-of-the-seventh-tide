import * as T from 'three'
import { createAfterStation } from '../../src/buildings/afterstation'
import { mix, smooth } from '../../src/engine/math'
import { kinematics } from '../../src/rail/trip'
import { createTrainRide } from '../../src/flora/trainride'

declare const process: { env: Record<string, string | undefined> }

const low = Boolean(process.env.LOW)
const offset = Number(process.env.CLOCK || 0)
const rate = Number(process.env.HZ || 60)
const room = createAfterStation(low)
const ride = createTrainRide(low)
room.root.updateMatrixWorld(true)
ride.root.updateMatrixWorld(true)
const solid = room.root.getObjectByName('归乡站·沿途地景')!
const path = ride.root.getObjectByName('沿线实景')!
type Patch = { a: T.Vector3; b: T.Vector3; c: T.Vector3; name: string }
const box = new T.Box3()
const clip = new T.Box3(new T.Vector3(-47, 0.554, -14.53), new T.Vector3(1117, 12.27, 5.91))
const bins = new Map<number, Patch[]>()
const a = new T.Vector3(),
  b = new T.Vector3(),
  c = new T.Vector3(),
  m = new T.Matrix4(),
  local = new T.Matrix4()
let triangles = 0
function collect(o: T.Object3D) {
  if (!(o instanceof T.Mesh)) return
  const g = o.geometry as T.BufferGeometry,
    ps = g.attributes.position
  const count = o instanceof T.InstancedMesh ? o.count : 1
  if (!g.boundingBox) g.computeBoundingBox()
  const n = g.index?.count ?? ps.count
  function at(i: number, p: T.Vector3) {
    p.fromBufferAttribute(ps, g.index ? g.index.getX(i) : i).applyMatrix4(m)
  }
  for (let j = 0; j < count; j++) {
    if (o instanceof T.InstancedMesh) {
      o.getMatrixAt(j, local)
      m.multiplyMatrices(o.matrixWorld, local)
    } else m.copy(o.matrixWorld)
    box.copy(g.boundingBox!).applyMatrix4(m)
    if (!box.intersectsBox(clip)) continue
    for (let i = 0; i < n; i += 3) {
      at(i, a)
      at(i + 1, b)
      at(i + 2, c)
      box.makeEmpty().expandByPoint(a).expandByPoint(b).expandByPoint(c)
      if (!box.intersectsBox(clip)) continue
      const item = { a: a.clone(), b: b.clone(), c: c.clone(), name: o.name }
      const u = Math.floor(box.min.x / 3),
        v = Math.floor(box.max.x / 3)
      for (let k = u; k <= v; k++) {
        if (!bins.has(k)) bins.set(k, [])
        bins.get(k)!.push(item)
      }
      triangles++
    }
  }
}
path.traverse(collect)
solid.traverse(collect)
const train = [
  [-26.01, 1.43, -3],
  [-21.08, 1.61, -2.61],
  [-15.1, 1.45, -2.6],
  [-8.23, 1.52, -2.48],
  [-1.12, 1.41, -2.8],
  [5.16, 1.34, -3],
  [9.4, 1.4, -3.1],
  [12.73, 1.12, -2.9],
  [16.27, 1.14, -3],
]
const eye = new T.Vector3(),
  body = new T.Vector3(),
  dir = new T.Vector3(),
  hit = new T.Vector3(),
  ray = new T.Ray()
function blocked(x: number, y: number, z: number) {
  body.set(x, y, z)
  dir.subVectors(body, eye)
  const length = dir.lengthSq()
  ray.set(eye, dir.normalize())
  const lo = Math.floor(Math.min(eye.x, x) / 3),
    hi = Math.floor(Math.max(eye.x, x) / 3)
  for (let i = lo; i <= hi; i++) {
    const list = bins.get(i)
    if (!list) continue
    for (const f of list) {
      if (ray.intersectTriangle(f.a, f.b, f.c, false, hit) && eye.distanceToSquared(hit) < length) return f.name
    }
  }
  return ''
}
let blockedShots = 0
for (const kind of ['engine', 'chase']) {
  const rows = new Map<
    string,
    { name: string; frames: number; rays: number; first: number; last: number; most: number; peak: number }
  >()
  let occluded = 0,
    all = 0,
    max = 0
  for (let frame = 0; frame <= rate * 64; frame++) {
    const t = frame / rate,
      time = t + offset
    const { distance: d, speed } = kinematics(t)
    const u = Math.sin(time * 0.21),
      glide = (Math.sin(time * 0.86) * 0.04 * speed) / 20
    if (kind === 'engine') eye.set(d + 27.87 + 1.68 * u, 2.86 + glide * 6, -14.24)
    else eye.set(d - 37.1 + 0.68 * u, 6.84 + glide * 8, mix(1.76, 5.86, smooth(20, 66, d)))
    const at = new Map<string, number>()
    let mask = 0
    for (let k = 0; k < train.length; k++) {
      const [x, y, z] = train[k],
        name = blocked(d + x, y, z)
      if (name) {
        at.set(name, (at.get(name) || 0) + 1)
        mask++
      }
    }
    if (mask > 0) {
      occluded++
      max = Math.max(mask, max)
      if (mask >= 6) {
        all++
        if (process.env.TRACE) console.log(kind, +t.toFixed(2), +d.toFixed(2), [...at.entries()])
      }
    }
    for (const [name, n] of at) {
      if (!rows.has(name))
        rows.set(name, { name, frames: 0, rays: 0, first: +t.toFixed(3), last: t, most: 0, peak: 0 })
      const q = rows.get(name)!
      q.frames++
      q.rays += n
      q.last = +t.toFixed(3)
      if (n > q.most) {
        q.most = n
        q.peak = +t.toFixed(3)
      }
    }
  }
  console.log({ kind, low, offset, triangles, rate, occluded, max, all })
  console.table([...rows.values()])
  blockedShots += all
}
if (blockedShots > 0) throw Error('车外机位大面积遮挡')
