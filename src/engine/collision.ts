import type { Vector3 } from 'three'
import { clamp, toWorld } from './math'
import { surface, waterLevel } from '../world/terrain'

type Disc = { x: number; z: number; radius: number; base: number; top: number }
type OBB = { x: number; z: number; w: number; d: number; from: number; to: number; yaw?: number }
type Block = {
  x: number
  z: number
  w: number
  d: number
  minY: number
  maxY: number
  sin: number
  cos: number
  radius: number
  cameraOnly: boolean
  enabled: boolean
  source: string
}
type Pose = { x: number; z: number; y: number; yaw: number }
const radius = 0.273
const bodyHeight = 1.58
const cellSize = 5
const key = (x: number, z: number) => Math.floor(x / cellSize) * 2003 + Math.floor(z / cellSize)

/** 墙、树、岩石与相机共用空间索引。碰撞只约束身体，树冠和门楣可独立拦截镜头。 */
export class Collision {
  constructor(
    readonly ground: (x: number, z: number) => number = surface,
    readonly water: (x: number, z: number) => number = waterLevel
  ) {}
  private bins = new Map<number, Block[]>()
  readonly all: Block[] = []
  private add(b: Block) {
    const r = (b.radius || Math.hypot(b.w, b.d)) + 0.6
    for (let i = Math.floor((b.x - r) / cellSize); i <= Math.floor((b.x + r) / cellSize); i++) {
      for (let j = Math.floor((b.z - r) / cellSize); j <= Math.floor((b.z + r) / cellSize); j++) {
        const k = i * 2003 + j
        if (!this.bins.has(k)) this.bins.set(k, [])
        this.bins.get(k)!.push(b)
      }
    }
    this.all.push(b)
    return b
  }
  circle(c: Disc, source = '岩石', cameraOnly = false) {
    return this.add({
      x: c.x,
      z: c.z,
      w: 0,
      d: 0,
      radius: c.radius,
      minY: c.base,
      maxY: c.top,
      sin: 0,
      cos: 1,
      source,
      cameraOnly,
      enabled: true,
    })
  }
  box(block: OBB, source = '木墙', cameraOnly = false) {
    return this.add({
      x: block.x,
      z: block.z,
      w: block.w / 2,
      d: block.d / 2,
      radius: 0,
      minY: block.from,
      maxY: block.to,
      sin: Math.sin(block.yaw || 0),
      cos: Math.cos(block.yaw || 0),
      source,
      cameraOnly,
      enabled: true,
    })
  }
  structure(p: Pose, boxes: OBB[], source: string) {
    for (const box of boxes) {
      const [x, z] = toWorld(box.x, box.z, p.x, p.z, p.yaw)
      this.box({ ...box, x, z, yaw: p.yaw + (box.yaw || 0), from: p.y + box.from, to: p.y + box.to }, source)
    }
  }

  /** 圆柱与定向包围盒做最短平移，接触后沿切线滑动。 */
  resolve(pos: Vector3) {
    for (let pass = 0; pass < 4; ++pass) {
      let moved = false
      const group = this.bins.get(key(pos.x, pos.z))
      if (!group) break
      for (const b of group) {
        if (!b.enabled || b.cameraOnly || pos.y + 0.14 >= b.maxY || pos.y + bodyHeight <= b.minY) continue
        const dx = pos.x - b.x,
          dz = pos.z - b.z
        const u = dx * b.cos - dz * b.sin,
          v = dx * b.sin + dz * b.cos
        const x = u - clamp(u, -b.w, b.w),
          z = v - clamp(v, -b.d, b.d)
        const r = b.radius + radius,
          d2 = x * x + z * z
        if (d2 >= r * r - 0.0000001) continue
        let sx = 0,
          sz = 0
        if (d2 > 0.0000001) {
          const k = r / Math.sqrt(d2) - 1
          sx = x * k
          sz = z * k
        } else if (b.w - Math.abs(u) < b.d - Math.abs(v)) sx = (u >= 0 ? 1 : -1) * (b.w + r) - u
        else sz = (v >= 0 ? 1 : -1) * (b.d + r) - v
        pos.x += sx * b.cos + sz * b.sin
        pos.z += sz * b.cos - sx * b.sin
        moved = true
      }
      if (!moved) break
    }
  }

  /** 防止跳跃时穿过矮点的上表面，以及头顶碰到屋梁后直接跳上屋顶。 */
  platform(x: number, z: number, feet: number) {
    let floor = this.ground(x, z),
      ceiling = Infinity
    const group = this.bins.get(key(x, z))
    if (group)
      for (const b of group) {
        if (!b.enabled || b.cameraOnly) continue
        const dx = x - b.x,
          dz = z - b.z
        const u = Math.max(0, Math.abs(dx * b.cos - dz * b.sin) - b.w)
        const v = Math.max(0, Math.abs(dx * b.sin + dz * b.cos) - b.d)
        if (u * u + v * v > (b.radius + radius - 0.017) ** 2) continue
        if (b.maxY <= feet + 0.155) floor = Math.max(floor, b.maxY)
        else if (b.minY >= feet + bodyHeight - 0.09) ceiling = Math.min(ceiling, b.minY)
      }
    return { floor, ceiling }
  }
  inside(x: number, y: number, z: number, r = 0.15, ignoreDecor = false) {
    const group = this.bins.get(key(x, z))
    if (group)
      for (const b of group) {
        if (!b.enabled || y < b.minY - r || y > b.maxY + r || (ignoreDecor && (b.cameraOnly || b.source === '人物')))
          continue
        const dx = x - b.x,
          dz = z - b.z
        const a = Math.max(0, Math.abs(dx * b.cos - dz * b.sin) - b.w)
        const c = Math.max(0, Math.abs(dx * b.sin + dz * b.cos) - b.d)
        if (a * a + c * c < (r + b.radius) ** 2) return true
      }
    return false
  }
  /** 连续检测相机摇臂，近裁面周围留安全球。 */
  cameraLimit(from: Vector3, to: Vector3, ignorePeople = false) {
    const dx = to.x - from.x,
      dy = to.y - from.y,
      dz = to.z - from.z
    const n = Math.max(1, Math.ceil(Math.hypot(dx, dy, dz) / 0.064))
    for (let i = 1; i <= n; ++i) {
      const t = i / n,
        x = from.x + dx * t,
        y = from.y + dy * t,
        z = from.z + dz * t
      if (y < Math.max(this.ground(x, z), this.water(x, z)) + 0.19 || this.inside(x, y, z, 0.135, ignorePeople))
        return Math.max(0.02, (i - 1) / n)
    }
    return 1
  }
  visible(from: Vector3, to: Vector3) {
    const dx = to.x - from.x,
      dy = to.y - from.y,
      dz = to.z - from.z
    const n = Math.max(1, Math.ceil(Math.hypot(dx, dy, dz) / 0.14))
    for (let i = 1; i < n - 1; i++) {
      const t = i / n,
        x = from.x + dx * t,
        y = from.y + dy * t,
        z = from.z + dz * t
      if (y < this.ground(x, z) - 0.06 || this.inside(x, y, z, 0.038, true)) return false
    }
    return true
  }
}
