import * as T from 'three'
import { mix, rng, TAU } from '../engine/math'

export type P3 = [number, number, number]
export type Tint = string | number | T.Color
export const plus = (a: P3, b: P3): P3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
export const diff = (a: P3, b: P3): P3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
export const mul = (a: P3, k: number): P3 => [a[0] * k, a[1] * k, a[2] * k]
export const lerp3 = (a: P3, b: P3, t: number): P3 => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]
export const normalize = (a: P3) => mul(a, 1 / (Math.hypot(...a) || 1))
export const cross = (a: P3, b: P3): P3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
]
export const color = (a: Tint, k = 1) => new T.Color(a).multiplyScalar(k)

/** 轻量的静态彩色几何批次。所有三角形共享一次绘制，保留硬边与逐顶点颜色。 */
export class Carving {
  pos: number[] = []
  rgb: number[] = []
  private tinted = new T.Color()
  private point(p: P3, c: Tint) {
    this.pos.push(p[0], p[1], p[2])
    const col = typeof c === 'object' ? c : this.tinted.set(c)
    this.rgb.push(col.r, col.g, col.b)
  }
  tri(a: P3, b: P3, c: P3, col: Tint, bCol = col, cCol = col) {
    this.point(a, col)
    this.point(b, bCol)
    this.point(c, cCol)
  }
  quad(a: P3, b: P3, c: P3, d: P3, col: Tint, top = col) {
    this.tri(a, b, d, col, col, top)
    this.tri(b, c, d, col, top, top)
  }
  /** 绕轴构造多边形棱柱，可用于桩、绳结、枝干和锥体。 */
  rod(a: P3, b: P3, ra: number, rb: number, col: Tint, n = 7, caps = true, top = col) {
    const dir = normalize(diff(b, a))
    const u = normalize(cross(dir, Math.abs(dir[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]))
    const v = cross(dir, u)
    let p0 = plus(a, mul(u, ra)),
      q0 = plus(b, mul(u, rb))
    for (let i = 1; i <= n; ++i) {
      const t = (TAU * i) / n
      const ray = plus(mul(u, Math.cos(t)), mul(v, Math.sin(t)))
      const p1 = plus(a, mul(ray, ra)),
        q1 = plus(b, mul(ray, rb))
      this.quad(p0, p1, q1, q0, col, top)
      if (caps) {
        this.tri(p1, p0, a, col)
        this.tri(q0, q1, b, top)
      }
      p0 = p1
      q0 = q1
    }
  }
  rope(a: P3, b: P3, sag: number, r: number, col: Tint, steps = 9, n = 5) {
    let prev = a
    for (let i = 1; i <= steps; i++) {
      const p = lerp3(a, b, i / steps)
      p[1] -= sag * Math.sin((Math.PI * i) / steps)
      this.rod(prev, p, r, r, col, n, false)
      prev = p
    }
  }
  /** 尺寸为整长，偏转角依次绕本地 X、Z、世界 Y。 */
  block(center: P3, size: P3, col: Tint, yaw = 0, roll = 0, pitch = 0) {
    const c = Math.cos(yaw),
      s = Math.sin(yaw),
      r = Math.cos(roll),
      h = Math.sin(roll)
    const p = Math.cos(pitch),
      q = Math.sin(pitch)
    const points: P3[] = []
    for (let k = 0; k < 8; ++k) {
      const x = size[0] * (k & 1 ? 0.5 : -0.5),
        y = size[1] * (k & 2 ? 0.5 : -0.5),
        z = size[2] * (k & 4 ? 0.5 : -0.5)
      const ly = y * p - z * q,
        lz = z * p + y * q
      const X = x * r - ly * h,
        Y = ly * r + x * h
      points.push(plus(center, [X * c + lz * s, Y, lz * c - X * s]))
    }
    for (const [a, b, c, d] of [
      [0, 2, 3, 1],
      [4, 5, 7, 6],
      [1, 3, 7, 5],
      [0, 4, 6, 2],
      [0, 1, 5, 4],
      [2, 6, 7, 3],
    ]) {
      this.quad(points[a], points[b], points[c], points[d], col)
    }
  }
  /** 不规则风化石或柔和圆面。半轴决定尺寸，偏心和斜率由种子固定。 */
  gem(p: P3, r: P3, col: Tint, seed = 1, rough = 0.16, sides = 8, rings = 4, bottom = 0.76) {
    const random = rng(seed | 0)
    const start = random() * TAU
    let row: P3[] = [],
      prev = color(col, bottom)
    for (let i = 0; i <= rings; i++) {
      const a = (i * Math.PI) / rings,
        b = -Math.cos(a),
        w = Math.sin(a)
      const next: P3[] = []
      const shade = color(col, mix(bottom, 1.05, (b + 1) * 0.5))
      for (let j = 0; j < sides; j++) {
        const t = ((j + (i % 2) * 0.38) * TAU) / sides + start
        const scale = w * (1 + rough * (random() * 2 - 1))
        next.push(
          plus(p, [Math.cos(t) * r[0] * scale, r[1] * (b + w * (random() - 0.5) * rough), Math.sin(t) * r[2] * scale])
        )
      }
      if (i)
        for (let j = 0; j < sides; j++) {
          const k = (j + 1) % sides
          if (i > 1) this.tri(row[k], row[j], next[j], prev, prev, shade)
          if (i < rings) this.tri(row[k], next[j], next[k], prev, shade, shade)
        }
      row = next
      prev = shade
    }
  }
  geom() {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(this.pos, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(this.rgb, 3))
    g.computeVertexNormals()
    g.computeBoundingSphere()
    return g
  }
  mesh(shadow = true, receive = true, material?: T.Material) {
    const object = new T.Mesh(
      this.geom(),
      material ?? new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
    )
    object.castShadow = shadow
    object.receiveShadow = receive
    return object
  }
}
