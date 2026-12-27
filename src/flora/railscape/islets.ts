import { Workshop, mix, type Point } from '../../buildings/workshop'
import { rng, TAU } from '../../engine/math'
import { Garden, rgb, v } from '../model'
import { outcrop } from './banks'
import { shoreline } from './surf'
import { sea } from './terrain'
import type { RideWorld } from './world'

const basalt = [0x675b60, 0x6b6669, 0x575258, 0x645561, 0x745a51]
const upper = [0x877369, 0x726867, 0x937566, 0x837677, 0x846e60]
const moss = [0x657344, 0x6e8949, 0x8e9b46, 0x576947, 0x52654d]

/** 海边黑松被常年西风压成偏冠，短枝横伸。模型原点在根脚，树冠朝 +X 生长。 */
function windswept(low: boolean) {
  const b = new Garden(),
    random = rng(68963)
  const bark = rgb(0x5c4235),
    deep = rgb(0x22473a),
    leaf = rgb(0x588340)
  b.bough(
    [
      [0, -1.3, 0, 0.291],
      [-0.173, 1.21, 0.06, 0.237],
      [0.459, 2.4, -0.17, 0.179],
      [1.71, 3.8, 0.12, 0.124],
      [1.84, 4.27, 0.05, 0.033],
    ],
    bark,
    low ? 3 : 5,
    random
  )
  const tips = [
    [1.99, 4.21, 0.1, 1.73],
    [2.86, 3.72, 0.23, 1.26],
    [1.21, 3.47, 1.17, 1.47],
    [-0.77, 2.64, 0.33, 1.74],
    [1.93, 2.37, -0.81, 1.57],
  ]
  for (const [x, y, z, r] of tips) {
    const t = y > 3 ? 1.12 : 0.14
    b.bough(
      [
        [t, y - 1.11, 0, 0.117],
        [x * 0.74, y - 0.38, z * 0.93, 0.091],
        [x, y, z, 0.043],
      ],
      bark,
      3,
      random
    )
    b.crown(v(x, y, z), [r, 0.75, r * 0.79], deep, leaf, random)
    if (!low) b.crown(v(x + 0.63, y - 0.29, z - 0.21), [r * 0.89, 0.64, r * 0.73], deep, leaf, random)
  }
  const geo = b.geometry()
  geo.deleteAttribute('bundle')
  geo.deleteAttribute('breeze')
  return geo
}

/** 海蚀门为一条沿拱线逐节收放的岩柱。洞口保留了真正的透空和厚度。 */
function seaGate(b: Workshop, surf: ReturnType<typeof shoreline>) {
  const x = 851.42,
    z = 104.9
  const n = 15,
    m = 8
  let prev: Point[] = []
  for (let i = 0; i <= n; i++) {
    const t = i / n,
      a = Math.PI * t
    const px = x - 13.13 * Math.cos(a) - 2.94 * Math.sin(a)
    const py = sea - 2.37 + (14.08 + 2.49 * Math.cos(a) + 0.96 * Math.sin(5.62 * a)) * Math.sin(a)
    const pz = z + 1.23 * Math.sin(a * 2.7) + 0.39 * (px - x)
    if (i === 0 || i === n) surf.round(px, pz, 5.1, 3.79, 3.27, i)
    const row: Point[] = []
    for (let j = 0; j < m; j++) {
      const u = (j / m) * TAU
      const r = (5.18 - 2.44 * Math.sin(a) ** 2 + 0.81 * Math.sin(6 * a)) * b.rand(0.78, 1.22)
      row.push([px - r * Math.cos(a) * Math.cos(u), py + r * Math.sin(a) * Math.cos(u), pz + r * 0.794 * Math.sin(u)])
    }
    if (i > 0)
      for (let j = 0; j < m; j++) {
        const k = (j + 1) % m
        const tint =
          i > 3 && i < n - 2 && (j === 0 || k === 0) && b.random() > 0.39
            ? b.pick(moss)
            : b.pick(j < 3 ? upper : basalt)
        b.quad(prev[j], prev[k], row[k], row[j], tint, 0.71, 0.99)
      }
    prev = row
  }
}

