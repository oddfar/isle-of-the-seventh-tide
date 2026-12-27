import type { Collision } from '../engine/collision'
import type { ShellTrail } from '../world/trail'
import type { Site } from '../world/atlas'
import { clamp, gap, mix, type XZ } from '../engine/math'

const left = -28,
  top = -5.4,
  step = 0.16,
  width = 308,
  height = 191
const count = width * height
const xAt = (k: number) => left + (k % width) * step
const zAt = (k: number) => top + Math.floor(k / width) * step
const point = (k: number): XZ => [xAt(k), zAt(k)]
const key = (x: number, z: number) =>
  clamp(Math.round((x - left) / step), 1, width - 2) + width * clamp(Math.round((z - top) / step), 1, height - 2)

/** 狭窄的客车过道只有九十厘米。细网格按实物包围盒生成，不复用岛上宽阔小径的地图。 */
type Navigator = ShellTrail['nav']
export class PlatformRoute implements Navigator {
  private readonly free = new Uint8Array(count)
  private readonly last = new Int32Array(count)
  private readonly queue = new Int32Array(count)
  private scanned = false
  constructor(private c: Collision) {}
  clearCache() {
    this.scanned = false
    this.free.fill(0)
  }
  private clear(x: number, z: number, r = 0.306) {
    const y = this.c.ground(x, z)
    return (
      y > -0.72 &&
      y < 1.53 &&
      !this.c.inside(x, y + 0.312, z, r, true) &&
      !this.c.inside(x, y + 0.8, z, r, true) &&
      !this.c.inside(x, y + 1.31, z, r, true)
    )
  }
  init() {
    if (this.scanned) return
    for (let z = 1; z < height - 1; z++)
      for (let x = 1; x < width - 1; x++) {
        const k = z * width + x
        if (this.clear(xAt(k), zAt(k))) this.free[k] = 1
      }
    this.scanned = true
  }
  straight(a: XZ, b: XZ) {
    const n = Math.max(1, Math.ceil(gap(a, b) / 0.09))
    for (let i = 1; i <= n; i++) {
      if (!this.clear(mix(a[0], b[0], i / n), mix(a[1], b[1], i / n), 0.29)) return false
    }
    return true
  }
  private nearest(p: XZ) {
    const k = key(...p)
    let target = -1,
      d = Infinity
    for (let k0 = 0; k0 < 10; k0++) {
      for (let j = -k0; j <= k0; j++)
        for (let i = -k0; i <= k0; i++) {
          if (Math.max(Math.abs(j), Math.abs(i)) !== k0) continue
          const n = k + i + j * width
          if (!this.free[n]) continue
          const dist = gap(p, point(n))
          if (dist < d) {
            target = n
            d = dist
          }
        }
      if (target >= 0) return target
    }
    return target
  }
  path(from: XZ, to: Site | XZ) {
    if (typeof to === 'string') return []
    if (this.straight(from, to)) return [from, to]
    this.init()
    const source = this.nearest(from),
      finish = this.nearest(to)
    if (source < 0 || finish < 0) return []
    const { queue, last, free } = this
    last.fill(-1)
    last[source] = source
    queue[0] = source
    let start = 0,
      end = 1
    const n = width
    const offsets = [1, -1, n, -n, n + 1, n - 1, -n + 1, -n - 1]
    while (start < end && last[finish] < 0) {
      const k = queue[start++]
      for (const delta of offsets) {
        const next = k + delta
        if (!free[next] || last[next] >= 0) continue
        if (Math.abs(delta) > 1 && Math.abs(delta) !== n) {
          const up = delta > 0 ? n : -n
          if (!free[k + up] || !free[next - up]) continue
        }
        last[next] = k
        queue[end++] = next
      }
    }
    if (last[finish] === -1) return []
    const raw: XZ[] = []
    for (let p = finish; p !== source; p = last[p]) raw.push(point(p))
    raw.reverse()
    if (this.straight(raw.at(-1) ?? from, to)) raw.push(to)
    const result = [from]
    for (let i = 0; i < raw.length;) {
      let j = Math.min(i + 34, raw.length - 1)
      while (j > i && !this.straight(result[result.length - 1], raw[j])) j--
      result.push(raw[j])
      i = j + 1
    }
    return result
  }
}
