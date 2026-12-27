import * as T from 'three'
import { cubic, pigment } from '../../actors/shape'
import { mix, rng, smooth, TAU } from '../../engine/math'
import { HartSkin, palette as c } from './skin'
import { barrel, nape } from './coat'

/** 从胸尖放样到臀端。背部保留肩胛、腰凹和髋骨三道起伏，腹线向后上收。 */
const torso = [
  [-62.9, 75.61, 0, 0],
  [-61.4, 75.54, 6.1, 6.49],
  [-57.3, 77.33, 11.4, 12.41],
  [-51.4, 78.61, 15.2, 17.92],
  [-41.5, 79.7, 17.42, 21.5],
  [-32.4, 79.49, 18.4, 22.94],
  [-24, 79.28, 18.15, 21.93],
  [-11.3, 78.66, 18.28, 20.72],
  [2.5, 78.82, 18.04, 19.3],
  [13.7, 80.02, 16.79, 18.1],
  [22.8, 81.79, 15.73, 17.37],
  [30.4, 82.58, 15.14, 17.86],
  [39.51, 82.84, 16.61, 18.89],
  [48.52, 82.2, 16.84, 18.28],
  [55.2, 81.99, 13.98, 15.87],
  [60.77, 82.44, 10.36, 12.68],
  [63.71, 82.7, 5.51, 7.77],
  [64.62, 82.8, 0, 0],
]
function station(z: number) {
  let lo = 0,
    hi = 1
  for (let i = 0; i < 15; i++) {
    const u = (lo + hi) * 0.5
    if (cubic(torso, u, 0) < z) lo = u
    else hi = u
  }
  return (lo + hi) * 0.5
}
function surface(out: T.Vector3, t: number, a: number, offset: number) {
  const up = Math.cos(a),
    side = Math.sin(a)
  const rx = cubic(torso, t, 2),
    ry = cubic(torso, t, 3)
  out.set(side * (rx * (1 - 0.056 * up) + offset), cubic(torso, t, 1) + up * (ry + offset), cubic(torso, t, 0))
}

/** 每一枚斑点重新取样背腹横截面，带少许花瓣形的边缘起伏。 */
function stars(skin: HartSkin, base: T.Bone) {
  const rand = rng(731607)
  const p = new T.Vector3()
  for (let side = -1; side <= 1; side += 2) {
    const spot = (z: number, theta: number, r: number, stretch: number, flower = false) => {
      if (z < -23 && theta < 1.11) return
      const t = station(z),
        angle = side * theta
      const ry = cubic(torso, t, 3),
        width = cubic(torso, t, 2)
      const normal = Math.hypot(ry * Math.sin(theta), width * Math.cos(theta))
      const turns = flower ? 15 : skin.low ? 6 : 9
      const start = rand() * TAU
      skin.part(
        base,
        (b) => {
          const mid = b.count
          surface(p, t, angle, 0.197)
          b.v(p.x, p.y, p.z, c.winter, 1.08)
          for (let i = 0; i < turns; i++) {
            const a = (TAU * i) / turns,
              q = flower ? 1 + 0.147 * Math.sin(a * 5 + start) : 0.94 + 0.08 * rand()
            const lat = angle + (side * Math.sin(a) * r * q) / normal
            const depth = z + Math.cos(a) * r * q * stretch
            surface(p, station(depth), lat, 0.151)
            b.v(p.x, p.y, p.z, i % 3 === 0 ? c.buff : c.cream, 0.982)
          }
          for (let i = 0; i < turns; ++i) b.face(mid, mid + 1 + i, mid + 1 + ((i + 1) % turns), side < 0)
        },
        flower ? 0.88 : 0.51 + 0.29 * rand()
      )
    }
    for (let j = 0; j < 4; j++) {
      const n = [14, 12, 10, 7][j]
      for (let k = 0; k < n; k++) {
        const u = (k + 0.53 * rand()) / n
        const z = mix([-41, -43, -34, -23][j], [54, 53, 47, 38][j], u)
        const a = [0.56, 0.87, 1.23, 1.61][j] + 0.086 * Math.sin(u * TAU + j * 0.72) + (rand() - 0.5) * 0.136
        if (Math.abs(z + 7) < 8.7 && a > 0.78 && a < 1.53) continue
        if ((z > 20 || z < -26) && a > 1.24) continue
        spot(z, a, 0.71 + rand() * (j === 0 ? 0.73 : 1.04), 1.04 + rand() * 0.32)
      }
    }
    // 肩后的六瓣梅花，是尾随时从另一个方向也能辨认的毛色记号。
    spot(-7.23, 1.156, 1.71, 1.04, true)
    for (let j = 0; j < 6; j++) {
      const a = (j * TAU) / 6 + 0.19
      spot(-7.23 + 4.4 * Math.cos(a), 1.156 + 0.214 * Math.sin(a), 1.03 + 0.23 * rand(), 1.08, true)
    }
    for (let j = 0; j < 13; j++)
      spot(-37 + (87 * (j + 0.41 * rand())) / 13, 0.223 + 0.038 * rand(), 0.43 + rand() * 0.54, 1.37)
  }
}