// 主崖有几次明显的退台。细条岩层沿坡倾斜，不依赖贴图或法线贴花。
function erosion(b: Workshop, a: Point[], q: Point[], x: number, z: number, low: boolean) {
  const at = (u: number, t: number, d: number): Point => {
    const p = mix(mix(a[2], a[3], u), mix(q[2], q[3], u), t)
    const nx = p[0] - x,
      nz = p[2] - z,
      n = Math.max(1, Math.hypot(nx, nz))
    return [p[0] + (nx * d) / n, p[1], p[2] + (nz * d) / n]
  }
  const crag = b.rand(0.56, 2.38)
  const foot = at(0.06, 0.27, crag * 0.25),
    ridge = at(0.51, 0.42, crag),
    crest = at(0.94, 0.64, crag * 0.64)
  const left = at(0.63, 0.08, 0.23),
    right = at(0.49, 0.89, 0.26)
  b.tri(at(0.01, 0, 0), foot, left, b.pick(basalt), 0.56, 0.63, 0.94)
  b.tri(left, foot, ridge, b.pick(basalt), 0.71, 0.56, 0.98)
  b.tri(ridge, foot, right, b.pick(basalt), 0.88, 0.53, 0.74)
  b.tri(left, ridge, crest, b.pick(upper), 0.61, 0.71, 0.83)
  b.tri(crest, ridge, right, b.pick(basalt), 0.76, 0.81, 0.99)
  b.tri(crest, right, at(1, 1, 0.09), b.pick(upper), 0.89, 0.74, 0.96)
  b.tri(crest, at(1, 1, 0.09), at(1, 0, 0.09), b.pick(moss), 0.74, 0.81, 0.94)
  for (let i = 0; i < (low ? 2 : 6); i++) {
    const u = b.rand(0.08, 0.84),
      t = b.rand(0.09, 0.54),
      v = Math.min(1, t + b.rand(0.14, 0.66)),
      s = b.rand(0.05, 0.16)
    const d = b.rand(0.13, 0.41)
    const color = i % 3 ? b.pick(upper) : b.pick(basalt)
    b.quad(at(u, t, d), at(u + 0.1, v, d), at(u + 0.1 + s, v, d * 0.52), at(u + s, t, d * 0.38), color, 0.64, 0.98)
  }
}

