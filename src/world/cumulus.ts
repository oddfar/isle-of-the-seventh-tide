import * as T from 'three'
import { clamp, mix, rng, smooth } from '../engine/math'

type Plume = [number, number, number, number, number, number]
type CloudPoint = { x: number; y: number; z: number; light: number }
const links = [
  [0, 1],
  [2, 3],
  [4, 5],
  [6, 7],
  [0, 2],
  [1, 3],
  [4, 6],
  [5, 7],
  [0, 4],
  [1, 5],
  [2, 6],
  [3, 7],
] as const

/** 多片积云共用一个等值面。每个穿过云边界的格子只留一个顶点，团与团的接缝也能受光。 */
export function cumulus() {
  const pos: number[] = [],
    tint: number[] = [],
    rand = rng(7311)
  const day = new T.Color(),
    blue = new T.Color('#80a9e3'),
    glow = new T.Color('#fffeff'),
    sky = new T.Color('#c1dcfd')
  function bank(theta: number, base: number, distance: number, h: number, w: number, seed: number) {
    const billows: Plume[] = []
    const puff = (x: number, y: number, z: number, r: number, deep: number, vert: number) =>
      billows.push([x, y, z, 1 / (r * r), 1 / (vert * vert), 1 / (deep * deep)])
    // 远处的积云底面平齐，向上生长的云塔却很不对称。
    const size = 0.16 * h
    for (let i = 0; i < 14; i++) {
      const along = (i / 6.5 - 1) * w + (rand() - 0.5) * size
      const k = 0.74 + 0.69 * rand(),
        wind = 0.75 - (0.41 * Math.abs(along)) / w
      const rr = 0.25 * h * wind * k
      puff(along, rr * 0.51, rand() * h * 0.18, rr + w * 0.135, rr * 1.14, rr)
    }
    const offset = (rand() - 0.56) * 0.7 * w
    for (let i = 0; i < 9; i++) {
      const f = (i / 8) * 2 - 1
      const along = f * w * 0.86
      const k = Math.max(0.07, 1 - Math.abs(along - offset) / w) * (0.56 + 0.51 * rand())
      const d = (0.12 + 0.32 * k) * h
      puff(along, 0.08 * h + d * 0.68, -1 + rand() * 2, d * 1.22 + w * 0.042, d * 0.92, d)
      if (Math.abs(along - offset) < 0.55 * w) {
        const y = (0.22 + 0.26 * k + 0.12 * rand()) * h,
          rr = d * (0.62 + rand() * 0.41)
        puff(along - h * 0.076, y, -d * 0.22, rr * 1.12, rr, rr)
        for (let j = 0; j < 3; j++) {
          const r = (0.14 + 0.4 * rand()) * d,
            a = rand() * Math.PI
          puff(
            along - 0.07 * h + Math.cos(a) * rr * 0.93,
            y + Math.sin(a) * rr * 0.87,
            rr * (0.13 + rand() * 0.5),
            r,
            r * 0.87,
            r
          )
        }
      }
      if (i % 3 === seed % 3) {
        const rr = (0.14 + 0.08 * rand()) * h
        puff(along, 0.2 * h, rr * 1.4, rr * 1.52, rr, rr * 0.84)
      }
    }
    const step = h * 0.087
    const width = Math.ceil((2.32 * w + 2.28 * h) / step) + 3,
      rows = 26,
      depth = 25
    const x0 = -width * step * 0.5,
      y0 = -step * 4,
      z0 = -step * 12
    const slice = width * rows,
      count = slice * depth
    const density = new Float32Array(count).fill(-1)
    // 只访问每一团云自己的空间范围。轻微圆滑的并集保留了自然凹折。
    for (const [x, y, z, ix, iy, iz] of billows) {
      const lo = (v: number, inv: number, start: number) =>
        Math.max(0, Math.floor((v - 1.3 / Math.sqrt(inv) - start) / step))
      const hi = (v: number, inv: number, start: number, n: number) =>
        Math.min(n, Math.ceil((v + 1.3 / Math.sqrt(inv) - start) / step) + 1)
      const ax = lo(x, ix, x0),
        bx = hi(x, ix, x0, width),
        ay = lo(y, iy, y0),
        by = hi(y, iy, y0, rows),
        az = lo(z, iz, z0),
        bz = hi(z, iz, z0, depth)
      for (let k = az; k < bz; k++)
        for (let j = ay; j < by; j++) {
          const d = 1 - iz * (k * step + z0 - z) ** 2 - iy * (j * step + y0 - y) ** 2
          if (d < -0.34) continue
          const base = k * slice + j * width
          for (let i = ax; i < bx; i++) {
            const v = d - ix * (i * step + x0 - x) ** 2
            const a = density[base + i]
            const u = Math.max(0, 0.27 - Math.abs(a - v))
            density[base + i] = Math.max(a, v) + u * u * 0.92
          }
        }
    }
    const lookup: (CloudPoint | undefined)[] = new Array(count)
    const stride = [0, 1, width, width + 1, slice, slice + 1, slice + width, slice + width + 1]
    const st = Math.sin(theta),
      ct = Math.cos(theta)
    const add = (a: CloudPoint, b: CloudPoint, c: CloudPoint) => {
      const avg = (a.light + b.light + c.light) / 3
      for (const p of [a, b, c]) {
        pos.push(st * (distance - p.z) + ct * p.x, p.y + base, -ct * (distance - p.z) + st * p.x)
        const diffuse = clamp(mix(avg, p.light, 0.47) + 0.019 * (rand() - 0.5))
        day
          .copy(blue)
          .lerp(glow, smooth(0.11, 0.88, diffuse))
          .lerp(sky, smooth(0.31, 0.01, p.y / h) * 0.5)
        tint.push(day.r, day.g, day.b)
      }
    }
    for (let k = 0; k < depth - 1; k++)
      for (let j = 0; j < rows - 1; j++)
        for (let i = 0; i < width - 1; i++) {
          const a = i + j * width + k * slice
          let code = 0
          for (let n = 0; n < 8; n++) if (density[a + stride[n]] >= 0) code |= 1 << n
          if (code === 0 || code === 255) continue
          let u = 0,
            v = 0,
            w = 0,
            n = 0
          for (const [a0, b0] of links) {
            if (((code >> a0) ^ (code >> b0)) % 2 === 0) continue
            const d0 = density[a + stride[a0]],
              d1 = density[a + stride[b0]]
            const t = d0 / (d0 - d1)
            n++
            u += mix(a0 & 1, b0 & 1, t)
            v += mix((a0 >> 1) & 1, (b0 >> 1) & 1, t)
            w += mix(a0 >> 2, b0 >> 2, t)
          }
          if (!n) continue
          const x = x0 + (i + u / n) * step,
            y = y0 + (j + v / n) * step,
            z = z0 + (k + w / n) * step
          let dx = 0,
            dy = 0,
            dz = 0
          for (let q = 0; q < 8; q++) {
            const val = density[a + stride[q]]
            dx += q & 1 ? -val : val
            dy += q & 2 ? -val : val
            dz += q & 4 ? -val : val
          }
          const skyward = (dy * 0.77 - dx * 0.48 + 0.21 * dz) / (Math.hypot(dx, dy, dz) || 1)
          const light = 0.246 + skyward * 0.49 + 0.325 * smooth(0.13, 0.74, y / h) + 0.06 * (rand() - 0.5)
          const corner = {
            x,
            y: y < 0.11 * h ? mix(0.09 * h, y, 0.73) + Math.sin(x * 0.31) * 0.009 * h : y,
            z,
            light,
          }
          lookup[a] = corner
          for (let q = 0; q < 3; q++) {
            if (((code >> 0) ^ (code >> (1 << q))) % 2 === 0) continue
            const l = q === 0 ? width : q === 1 ? slice : 1,
              r = q === 0 ? slice : q === 1 ? 1 : width
            const left = lookup[a - l],
              front = lookup[a - r],
              opposite = lookup[a - l - r]
            if (!left || !front || !opposite) continue
            add(corner, left, opposite)
            add(corner, opposite, front)
          }
        }
  }
  let seed = 0
  for (const [t, y, d, r, w] of [
    [-0.267, 5.1, 220, 51, 43],
    [-0.96, 9, 231, 20, 37],
    [-1.42, 5, 240, 41, 60],
    [0.36, 9, 205, 19, 44],
    [-0.016, 6.4, 253, 16, 29],
    [-0.645, 8.5, 263, 18, 29],
    [0.91, 8, 232, 37, 48],
    [1.56, 6, 236, 48, 61],
    [2.25, 8, 224, 31, 53],
    [2.82, 5, 215, 42, 61],
    [-2.8, 11, 220, 32, 49],
    [-2.08, 8, 216, 30, 58],
  ])
    bank(t, y, d, r, w, seed++)
  const geom = new T.BufferGeometry()
  geom.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geom.setAttribute('color', new T.Float32BufferAttribute(tint, 3))
  const veil = new T.Mesh(geom, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, fog: false }))
  veil.name = '海上的积云塔'
  return veil
}
