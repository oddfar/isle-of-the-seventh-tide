import * as T from 'three'
import { RideWorld } from '../../src/flora/railscape/world'
import { buildLand } from '../../src/flora/railscape/terrain'
import { buildWater } from '../../src/flora/railscape/water'
import { buildTrack } from '../../src/flora/railscape/track'
import { buildBanks } from '../../src/flora/railscape/banks'
import { buildVerge } from '../../src/flora/railscape/verge'
import { buildPort } from '../../src/flora/railscape/port'
import { buildVillage } from '../../src/flora/railscape/village'
import { buildGrowth } from '../../src/flora/railscape/growth'
import { buildGulls } from '../../src/flora/railscape/gulls'

declare const process: { env: Record<string, string | undefined> }

function profile(low: boolean) {
  const rows: { 环节: string; 耗时: number; 模型: number; 顶点: number; 内存: number }[] = []
  const start = performance.now()
  let prev = start,
    vertices = 0,
    bytes = 0
  const all = new Set<T.BufferGeometry>()
  const w = new RideWorld(low)
  function measure(name: string, fn: () => void) {
    fn()
    const elapsed = performance.now() - prev
    let size = 0,
      count = 0,
      objects = 0
    w.root.traverse((o) => {
      if (!(o instanceof T.Mesh || o instanceof T.Points)) return
      const g = o.geometry as T.BufferGeometry
      objects++
      if (all.has(g)) return
      all.add(g)
      count += g.attributes.position.count
      for (const attr of Object.values(g.attributes)) size += attr.array.byteLength
      if (g.index) size += g.index.array.byteLength
    })
    vertices += count
    bytes += size
    rows.push({ 环节: name, 耗时: +elapsed.toFixed(2), 模型: objects, 顶点: count, 内存: +(size / 1e6).toFixed(2) })
    prev = performance.now()
  }
  measure('山地', () => buildLand(w))
  measure('水面', () => buildWater(w))
  measure('铁路', () => buildTrack(w))
  measure('河岸', () => buildBanks(w))
  measure('道旁', () => buildVerge(w))
  measure('花草', () => buildGrowth(w))
  measure('村庄', () => buildVillage(w))
  measure('海港', () => buildPort(w))
  measure('白鸟', () => buildGulls(w))
  measure('布置', () => w.finish())
  console.log({
    low,
    elapsed: +(performance.now() - start).toFixed(2),
    vertices,
    geometryMB: +(bytes / 1e6).toFixed(2),
  })
  console.table(rows)
}
for (let i = 0; i < Number(process.env.N || 1); i++) profile(Boolean(process.env.LOW))
