import { angle, clamp, damp, gap, mix, toLocal, toWorld, type XZ } from '../engine/math'
import { PIER, PIER_YAW } from '../world/atlas'
import { coastDistance, height } from '../world/terrain'

export const harbor: XZ = [92.88, 3.8]
export const berth: XZ = [89.85, 3.8]
export const gate: XZ = [-49.5, -97]
export const gateYaw = 0.49
export const channel = (u: number, v: number) => toWorld(u, v, gate[0], gate[1], gateYaw)
export const archStones: [number, number, number, number][] = [
  [-34, -2, 12, 22],
  [-25, 3, 7.8, 24.3],
  [-20, 1, 6.6, 21],
  [-16, 4, 5.1, 14],
  [-14, 6, 3.88, 12],
  [-10.1, 2.1, 2.11, 9.7],
  [13.2, 4.46, 4.1, 10.8],
  [17.71, 2.43, 5.67, 8.43],
  [22.63, 6, 4.4, 5.6],
  [-20, 11, 5.82, 5.85],
  [-17, 13, 3.81, 3.51],
  [-5, 26, 1.46, 2.1],
  [12, 21, 2.86, 2.35],
  [-7.23, -11.2, 2.38, 3.98],
]
export const signals = [
  {
    id: 'east',
    name: '东灯 · 小药箱',
    at: [107, -20],
    line: '我姓白，船上唯一的大夫。那天全船三十七个人，没有一个病人。',
    echo: '一个人留下了退烧药，没留下名字。',
    relic: '药箱',
  },
  {
    id: 'north',
    name: '北灯 · 摇篮曲',
    at: [48, -84],
    line: '小满不肯睡。她娘把项链掰开，说两条鱼游到一起就到家了。',
    echo: '听筒里的哼唱停了。一枚铜扣还悬在舷边。',
    relic: '铜扣',
  },
  {
    id: 'south',
    name: '南灯 · 破渔网',
    at: [24, 68],
    line: '我叫周木生。那张网拉上来三十六个人。最后一个，是我自己。',
    echo: '湿透的渔线向着鱼市收紧，又慢慢松开。',
    relic: '渔网',
  },
  {
    id: 'west',
    name: '西灯 · 乘船簿',
    at: [-37, -16],
    line: '第卅七人已点清。另有一位系红发带的姑娘，自愿留在岸上。',
    echo: '最后一个名字底下有个指印。它恰好和你的拇指一样大。',
    relic: '船簿',
  },
] as const
export type Signal = (typeof signals)[number]
export const seaward = [
  { id: 'south', at: signals[2].at },
  { id: 'west', at: signals[3].at },
  { id: 'east', at: signals[0].at },
  { id: 'north', at: signals[1].at },
] as const
export type SailingData = { x: number; z: number; yaw: number; seconds: number }
export function launch(): SailingData {
  return { x: harbor[0], z: harbor[1], yaw: 0.48, seconds: 0 }
}
export const seaToken = (id: string) => 'sea-' + id
export const isLit = (once: string[], id: string) => once.includes(seaToken(id))
export const signalCount = (once: string[]) => signals.filter((b) => isLit(once, b.id)).length
export const allLights = (once: string[]) => signalCount(once) === signals.length
export function nextLight(p: XZ, once: string[]) {
  const available = signals.filter((b) => !isLit(once, b.id))
  available.sort((a, b) => gap(p, a.at) - gap(p, b.at))
  return available[0]
}

/** 夜航范围在远礁环内。天门崖伸出礁环，单独留一条南北都可通行的深水航道。 */
export function distanceToLimit(x: number, z: number) {
  const outer = Math.hypot((x - 36) * 1.02, z + 7)
  const approach = Math.hypot((x - gate[0]) * 0.94, z - gate[1])
  return Math.max(108 - outer, 37 - approach)
}
export function clearSea(x: number, z: number, pad = 0.96) {
  if (distanceToLimit(x, z) < pad) return false
  if (height(x, z) > -0.48 || coastDistance(x, z) > -1.48 - pad) return false
  if (x < -2 && x > -22 && z < -8 && z > -24) {
    const [u, v] = toLocal(x, z, PIER[0], PIER[1], PIER_YAW)
    if (u < pad && u > -11 - pad && v > -1.2 - pad && v < 3.51 + pad) return false
  }
  if (x > 81 && x < 89.03 + pad && Math.abs(z - 3.8) < 1.17 + pad) return false
  if (x < 2 && z < -52) {
    const [u, v] = toLocal(x, z, gate[0], gate[1], gateYaw)
    if (Math.abs(v) < 6.13 + pad && Math.abs(u) > 6.89 - pad && u > -24 - pad && u < 21.52 + pad) return false
    for (const [a, b, r] of archStones) if ((a - u) ** 2 + (b - v) ** 2 < (r * 1.17 + 0.32 + pad) ** 2) return false
  }
  return true
}
export function keel(x: number, z: number, yaw: number) {
  if (!clearSea(x, z, 1.18)) return false
  const dx = Math.sin(yaw) * 1.82,
    dz = -Math.cos(yaw) * 1.82
  return clearSea(x + dx, z + dz, 0.76) && clearSea(x - dx, z - dz, 0.76)
}

const width = 126,
  unit = 2,
  x0 = -78,
  z0 = -136
