import * as T from 'three'
import { auditScenes } from './audit-scenes'

type UV = [number, number]
type Face = {
  a: UV
  b: UV
  c: UV
  k: number
  start: number
  end: number
  min: number
  max: number
  tri: number
  tint: number
  side: number
}
function turn(a: UV, b: UV, c: UV) {
  return (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])
}
function contains(f: Face, p: UV) {
  return (
    f.start <= p[0] &&
    p[0] <= f.end &&
    f.min <= p[1] &&
    f.max >= p[1] &&
    turn(f.a, f.b, p) >= -1e-8 &&
    turn(f.b, f.c, p) >= -1e-8 &&
    turn(f.c, f.a, p) >= -1e-8
  )
}
function clip(points: UV[], a: UV, b: UV) {
  const out: UV[] = []
  for (let i = 0; i < points.length; i++) {
    const u = points[i],
      v = points[(i + 1) % points.length]
    const x = turn(a, b, u),
      y = turn(a, b, v)
    if (x >= 0) out.push(u)
    if (x >= 0 !== y >= 0) {
      const t = x / (x - y)
      out.push([u[0] + t * (v[0] - u[0]), u[1] + t * (v[1] - u[1])])
    }
  }
  return out
}
function overlap(a: Face, b: Face) {
  if (a.min >= b.max || b.min >= a.max || a.end <= b.start || b.end <= a.start) return
  let p = clip([a.a, a.b, a.c], b.a, b.b)
  p = clip(p, b.b, b.c)
  p = clip(p, b.c, b.a)
  if (p.length < 3) return
  let area = 0
  for (let j = 2; j < p.length; j++) area += turn(p[0], p[j - 1], p[j])
  if (area < 0.00028) return
  const u = p.reduce((n, v) => n + v[0], 0) / p.length
  const v = p.reduce((n, v) => n + v[1], 0) / p.length
  return { area: 0.5 * area, p: [u, v] as UV }
}

/** 仅筛选不同颜色、存在投影交叠的轴对齐表面，排除法线正向被同一网格遮住的接缝。 */
function conflicts(mesh: T.Mesh, axis: number) {
  const geo = mesh.geometry as T.BufferGeometry
  const ps = geo.getAttribute('position'),
    colors = geo.getAttribute('color')
  if (!colors || geo.index || !ps || ps.itemSize !== 3) return []
  const s = (axis + 1) % 3,
    t = (axis + 2) % 3
  const layers = new Map<number, Face[]>()
  function point(i: number): UV {
    return [ps.array[i * 3 + s], ps.array[i * 3 + t]]
  }
  const faces: Face[] = []
  const { start, count } = geo.drawRange
  const limit = Math.min(ps.count, start + count)
  for (let i = start; i + 2 < limit; i += 3) {
    const k = ps.array[i * 3 + axis]
    if (Math.abs(k - ps.array[i * 3 + 3 + axis]) > 0.000004 || Math.abs(k - ps.array[i * 3 + 6 + axis]) > 0.000004)
      continue
    const a = point(i),
      b = point(i + 1),
      c = point(i + 2)
    const sign = turn(a, b, c)
    if (Math.abs(sign) < 0.00028) continue
    const tint = colors.getX(i) * 0.27 + colors.getY(i) * 0.676 + colors.getZ(i) * 0.054
    const f = {
      a,
      b: sign > 0 ? b : c,
      c: sign > 0 ? c : b,
      k,
      tri: i / 3,
      tint,
      side: Math.sign(sign),
      start: Math.min(a[0], b[0], c[0]),
      end: Math.max(a[0], b[0], c[0]),
      min: Math.min(a[1], b[1], c[1]),
      max: Math.max(a[1], b[1], c[1]),
    }
    const id = Math.round(k * 1e5)
    if (!layers.has(id)) layers.set(id, [])
    layers.get(id)!.push(f)
    faces.push(f)
  }
  const warnings = []
  for (const row of layers.values()) {
    row.sort((a, b) => a.start - b.start)
    for (let i = 0; i < row.length; i++) {
      const a = row[i]
      for (let j = i + 1; j < row.length && row[j].start < a.end; j++) {
        const b = row[j]
        if (a.side !== b.side || Math.abs(a.tint - b.tint) < 0.019) continue
        const hit = overlap(a, b)
        if (!hit) continue
        let up = 0,
          down = 0
        for (const f of faces) {
          if (Math.abs(f.k - a.k) < 0.000023 || Math.abs(f.k - a.k) > 1.4 || !contains(f, hit.p)) continue
          if (f.k > a.k) up = 1
          else down = 1
          if (up && down) break
        }
        if (a.side > 0 ? up : down) continue
        const center = [0, 0, 0]
        center[axis] = a.k
        center[s] = hit.p[0]
        center[t] = hit.p[1]
        warnings.push({
          mesh: mesh.name,
          axis,
          area: Math.round(hit.area * 10000),
          position: center.map((v) => +v.toFixed(4)),
          difference: +Math.abs(a.tint - b.tint).toFixed(3),
          faces: [a.tri, b.tri],
        })
      }
    }
  }
  return warnings
}

const records: Record<string, unknown> = {}
for (const [id, make] of auditScenes()) {
  const result: ReturnType<typeof conflicts> = []
  const visited = new Set<object>()
  make().root.traverse((o) => {
    if (!(o instanceof T.Mesh) || o instanceof T.InstancedMesh || o.name.endsWith('·远景')) return
    if (!Array.isArray(o.material) && !o.material.depthWrite) return
    const p = o.geometry.getAttribute('position')
    if (!p || visited.has(p)) return
    visited.add(p)
    for (let i = 0; i < 3; i++) result.push(...conflicts(o, i))
  })
  records[id] = result.sort((a, b) => b.area - a.area)
}
console.log(JSON.stringify(records, null, 2))
