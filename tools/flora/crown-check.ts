import * as T from 'three'
import { meadow } from '../../src/flora/meadow'

/** 固定近景的一丛灌木，沿十二个方位、三个仰角投影到二十二米附近的尺寸，测量远近分级的轮廓突变。 */
type Vertex = { p: T.Vector3; c: T.Color }
type Tri = { v: Vertex[]; part: number }
function read(g: T.BufferGeometry) {
  const pos = g.attributes.position,
    color = g.attributes.color,
    wind = g.attributes.breeze
  const triangles: Tri[] = []
  let index = 0
  for (let i = 0; i < pos.count; i += 3) {
    const isLeaf =
      Math.abs(wind.getX(i) - 0.03) < 1e-6 ||
      Math.abs(wind.getX(i) - 0.044) < 1e-6 ||
      Math.abs(wind.getX(i) - 0.057) < 1e-6
    const part = isLeaf ? -1 : Math.floor(index++ / 20)
    const v: Vertex[] = []
    for (let k = i; k < i + 3; k++)
      v.push({ p: new T.Vector3().fromBufferAttribute(pos, k), c: new T.Color().fromBufferAttribute(color, k) })
    triangles.push({ v, part })
  }
  return triangles
}
const rich = read(meadow('bush', true, false)),
  far = read(meadow('bush', false, false))
const size = 52,
  em = 22,
  light = new T.Vector3(-0.6, 0.88, 0.42).normalize()
const mass = Array.from({ length: 13 }, () => 0)
const poses = Array.from({ length: 36 }, (_, i) =>
  new T.Vector3(
    Math.sin((i * Math.PI) / 6),
    [0.04, 0.45, 1.1][Math.floor(i / 12)],
    Math.cos((i * Math.PI) / 6)
  ).normalize()
)
function project(geometry: Tri[], dir: T.Vector3) {
  const right = new T.Vector3().crossVectors(new T.Vector3(0, 1, 0), dir).normalize()
  const up = new T.Vector3().crossVectors(dir, right)
  const data = new Float32Array(size * size * 3)
  const depth = new Float32Array(size * size).fill(-10)
  const label = new Int8Array(size * size).fill(-1)
  for (const g of geometry) {
    const triangle = new T.Triangle(...(g.v.map((v) => v.p) as [T.Vector3, T.Vector3, T.Vector3]))
    const n = triangle.getNormal(new T.Vector3())
    const intensity = 0.49 + 0.57 * Math.max(0, light.dot(n))
    const [a, b, c] = g.v.map(({ p, c }) => {
      const q = p.clone().sub(new T.Vector3(0, 0.42, 0))
      return { x: q.dot(right) * em + size * 0.5, y: q.dot(up) * em + size * 0.5, d: q.dot(dir), c }
    })
    const minX = Math.ceil(Math.min(a.x, b.x, c.x)),
      minY = Math.ceil(Math.min(a.y, b.y, c.y))
    const maxX = Math.floor(Math.max(a.x, b.x, c.x)),
      maxY = Math.floor(Math.max(a.y, b.y, c.y))
    const div = (b.y - c.y) * (a.x - c.x) + (c.x - b.x) * (a.y - c.y)
    if (Math.abs(div) < 1e-7) continue
    for (let y = minY; y <= maxY; y++)
      for (let x = minX; x <= maxX; x++) {
        const s = ((b.y - c.y) * (x - c.x) + (c.x - b.x) * (y - c.y)) / div
        const t = ((c.y - a.y) * (x - c.x) + (a.x - c.x) * (y - c.y)) / div
        const u = 1 - s - t
        if (s < 0 || t < 0 || u < 0) continue
        const i = y * size + x,
          d = s * a.d + t * b.d + u * c.d
        if (d < depth[i]) continue
        depth[i] = d
        label[i] = g.part
        data[3 * i] = Math.sqrt(intensity * (a.c.r * s + b.c.r * t + c.c.r * u))
        data[3 * i + 1] = Math.sqrt(intensity * (a.c.g * s + b.c.g * t + c.c.g * u))
        data[3 * i + 2] = Math.sqrt(intensity * (a.c.b * s + b.c.b * t + c.c.b * u))
      }
  }
  return { data, depth, label }
}
const target = poses.map((p) => project(rich, p))
for (const row of target) for (const id of row.label) if (id >= 0) mass[id]++
const ranked = mass.map((n, i) => ({ n, i })).sort((a, b) => b.n - a.n)
function inspect(geo: Tri[]) {
  let change = 0,
    light = 0,
    total = 0
  for (const [i, d] of poses.entries()) {
    const current = project(geo, d),
      ref = target[i]
    for (let j = 0; j < size * size; j++) {
      const a = current.depth[j] > -9,
        b = ref.depth[j] > -9
      if (a || b) total++
      if (a !== b) change++
      else if (a && b) {
        const x = 3 * j,
          delta = Math.abs(current.data[x + 1] - ref.data[x + 1])
        if (delta > 0.117) light++
      }
    }
  }
  return {
    faces: geo.length,
    change: +((100 * change) / total).toFixed(2),
    light: +((100 * light) / total).toFixed(2),
  }
}
console.log(
  '暴露面积顺序',
  ranked.map((a) => [a.i, a.n])
)
console.log('实用网格', inspect(far))
// 按角度合成每个小冠的深度，只需比较落在植株剪影内的像素。
const mask = Array.from({ length: 13 }, () => 0)
const lum = Array.from({ length: 1 << 13 }, () => 0)
const count = Array.from({ length: 1 << 13 }, (_, i) => i.toString(2).split('1').length - 1)
const full = (1 << 13) - 1
for (const [k, dir] of poses.entries()) {
  const layers = mask.map((_, j) =>
    project(
      rich.filter((t) => t.part === j),
      dir
    )
  )
  for (let i = 0; i < size * size; i++) {
    const main = target[k]
    if (main.depth[i] < -9) continue
    let ids = 0
    const order: number[] = []
    for (let j = 0; j < 13; j++) if (layers[j].depth[i] > -9) order.push(j)
    order.sort((a, b) => layers[b].depth[i] - layers[a].depth[i])
    for (const j of order) {
      const bit = 1 << j
      const diff = Math.abs(main.data[3 * i + 1] - layers[j].data[3 * i + 1])
      if (diff > 0.117) lum[ids] += 1
      ids |= bit
      if (diff > 0.117) lum[ids] -= 1
    }
    lum[ids] += 3
  }
}
// 令 mask 表示被去掉的冠。对它的所有子集求和，就是整个替换后损失。
for (let j = 0; j < 13; j++) for (let m = 0; m <= full; m++) if (m & (1 << j)) lum[m] += lum[m ^ (1 << j)]
for (const n of [6, 7, 8, 9, 10]) {
  let best = 0
  for (let m = 1; m <= full; m++) if (count[m] === 13 - n && (!best || lum[m] < lum[best])) best = m
  const keep = mask.map((_, j) => j).filter((j) => !(best & (1 << j)))
  console.log('选取', keep.join(','), inspect(rich.filter((t) => keep.includes(t.part))))
}