export function buildIslets(w: RideWorld) {
  const b = new Workshop('潮口 · 远礁', 1727)
  const stone = w.copies('海岬 · 碎礁', outcrop(w, false), 315, 144)
  const pine = w.copies('海岬 · 风剪松', windswept(w.low), 337, 154)
  const surf = shoreline(w)
  const sites = [
    [677, 91, 36.4, 22.9],
    [705, 128, 26.8, 16.9],
    [877, 178, 42.7, 30.1],
    [914, 173, 27, 12],
    [931, 96, 26, 13],
    [946, 77, 18, 8],
    [803, -76, 39, 21],
    [701, -131, 72, 31],
  ]
  for (const [x, z, r, h] of sites) {
    const n = w.low ? 17 : 28
    const shape = b.rand(0.1, 6.21)
    const slope = b.rand(-0.139, 0.116)
    const core: Point = [x + r * b.rand(-0.21, 0.07), sea + h * 0.952, z + 0.124 * r]
    const rows: Point[][] = []
    const shore: [number, number][] = []
    for (let j = 0; j < n; j++) {
      const a = (TAU * j) / n
      const q = 0.994 + 0.162 * Math.cos(4 * a + shape) + 0.077 * Math.sin(7 * a + 0.629) + 0.143 * b.random()
      const u = r * Math.cos(a) * q,
        v = r * Math.sin(a) * q * 0.73 + u * slope
      const h1 = h * (0.73 + 0.139 * Math.sin(3 * a + shape) + 0.129 * b.random())
      const notch = 0.737 + b.rand(-0.1, 0.089)
      const row: Point[] = [
        [x + 1.08 * u, sea - 2.13, z + 1.08 * v],
        [x + u, sea + b.rand(0.2, 0.87), z + v],
        [x + 0.931 * u, sea + 1.64 + b.rand(-0.41, 0.63), z + 0.927 * v],
        [x + notch * u, sea + h1 * 0.64, z + notch * v],
        [x + notch * 0.83 * u, sea + h1 * 0.863, z + notch * 0.81 * v],
        [x + notch * 0.71 * u, sea + h1 * 0.947, z + notch * 0.69 * v],
      ]
      rows.push(row)
      shore.push([x + u, z + v])
    }
    for (let i = 0; i < n; i++) {
      const a = rows[i],
        q = rows[(i + 1) % n]
      for (let j = 0; j < 5; j++) {
        const color =
          j === 0 ? 0x36434d : j === 1 || j === 2 ? b.pick(basalt) : j === 3 ? b.pick(upper) : b.pick(moss)
        const light = 0.71 + j * 0.069
        b.quad(a[j], q[j], q[j + 1], a[j + 1], color, light - 0.27, light)
      }
      b.tri(a[5], q[5], core, b.pick(moss), 0.84, 0.93, 1.09)
      erosion(b, a, q, x, z, w.low)
      if (i % 2 !== 0 && b.random() > 0.3) {
        const u = b.rand(0.19, 0.62),
          t = b.rand(0.13, 0.41),
          d = 1 - u - t
        const part = (k: number) => u * a[5][k] + t * q[5][k] + d * core[k]
        const scale = b.rand(0.62, 1.47)
        const base = part(1)
        if (part(2) < 78 && part(0) < 728 && base + 5.23 * scale > 1.3) continue
        pine(part(0), base - 0.246, part(2), b.rand(-0.73, 0.63), scale, scale, scale, b.rand(0.63, 1.18))
      }
      const col = b.rand(0.71, 1.15)
      for (let j = 0; j < (w.low ? 1 : 3); j++) {
        const s = b.rand(0.71, 2.82) * Math.min(1.48, r / 24)
        const u = b.rand(0.034, 0.931)
        const px = a[1][0] * (1 - u) + q[1][0] * u + b.rand(-2.01, 2.01)
        const pz = a[1][2] * (1 - u) + q[1][2] * u + b.rand(-2.01, 2.01)
        const h = s * b.rand(0.81, 1.41)
        stone(px, sea - 0.41, pz, b.rand(0, TAU), s, h, 0.76 * s, col)
        if (j === 0 && s > 2.31) surf.round(px, pz, s, 0.86 * s, 1.46, i + 0.13 * j)
      }
      if (i % 3 === 0) {
        const [u, y, v] = mix(a[2], q[3], 0.38),
          size = b.rand(1.31, 2.43)
        const height = y - sea + size
        stone(u, sea - 0.26, v, b.rand(0, TAU), size * 1.47, height, size, 0.67)
        if (size > 1.91)
          stone(u + 0.71 * size, sea - 0.19, v - 0.21 * size, b.rand(0, TAU), size * 0.87, height * 0.81, size, 0.72)
      }
    }
    surf.band(shore, 3.41, x)
  }
  seaGate(b, surf)
  for (const [x, z, r, h] of [
    [836, 98, 4.87, 8.17],
    [834, 95, 2.83, 6.14],
    [837, 93, 1.93, 2.73],
    [867, 109, 3.27, 5.14],
    [870, 111, 1.94, 3.47],
    [866, 106, 2.87, 1.92],
  ]) {
    stone(x, sea - 0.09, z, 0.31, r, h, r * 0.73, 0.61)
    surf.round(x, z, r, 0.79 * r, 2.81, x)
  }
  surf.finish()
  w.mirror(w.batch(b, 607, 989, 412))
}