export function buildBody(skin: HartSkin, base: T.Bone, chest: T.Bone, back: T.Bone, hip: T.Bone) {
  const first = skin.shape.count
  skin.part(base, (b) => {
    const tint = new T.Color(),
      p = new T.Vector3()
    barrel(skin, (u, t) => {
      const a = TAU * u,
        h = Math.cos(a)
      surface(p, t, a, 0)
      const stripe = smooth(0.952, 0.998, h) * (0.76 + 0.14 * Math.sin(t * 21))
      const belly = smooth(-0.37, -0.79, h + 0.025 * Math.cos(p.z * 0.35))
      const curve = p.z - 2.87 * h - 2.7 * Math.sin(a) ** 2
      const rump = smooth(54.5, 60.9, curve)
      const edge = smooth(47.6, 57.39, curve)
      const throat = smooth(-42, -58, p.z) * smooth(1.84, 0.49, h)
      tint.copy(pigment(c.honey)).lerp(pigment(c.coat), smooth(-0.41, 0.4, h))
      tint.lerp(pigment(c.russet), smooth(0.39, 0.91, h) * 0.81).lerp(pigment(c.coffee), stripe)
      tint.lerp(pigment(c.coffee), edge * 0.61).lerp(pigment(c.cream), Math.max(belly, rump, throat))
      b.v(p.x, p.y, p.z, tint, 0.924 + 0.052 * Math.sin(7.81 * t) + 0.06 * h)
    })
  })
  stars(skin, base)
  skin.seam(first, (_x, _y, z) => (z < 0 ? [chest, back, smooth(-39, -1, z)] : [back, hip, smooth(-1, 43, z)]))
  const tail = skin.bone(hip, '白尾', 0, 8.14, 17.8)
  skin.part(tail, (b) => {
    b.grid(
      skin.low ? 10 : 17,
      14,
      (u, t) => {
        const a = TAU * u,
          w = Math.sin(t * Math.PI) ** 0.64
        const x = Math.sin(a) * w * 4.68,
          y = Math.cos(a) * w * 3.86 - 5.58 * t * t
        const z = 16.78 * t
        const light = Math.cos(a) > 0.28 && t < 0.84
        b.v(x, y, z, light ? c.russet : c.winter, 0.81 + 0.19 * w)
      },
      true,
      true
    )
    for (let i = 0; i < 5; i++) {
      const x = i - 2
      b.stroke(
        c.cream,
        [
          [x * 1.29, -3.39, 8, 1.37, 1.64],
          [x * 1.14, -5.24, 13.68, 1.02, 1.23],
          [x * 0.79, -6.41, 18.71 - 0.88 * Math.abs(x), 0.019, 0.03],
        ],
        [1, 0, 0],
        5,
        2
      )
    }
  })
  return tail
}

/** 鬐甲下方另设一条斜向的颈根，让低头和仰望时的肩线都能藏在体表内。 */
export function buildNeck(skin: HartSkin, chest: T.Bone, lower: T.Bone, upper: T.Bone) {
  const first = skin.shape.count
  const rows = [
    [17.11, 11.46, 14.04, 0],
    [22.34, 10.74, 13.37, -0.21],
    [29.24, 9.41, 12.14, -0.27],
    [37.3, 8.36, 10.51, -0.47],
    [47.1, 7.44, 9.16, -0.52],
    [52.76, 7.19, 8.76, -0.63],
    [57.56, 6.94, 8.64, -0.77],
    [61.1, 5.8, 6.39, -0.96],
    [63.8, 0.04, 0.06, -1.27],
  ]
  const count = skin.low ? 20 : 32
  skin.part(lower, (b) => {
    const color = new T.Color()
    b.grid(count, skin.low ? 18 : 28, (u, t) => {
      const a = TAU * u,
        h = Math.cos(a)
      const y = cubic(rows, t, 0)
      const bib = smooth(-0.32, -0.79, h - 0.071 * Math.sin(y * 0.34 + a * 0.52)) * smooth(-4, 8, y)
      const x = Math.sin(a) * cubic(rows, t, 1)
      const fur = bib * smooth(17, 21, y) * smooth(41, 23, y)
      const tuft = (0.38 + 0.27 * Math.cos(7 * a + 0.45 * y) + 0.19 * Math.sin(13 * a - 0.22 * y)) * fur
      const z = cubic(rows, t, 3) + h * cubic(rows, t, 2) - tuft
      color.copy(pigment(c.honey)).lerp(pigment(c.russet), smooth(-0.14, 0.91, h))
      color.lerp(pigment(c.coffee), smooth(0.85, 1, h) * 0.54).lerp(pigment(c.cream), bib)
      b.v(x, y, z, color, 0.85 + 0.14 * t + 0.073 * tuft)
    })
  })
  skin.seam(first, (_x, y, _z) => [lower, upper, smooth(106, 134, y)])
  return nape(skin, chest, lower, first, count, rows[0][0], rows[0][2])
}
