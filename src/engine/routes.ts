import { clamp, gap, mix, smooth, type XZ } from './math'
import type { Collision } from './collision'
import { atHouse, atPier, locations, type Site } from '../world/atlas'
import { pathDistance, slope } from '../world/terrain'

const RES = 0.47,
  W = 256,
  H = 265,
  N = W * H,
  x0 = -18,
  z0 = -69
const key = ([x, z]: XZ) =>
  clamp(Math.round((x - x0) / RES), 1, W - 2) + W * clamp(Math.round((z - z0) / RES), 1, H - 2)
const point = (i: number): XZ => [x0 + (i % W) * RES, z0 + Math.floor(i / W) * RES]

class OpenSet {
  list: { k: number; value: number }[] = []
  push(k: number, value: number) {
    let i = this.list.length
    const node = { k, value }
    while (i > 0) {
      const p = (i - 1) >> 1
      if (this.list[p].value <= value) break
      this.list[i] = this.list[p]
      i = p
    }
    this.list[i] = node
  }
  pop() {
    const a = this.list,
      result = a[0]
    const end = a.pop()!
    if (!a.length) return result.k
    let i = 0
    while (2 * i + 1 < a.length) {
      let child = 2 * i + 1
      if (child + 1 < a.length && a[child + 1].value < a[child].value) child++
      if (a[child].value >= end.value) break
      a[i] = a[child]
      i = child
    }
    a[i] = end
    return result.k
  }
}

const entrance: Partial<Record<Site, XZ>> = {
  stall: [74.3, 8.35],
  shrine: [51, 7.17],
  lighthouse: [24, -51.8],
  wreck: [33.02, 39.9],
  desk: atHouse(1.13, 0.14),
  cape: atHouse(-1.07, -0.82),
  indoor: atHouse(0, 1.16),
  drift: atPier(-5.4, 0.21),
  boat: atPier(-9.06, 0.22),
  logbook: [30.48, 39.16],
  grave: [42.4, -38.7],
  fisher: [73.14, 10.03],
  girl: [46.02, -10.51],
  shrineBell: [51, 8.35],
  note: [62, -40.52],
  oath: [5.87, -27.65],
  granny: [1.14, -6.2],
  trust: [2.91, -7.2],
  woman: [0.25, -7.38],
  mirror: [26.26, -15.08],
  bell: [2.5, -1.62],
  brush: [10.16, 16.13],
  shore: [-0.98, 20.44],
  fish: [-6.72, 9.96],
  lightDoor: [24, -51.8],
  hatch: [23.65, -0.05],
  stones: [40, 17.92],
  fire: [1.84, 13.3],
  timber: [-2.95, -13.7],
  plank: [17.52, -19.42],
}

/** 根据真实障碍、水深和坡度找路。路线只提供短时足迹，不接管移动。 */
export class Navigation {
  private cost = new Float32Array(N)
  private terrain = new Float32Array(N)
  private parent = new Int32Array(N)
  private dist = new Float32Array(N)
  private closed = new Uint8Array(N)
  private open = new OpenSet()
  private ready = false
  constructor(
    private solids: Collision,
    private roughness: (x: number, z: number) => number = slope,
    private trailDistance: (x: number, z: number) => number = pathDistance
  ) {}
  private clear(x: number, z: number, y: number, r: number) {
    return (
      y >= this.solids.water(x, z) - 0.28 &&
      !this.solids.inside(x, y + 0.32, z, r, true) &&
      !this.solids.inside(x, y + 1.22, z, r, true)
    )
  }
  clearCache() {
    this.ready = false
    this.cost.fill(0)
  }
  init() {
    if (this.ready) return
    for (let i = 0; i < N; i++) {
      const [x, z] = point(i),
        y = this.solids.ground(x, z)
      this.terrain[i] = y
      if (!this.clear(x, z, y, 0.36)) continue
      const rough = this.roughness(x, z)
      const offRoad = smooth(-0.52, 0.83, this.trailDistance(x, z))
      this.cost[i] =
        1 + 0.53 * offRoad + rough * 0.36 + smooth(0.58, 1.28, rough) * 2 + (y < this.solids.water(x, z) ? 2 : 0)
    }
    this.ready = true
  }
  private nearest(p: XZ) {
    const c = key(p)
    let best = -1,
      d = Infinity
    for (let n = 0; n < 11; n++) {
      for (let j = -n; j <= n; j++)
        for (let i = -n; i <= n; i++) {
          if (Math.max(Math.abs(j), Math.abs(i)) !== n) continue
          const k = c + j * W + i
          if (!this.cost[k]) continue
          const score = gap(point(k), p) + this.cost[k] * 0.1
          if (score < d) {
            best = k
            d = score
          }
        }
      if (best !== -1) break
    }
    return best
  }
  straight(a: XZ, b: XZ) {
    let prev = this.solids.ground(...a)
    const length = gap(a, b),
      count = Math.ceil(length / 0.145)
    for (let i = 1; i <= count; i++) {
      const x = mix(a[0], b[0], i / count),
        z = mix(a[1], b[1], i / count)
      const y = this.solids.ground(x, z)
      if (!this.clear(x, z, y, 0.35) || Math.abs(y - prev) > 0.187) return false
      prev = y
    }
    return true
  }
  path(from: XZ, to: Site | XZ) {
    this.init()
    const dest = typeof to === 'string' ? entrance[to] || locations[to] : to
    const a = this.nearest(from),
      b = this.nearest(dest)
    if (a < 0 || b < 0) return []
    if (a === b) return [from, point(b)]
    this.open.list.length = 0
    this.closed.fill(0)
    this.dist.fill(Infinity)
    this.open.push(a, 0)
    this.dist[a] = 0
    let found = false
    const bx = b % W,
      bz = Math.floor(b / W)
    let limit = 38000
    while (this.open.list.length && limit-- > 0) {
      const k = this.open.pop()
      if (k === b) {
        found = true
        break
      }
      if (this.closed[k]) continue
      this.closed[k] = 1
      for (const delta of [-W, W, 1, -1, -W + 1, -W - 1, W + 1, W - 1]) {
        const i = k + delta
        if (this.closed[i] || !this.cost[i]) continue
        const diag = Math.abs(delta) !== W && Math.abs(delta) !== 1
        if (diag && (!this.cost[k + (delta > 0 ? W : -W)] || !this.cost[i - (delta > 0 ? W : -W)])) continue
        const dy = Math.abs(this.terrain[k] - this.terrain[i])
        if (dy > (diag ? 0.57 : 0.42)) continue
        const g = this.dist[k] + this.cost[i] * (diag ? Math.SQRT2 : 1) + dy * 0.55
        if (this.dist[i] <= g) continue
        this.dist[i] = g
        this.parent[i] = k
        const x = Math.abs((i % W) - bx),
          z = Math.abs(Math.floor(i / W) - bz)
        this.open.push(i, g + Math.max(x, z) + 0.414 * Math.min(x, z))
      }
    }
    if (!found) return []
    const reversed: XZ[] = []
    for (let i = b; i !== a; i = this.parent[i]) reversed.push(point(i))
    const path = [from, ...reversed.reverse()],
      out: XZ[] = [from]
    // 仅裁去能直走的锯齿，保留林间小径的曲率。
    let i = 0
    while (i < path.length - 1) {
      let j = Math.min(i + 10, path.length - 1)
      while (j > i + 1 && !this.straight(path[i], path[j])) j--
      out.push(path[j])
      i = j
    }
    return out
  }
}
