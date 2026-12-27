import * as T from 'three'
import { auditScenes } from './audit-scenes'

/** 仅比较实心几何的一组局部顶点，排除共用缓冲的远景和实例。重复端盖须结合近景判断是否外露。 */
function review(root: T.Object3D) {
  const found: {
    name: string
    count: number
    degenerate: number
    repeats: number
    front: number
    samples: number[][]
  }[] = []
  const visited = new Set<object>()
  let all = 0
  root.traverse((o) => {
    if (!(o instanceof T.Mesh) || o instanceof T.InstancedMesh) return
    const g = o.geometry as T.BufferGeometry
    const pos = g.getAttribute('position')
    if (!pos || pos.itemSize !== 3 || visited.has(pos) || o.name.endsWith('·远景')) return
    visited.add(pos)
    if (!pos.array.every(Number.isFinite)) throw Error('非有限位置 ' + o.name)
    const tri = g.index ?? null,
      color = g.getAttribute('color')
    const { start, count } = g.drawRange
    const n = Math.min((tri?.count ?? pos.count) - start, count)
    if (start % 3 || n % 3 || n < 0) throw Error('绘制范围不完整 ' + o.name)
    const seen = new Map<string, number>()
    let degenerate = 0,
      repeats = 0,
      front = 0
    const samples: number[][] = []
    const verts = [new T.Vector3(), new T.Vector3(), new T.Vector3()]
    const v = new T.Vector3(),
      w = new T.Vector3(),
      p = new T.Vector3()
    const sq = (a: T.Vector3) => a.dot(a)
    for (let i = start; i + 2 < start + n; i += 3) {
      const ids = [0, 1, 2].map((j) => (tri ? tri.getX(i + j) : i + j))
      ids.forEach((j, k) => verts[k].fromBufferAttribute(pos, j))
      v.subVectors(verts[1], verts[0])
      w.subVectors(verts[2], verts[0])
      if (sq(v.cross(w)) < 1e-18) {
        degenerate++
        continue
      }
      const key = verts
        .map((k) => [k.x, k.y, k.z].map((z) => Math.round(z * 1e5)).join('/'))
        .sort()
        .join('|')
      const a = ids[0]
      const tint = color
        ? Math.round(color.getX(a) * 255) * 65536 +
          Math.round(color.getY(a) * 255) * 256 +
          Math.round(color.getZ(a) * 255)
        : 0
      const old = seen.get(key)
      if (old !== undefined) {
        repeats++
        if (old !== tint) front++
        if (samples.length < 9)
          samples.push(
            p
              .copy(verts[0])
              .add(verts[1])
              .add(verts[2])
              .multiplyScalar(1 / 3)
              .toArray()
              .map((i) => +i.toFixed(3))
          )
      } else seen.set(key, tint)
    }
    all += n / 3
    if (repeats || degenerate) found.push({ name: o.name, count: n / 3, degenerate, repeats, front, samples })
  })
  return { all, found }
}

const result = {}
for (const [id, make] of auditScenes()) {
  Object.assign(result, { [id]: review(make().root) })
}
console.log(JSON.stringify(result, null, 2))