const pixel = (p: XZ) =>
  clamp(Math.round((p[0] - x0) / unit), 0, width - 1) + width * clamp(Math.round((p[1] - z0) / unit), 0, width - 1)
const at = (i: number): XZ => [(i % width) * unit + x0, Math.floor(i / width) * unit + z0]
let chart: Uint8Array | undefined
function depths() {
  if (chart) return chart
  const data = new Uint8Array(width * width)
  for (let i = 0; i < data.length; i++) {
    const [x, z] = at(i)
    data[i] = clearSea(x, z, 3.14) ? 1 : 0
  }
  chart = data
  return data
}
function nearest(p: XZ, grid: Uint8Array) {
  const base = pixel(p)
  if (grid[base]) return base
  let best = -1,
    dist = 1000
  for (let j = -4; j <= 4; j++)
    for (let i = -4; i <= 4; i++) {
      const k = base + j * width + i
      if (grid[k] && gap(at(k), p) < dist) {
        best = k
        dist = gap(at(k), p)
      }
    }
  return best
}
function straight(a: XZ, b: XZ, pad = 3.12) {
  const steps = Math.ceil(gap(a, b) / 0.9)
  for (let i = 1; i < steps; i++) {
    if (!clearSea(mix(a[0], b[0], i / steps), mix(a[1], b[1], i / steps), pad)) return false
  }
  return true
}

/** 航线刻意绕开浅滩。可随时离开引导，自己掌舵。 */
export function plot(p: XZ, dest: XZ): XZ[] {
  if (gap(p, dest) < 6 || straight(p, dest)) return [p, dest]
  const grid = depths(),
    a = nearest(p, grid),
    b = nearest(dest, grid)
  if (a < 0 || b < 0) return [p, dest]
  const queue = new Int32Array(grid.length),
    came = new Int32Array(grid.length)
  let tail = 1
  queue[0] = a
  came[a] = -1
  for (let h = 0; h < tail; h++) {
    const i = queue[h]
    if (i === b) break
    for (const delta of [1, -1, width, -width, width - 1, width + 1, -width + 1, -width - 1]) {
      const k = i + delta
      if (!grid[k] || came[k] || Math.abs((i % width) - (k % width)) > 1) continue
      if (Math.abs(delta) > 1 && Math.abs(delta) !== width) {
        const d = delta < 0 ? -width : width
        if (!grid[i + d] || !grid[k - d]) continue
      }
      came[k] = i
      queue[tail++] = k
    }
  }
  if (!came[b]) return [p, dest]
  const back: XZ[] = []
  for (let i = b; i !== a; i = came[i]) back.push(at(i))
  const rough = [p, at(a), ...back.reverse(), dest]
  const out = [p]
  let pos = 0
  while (pos < rough.length - 1) {
    let n = rough.length - 1
    while (n > pos + 1 && !straight(rough[pos], rough[n])) n--
    out.push(rough[n])
    pos = n
  }
  return out
}

export type HelmInput = { sail: number; helm: number; fast: boolean; brake: boolean; align?: number }
export class Helm {
  speed = 0
  turn = 0
  hits = 0
  lastHit = -10
  wake = 0
  warning = ''
  constructor(public state: SailingData) {}
  get position(): XZ {
    return [this.state.x, this.state.z]
  }
  update(dt: number, input: HelmInput) {
    const n = Math.max(1, Math.ceil(dt * 72))
    for (let i = 0; i < n; i++) this.step(Math.min(0.112, dt) / n, input)
    if (this.state.seconds - this.lastHit > 0.74) this.warning = ''
  }
  private step(dt: number, { sail, helm, fast, brake, align }: HelmInput) {
    const p = this.state
    p.seconds += dt
    const desired = clamp(sail, -1, 1) * (sail >= 0 ? (fast ? 11.2 : 7.08) : 3.87)
    this.speed = damp(
      this.speed,
      brake ? 0 : desired,
      brake ? 6.7 : Math.abs(desired) < Math.abs(this.speed) ? 2.44 : 1.55,
      dt
    )
    const target =
      align != null && Math.abs(helm) < 0.14
        ? clamp(angle(align - p.yaw) * 1.92, -1.41, 1.41)
        : clamp(helm, -1, 1) * 1.21
    this.turn = damp(this.turn, target, 5.33, dt)
    const heading = angle(p.yaw + this.turn * dt)
    if (keel(p.x, p.z, heading)) p.yaw = heading
    else this.turn *= 0.12
    const dx = Math.sin(p.yaw) * this.speed * dt,
      dz = -Math.cos(p.yaw) * this.speed * dt
    if (keel(p.x + dx, p.z + dz, p.yaw)) {
      p.x += dx
      p.z += dz
      this.wake += Math.abs(this.speed) * dt
      return
    }
    const slideX = keel(p.x + dx, p.z, p.yaw),
      slideZ = keel(p.x, p.z + dz, p.yaw)
    if (slideX && Math.abs(dx) > 0.006) p.x += dx
    else if (slideZ && Math.abs(dz) > 0.006) p.z += dz
    if (this.state.seconds - this.lastHit > 0.75 && Math.abs(this.speed) > 1.55) this.hits++
    this.speed *= this.speed > 0 ? -0.19 : -0.1
    this.lastHit = p.seconds
    this.warning = distanceToLimit(p.x, p.z) < 4 ? '远礁外是回不来的水。请掉头。' : '前方水浅，按住 S 倒船，再转舵。'
  }
}
