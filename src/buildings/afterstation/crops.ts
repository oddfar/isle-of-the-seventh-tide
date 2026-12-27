import type * as T from 'three'
import { Workshop, type Point, add, ring, tau, pi } from '../workshop'

const leaves = [0xaca641, 0xaa913b, 0xb3903c, 0x93933e, 0xab9b3b]
const grain = [0xf2aa3d, 0xf6b13b, 0xfec955, 0xe29d39, 0xf9bd54]
const straw = [0xca9237, 0xcd8635, 0xe5a344, 0xdf9a37, 0xf8b83e]
const petals = [0xfff0cc, 0xffedcd, 0xe65332, 0xfa6b38, 0xc0a0e3, 0x9284c8]

/**
 * 行走区可贴近麦苗观察。每穗用沿秆弯曲的金色折面和一根麦芒表现，
 * 远处只留互相交错的叶片，数量与碰撞采样互不影响。
 */
export function crop(kind: 'near' | 'far' | 'grass' | 'flower', seed: number, low: boolean) {
  const b = new Workshop('归乡站·麦穗', seed)
  const n = kind === 'near' ? 3 : kind === 'grass' ? 4 : kind === 'far' ? 5 : 2
  for (let i = 0; i < n; i++) {
    const a = 2.416 * i + 0.69
    const base = ring(a, -0.087, b.rand(0.021, kind === 'far' ? 0.396 : 0.155))
    const h = b.rand(0.753, 1.083) * (kind === 'grass' ? 0.539 : kind === 'flower' ? 0.663 : 1)
    const p = (u: number): Point =>
      add(base, [-0.094 * u * u + u * Math.cos(a) * 0.144, u * h, 0.188 * u * Math.sin(a)])
    const offset = (u: number, n: number, s = 0): Point => add(p(u), ring(a + Math.PI * 0.381 + s, 0, n))
    const green = b.pick(leaves)
    if (kind === 'far' || kind === 'grass') {
      const r = kind === 'far' ? b.rand(0.139, 0.202) : 0.061
      b.tri(offset(0, -r), offset(0, r), p(1), kind === 'far' ? b.pick(straw) : green, 0.695, 0.811, 1.326)
      if (kind === 'far' && i === 1 && !low)
        b.tri(offset(0.677, -0.091), offset(0.677, 0.091), p(1.122), 0xfac85b, 0.872, 1.068, 1.526)
      continue
    }
    b.tri(offset(0, -0.018), offset(0, 0.026), p(1.112), green, 0.497, 0.718, 1.256)
    b.tri(p(0.143), offset(0.544, 0.11), offset(0.754, 0.238), green, 0.56, 0.967, 1.251)
    if (kind === 'near') {
      const l = offset(0.922, -0.049),
        r = offset(0.949, 0.056),
        c = p(1.146),
        tone = b.pick(grain)
      b.tri(p(0.722), l, r, tone, 0.816, 1.139, 1.217)
      b.tri(l, c, r, tone, 1.144, 1.434, 1.227)
      if (!low && i % 2 === 0)
        b.tri(offset(1.073, -0.015), offset(1.061, 0.012), offset(1.211, -0.034), 0xffcf6d, 1.15, 1.31, 1.527)
    } else {
      const center = p(1.081)
      const tone = b.pick(petals)
      for (let j = 0; j < 5; j++) {
        const a = (tau * j) / 5
        b.tri(
          center,
          add(center, ring(a - 0.509, 0.056, 0.099)),
          add(center, ring(a + 0.531, 0.066, 0.089)),
          tone,
          0.736,
          1.235,
          1.097
        )
      }
      for (let j = 0; j < 2; j++) {
        const a = j * Math.PI
        b.tri(
          add(center, ring(a, 0.047, -0.044)),
          add(center, ring(a + 1.57, 0.038, 0.045)),
          add(center, ring(a, 0.052, 0.044)),
          0xf7b338
        )
      }
    }
  }
  return (b.finish().root.children[0] as T.Mesh).geometry
}

/** 紧贴土路的实粒麦穗分左右两列排列，芒尖的方向沿弯折后的穗轴延伸。 */
export function ears(low: boolean) {
  const b = new Workshop('归乡站·熟麦', 7644)
  for (const s of [-1, 1]) {
    const h = s > 0 ? 1 : 0.876
    const base: Point = [s * 0.068, -0.046, s * 0.026]
    const bend: Point = [s * 0.104, h * 0.633, 0.034 * s]
    b.tri(
      add(base, [-0.012, 0, 0]),
      add(base, [0.017, 0, 0]),
      add(bend, [0, 0.089, 0]),
      0xb19c3b,
      0.541,
      0.731,
      1.004
    )
    b.tri(
      add(bend, [0.009, -0.136, 0]),
      [s * 0.216, h * 0.596, 0.028 * s],
      [s * 0.276, h * 0.66, 0.011 * s],
      0xb69331
    )
    const p = (u: number): Point =>
      add(bend, [0.071 * u + 0.113 * u * u, 0.414 * h * u - 0.032 * u * u, 0.018 * Math.sin(pi * u)])
    const n = low ? 3 : 5
    for (let i = 0; i < n; i++) {
      const u = i / n,
        t = (i + 1) / n
      const color = grain[i % grain.length]
      const a = p(u),
        c = p(t)
      for (const side of [-1, 1]) {
        const mid = add(p(0.5 * (u + t)), [0.032 * side, 0.003, -0.017 * side])
        const tip = add(c, [0.033 * side, 0.023, -0.026 * side])
        b.tri(a, mid, tip, color, 0.816, 1.128, 1.314)
        b.tri(a, tip, c, color, 0.762, 1.051, 1.144)
        if (i % 2 === 0)
          b.tri(
            tip,
            add(tip, [0.006, 0, 0]),
            add(tip, [0.047 + 0.051 * side, 0.087, -0.011 * side]),
            0xffdb72,
            1.041,
            1.181,
            1.42
          )
      }
    }
  }
  return (b.finish().root.children[0] as T.Mesh).geometry
}
