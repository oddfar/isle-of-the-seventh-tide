import * as T from 'three'
import { growIsland, type Trunk } from '../../src/world/forest'
import { surface } from '../../src/world/terrain'

declare const process: { argv: string[] }
const low = process.argv.includes('低')
const trunks: Trunk[] = []
const garden = growIsland(trunks, low)
const seen = new Set<string>()
const matrix = new T.Matrix4(),
  point = new T.Vector3(),
  focus = new T.Vector3()
type Summary = { n: number; above: number; bare: number; worst: number; xy: number[]; max: number }
const results: Record<string, Summary> = {}
for (let x = -4; x < 104; x += 12)
  for (let z = -60; z < 60; z += 12) {
    garden.update(0, 0, 0, focus.set(x, 0, z))
    for (const sample of garden.root.children) {
      if (!(sample instanceof T.InstancedMesh) || !sample.visible) continue
      const name = sample.name
      if (!/^野灌木|青针松|海橡林|椰影|枯木|晚汀香蒲/.test(name)) continue
      const p = sample.geometry.attributes.position
      const s = (results[name] ??= { n: 0, above: 0, bare: 0, worst: -10, xy: [], max: 0 })
      s.max = Math.max(s.max, sample.count)
      for (let i = 0; i < sample.count; i++) {
        sample.getMatrixAt(i, matrix)
        const u = matrix.elements[12],
          w = matrix.elements[14]
        if (Math.hypot(u - x, w - z) > 11 && name.indexOf('远') < 0) continue
        const key = name + ':' + u + ',' + w
        if (seen.has(key)) continue
        seen.add(key)
        s.n++
        let minimum = Infinity
        for (let j = 0; j < p.count; j++) {
          if (p.getY(j) > 0.51) continue
          point.fromBufferAttribute(p, j).applyMatrix4(matrix)
          const d = point.y - surface(point.x, point.z)
          minimum = Math.min(minimum, d)
        }
        if (minimum > 0.01) s.above++
        if (minimum > 0.04) s.bare++
        if (minimum > s.worst) {
          s.worst = minimum
          s.xy = [u, w]
        }
      }
    }
  }
console.log(JSON.stringify({ low, results }, (_, v) => (typeof v === 'number' ? +v.toFixed(5) : v)))

if (Object.values(results).some((r) => r.above || !Number.isFinite(r.worst))) throw Error('发现植株完全浮在地表上方')
