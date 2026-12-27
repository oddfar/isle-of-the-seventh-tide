import { DoubleSide, Group, MeshLambertMaterial } from 'three'
import { shell } from '../outfit'
import { Sculpt, cloth, joint, mix, smooth, tau, type XYZ } from '../shape'
import { dye as c } from './framework'
import type { Wind } from './wing'

function prow(parent: Group) {
  const part = joint(parent, '燕鸥首折轴')
  const b = new Sculpt()
  // 喙由两片黄铜薄壳夹成，燕鸥眼睛是一对嵌着黑石的包边铆钉。
  b.stroke(
    c.silk,
    [
      [0, 5, 4, 10.64, 6.51],
      [0, 5, -11, 11.31, 7.22],
      [0, 3, -24, 8.64, 7.1],
      [0, 3.8, -30, 6.77, 5.92],
      [0, 3.2, -34, 3.51, 3.68],
      [0, 2.1, -36, 0.02, 0.02],
    ],
    [1, 0, 0],
    18,
    3
  )
  b.stroke(
    c.navy,
    [
      [0, 9.1, 3, 7.91, 2.19],
      [0, 9.1, -15, 9.74, 4.81],
      [0, 7.36, -24, 8.64, 4.61],
      [0, 6.46, -30, 6.59, 3.79],
      [0, 5.71, -34, 3.41, 1.56],
      [0, 4.3, -36, 0.22, 0.29],
    ],
    [1, 0, 0],
    16,
    2
  )
  b.stroke(
    c.ring,
    [
      [0, 4.1, -31, 5.25, 2.11],
      [0, 4.52, -37, 4.08, 2.06],
      [0, 3.49, -44, 2.64, 1.81],
      [0, 1.43, -51, 0.16, 0.12],
    ],
    [1, 0, 0],
    10,
    2
  )
  b.stroke(
    c.bark,
    [
      [0, 1.23, -30, 4.26, 1.58],
      [0, 1.31, -38, 3.83, 1.44],
      [0, 1.72, -43, 2.31, 0.84],
      [0, 1.34, -51, 0.11, 0.08],
    ],
    [1, 0, 0],
    9,
    2
  )
  b.line(c.sun, 0.42, [
    [0, 6.06, -34.9],
    [0, 6.41, -38],
    [0, 5.26, -43],
    [0, 2.61, -49.1],
  ])
  for (const s of [-1, 1]) {
    b.oval(c.wood, s * 8.46, 6.12, -25.1, 1.12, 2.13, 2.41, 9, 5)
      .oval(c.ring, s * 8.93, 6.19, -25, 0.83, 1.89, 2.18, 9, 5)
      .oval(c.pitch, s * 9.39, 6.22, -25.21, 0.66, 1.39, 1.42, 9, 5)
      .oval(c.sun, s * 9.91, 6.53, -25.91, 0.29, 0.45, 0.43, 7, 4)
    b.stroke(
      c.ring,
      [
        [s * 6.11, 9.3, -28.61, 0.14],
        [s * 7.61, 11.31, -22, 0.79],
        [s * 7.06, 12.69, -16, 1.16],
        [s * 4.33, 13.43, -12.31, 0.19],
      ],
      [1, 0, 0],
      7,
      2
    )
    b.stroke(
      c.peacock,
      [
        [s * 5.87, 8.41, -31.44, 0.14],
        [s * 7.88, 10.21, -23, 1.07],
        [s * 9.58, 10.49, -16, 1.23],
        [s * 8.69, 11.32, -12, 0.14],
      ],
      [1, 0, 0],
      6,
      2
    )
  }
  b.finish(part, '铜喙和嵌石眼')
  return part
}

function tail(parent: Group, s: number) {
  const part = joint(parent, (s < 0 ? '左' : '右') + '叉尾折轴')
  const b = new Sculpt()
  const at = (u: number, v: number, h = 0): XYZ => {
    const f = Math.sin(Math.PI * v)
    const w = 10.4 - 8.91 * v + 5.73 * f
    return [
      s * (4.42 + 10.51 * v - 0.87 * f + (2 * u - 1) * w),
      3.42 + 12.07 * v ** 1.4 + 3.72 * f + 1.31 * (1 - u) * v + 2.06 * Math.sin(u * Math.PI) + h,
      57.31 * v - 5.31 * (1 - u) * v * v,
    ]
  }
  const cover = (lo: number, hi: number, col: number, shade: number) => {
    b.grid(
      hi - lo < 0.15 ? 1 : 5,
      12,
      (u, v) => {
        const p = at(mix(lo, hi, u), v)
        b.v(...p, col, shade * (0.77 + 0.24 * v + 0.14 * Math.sin(Math.PI * u)))
      },
      false,
      s > 0
    )
  }
  cover(0, 0.096, c.navy, 0.87)
  cover(0.096, 0.132, c.ring, 1.1)
  cover(0.132, 0.53, c.peacock, 1)
  cover(0.53, 0.87, c.navy, 1)
  cover(0.87, 0.916, c.ring, 0.96)
  cover(0.916, 1, c.wood, 0.95)
  b.line(
    c.bark,
    0.82,
    Array.from({ length: 11 }, (_, i) => at(0.51, i / 10, -0.33)),
    7
  )
  b.stroke(
    c.ring,
    [
      [...at(0.37, 0.02, 0.34), 0.39],
      [...at(0.56, 0.36, 0.33), 1.31],
      [...at(0.61, 0.71, 0.21), 0.89],
      [...at(0.53, 0.97, 0.16), 0.14],
    ],
    [1, 0, 0],
    6,
    3
  )
  for (let i = 0; i < 3; i++) {
    const v = 0.23 + i * 0.18
    b.stroke(
      i === 1 ? c.jade : c.silk,
      [
        [...at(0.15, v - 0.051, 0.19), 0.08],
        [...at(0.23, v + 0.02, 0.21), 0.84],
        [...at(0.38, v + 0.07, 0.28), 0.64],
        [...at(0.46, v + 0.17, 0.26), 0.086],
      ],
      [1, 0, 0],
      5,
      2
    )
  }
  b.oval(c.ring, ...at(0.51, 0.89, 0.53), 0.97, 0.59, 1.21, 7, 5)
  b.finish(part, '回潮双尾绢', cloth)
  return part
}

export function backbone(parent: Group) {
  const spine = joint(parent, '纸鸢伸缩龙骨')
  const b = new Sculpt()
  b.stroke(
    c.silk,
    [
      [0, 5, -37, 8.97, 5.39],
      [0, 5, -23, 12.15, 8.21],
      [0, 4.6, -7, 14.61, 10.46],
      [0, 3.7, 11, 15.46, 10.19],
      [0, 2.13, 25, 11.06, 8.46],
      [0, 1.52, 40, 9.61, 6.54],
      [0, 2.56, 44, 0.03, 0.03],
    ],
    [1, 0, 0],
    18,
    2
  )
  b.stroke(
    c.navy,
    [
      [0, 9, -38, 9.59, 4.61],
      [0, 10.1, -18, 13.13, 5.91],
      [0, 7.73, 0, 16.9, 8.36],
      [0, 6.25, 18, 18.75, 8.48],
      [0, 5.7, 33, 16.49, 6.24],
      [0, 6.6, 43, 9.1, 3.42],
      [0, 7.28, 46, 0.13, 0.21],
    ],
    [1, 0, 0],
    18,
    2
  )
  b.stroke(
    c.bark,
    [
      [0, -2.61, -36, 0.41],
      [0, -5.27, -20, 1.76],
      [0, -6.14, 0, 1.76],
      [0, -5.93, 24, 1.74],
      [0, -4.41, 37, 1.73],
      [0, -4.36, 41, 0.03],
    ],
    [1, 0, 0],
    8,
    2
  )
  b.line(
    c.ring,
    0.46,
    [
      [0, -3.98, -32],
      [0, -6.91, -20],
      [0, -7.75, 0],
      [0, -7.67, 24],
      [0, -6.06, 37],
    ],
    6,
    2
  )
  b.oval(c.wood, 0, -3.68, 38.46, 3.54, 2.51, 3.71, 10, 5)
    .oval(c.ring, 0, -3.76, 39.86, 3.21, 2.32, 3.44, 10, 5)
    .oval(c.jade, 0, -3.98, 42.59, 1.61, 1.41, 1.51, 8, 4)
  // 背脊的金篾由头顶收进扇贝，细小的双排缝线固定两侧翼根。
  b.stroke(
    c.ring,
    [
      [0, 13.43, -36, 0.11],
      [0, 16.11, -19, 0.72],
      [0, 16.49, -4, 0.71],
      [0, 15.92, 8, 0.45],
      [0, 15.27, 16, 0.21],
    ],
    [1, 0, 0],
    6,
    2
  )
  for (const s of [-1, 1]) {
    b.stroke(
      c.sun,
      [
        [s * 5.79, 13.28, -35, 0.22],
        [s * 10.86, 13.54, -21, 0.89],
        [s * 12.61, 13.58, -7, 0.89],
        [s * 11.86, 13.41, 6, 0.16],
      ],
      [1, 0, 0],
      6,
      2
    )
    b.stroke(
      c.jade,
      [
        [s * 11.33, 11.33, -30, 0.31],
        [s * 13.21, 12.23, -21, 1.66],
        [s * 15.42, 11.31, -8, 2.01],
        [s * 16.87, 10.49, 4, 0.21],
      ],
      [1, 0, 0],
      6,
      2
    )
    b.stroke(
      c.ring,
      [
        [s * 12.41, 9.71, -31, 0.19],
        [s * 15.62, 10.02, -15, 0.77],
        [s * 17.64, 10.27, 0, 0.62],
        [s * 17.51, 9.94, 15, 0.07],
      ],
      [1, 0, 0],
      6,
      2
    )
    for (let i = 0; i < 3; i++) {
      const z = -18.46 + 8.33 * i
      b.stroke(
        i === 1 ? c.jade : c.peacock,
        [
          [s * 8.46, 14.54, z - 5, 0.16],
          [s * 7.51, 15.26, z, 1.18],
          [s * 4.12, 16.13, z + 4.78, 1.23],
          [s * 1.14, 16.28, z + 8, 0.08],
        ],
        [1, 0, 0],
        5,
        2
      )
    }
  }
  for (const z of [-18, 0, 24]) {
    const y = z === 0 ? -5.81 : -5.32
    b.line(
      c.wood,
      1.72,
      [
        [-11.26, 0, z],
        [-4.7, y + 0.6, z],
        [0, y, z],
        [4.7, y + 0.6, z],
        [11.26, 0, z],
      ],
      7,
      2
    )
    for (const s of [-1, 1]) {
      b.oval(c.ring, s * 8.27, y + 2.62, z, 1.67, 1.66, 1.68, 7, 4)
      b.line(
        c.red,
        1.41,
        [
          [s * 7.77, y + 2.11, z - 0.88],
          [s * 9.82, y + 4.19, z - 0.88],
        ],
        6
      )
    }
  }
  b.finish(spine, '青漆双篾龙骨')
  const prowJoint = prow(parent)
  const tails = [tail(parent, -1), tail(parent, 1)]

  const seal = joint(parent, '风门扇贝')
  const badge = new Sculpt()
  // 旧披肩上的同一枚扇贝被放到鸢背。外圈九道鎏金边沿着贝肋张开。
  badge.grid(
    32,
    5,
    (u, v) => {
      const a = 1.19 * (2 * u - 1),
        r = 18.41 * (0.14 + 0.86 * v)
      badge.v(
        Math.sin(a) * r,
        Math.cos(a) * r - 9.48,
        -1.2 + 0.67 * Math.sin((r / 18.41) * Math.PI),
        v >= 0.94 ? c.ring : c.navy
      )
    },
    false,
    true
  )
  const first = badge.count
  shell(badge, 0, 0, 0, 17.64, 1, 0)
  badge.transform(first, (p) => {
    p.z *= 2.14
  })
  for (const s of [-1, 1]) {
    badge.line(
      c.ring,
      0.53,
      Array.from({ length: 10 }, (_, i) => {
        const a = s * 1.18 * (i / 9)
        return [18.43 * Math.sin(a), 18.43 * Math.cos(a) - 9.48, -0.41] as XYZ
      })
    )
  }
  badge
    .oval(c.wood, 0, -8.63, 0.69, 3.12, 3.08, 0.96, 12, 6)
    .oval(c.ring, 0, -8.63, 1.07, 2.82, 2.79, 1.41, 12, 6)
    .oval(c.jade, 0, -8.63, 1.53, 2.02, 2.01, 1.64, 12, 6)
    .oval(c.silk, -0.64, -7.68, 2.94, 0.48, 0.41, 0.38, 7, 4)
  badge.line(
    c.ring,
    0.36,
    Array.from({ length: 16 }, (_, i) => {
      const a = (tau * i) / 15
      return [Math.sin(a) * 1.99, Math.cos(a) * 1.99 - 8.63, 2.3] as XYZ
    }),
    6
  )
  badge.oval(c.navy, 0, -1.03, -4.53, 15.42, 8.48, 4.42, 15, 7)
  const luminous = new MeshLambertMaterial({
    vertexColors: true,
    side: DoubleSide,
    emissive: 0x77431b,
    emissiveIntensity: 0,
  })
  badge.finish(seal, '金贝壳和海玉', luminous)

  return (w: Wind) => {
    const { open, t, pressure, bank } = w
    luminous.emissiveIntensity = w.night * (0.31 + 0.041 * Math.sin(t * 2.43))
    const stretch = 0.196 + 0.804 * smooth((open - 0.069) / 0.82)
    spine.scale.z = stretch
    prowJoint.position.z = -27.81 * stretch
    prowJoint.rotation.x = 1.23 * (1 - smooth((open - 0.196) / 0.64))
    seal.position.set(0, 15.07 + 3.91 * stretch, 13.31 + 12.47 * stretch)
    seal.rotation.x = -0.51 - 0.53 * stretch
    for (let i = 0; i < 2; ++i) {
      const tail = tails[i],
        s = i ? 1 : -1
      tail.position.set(6.7 * s, 1.36, 8.71 + 20.51 * stretch)
      tail.rotation.set(
        -1.32 +
          stretch * 1.4 +
          stretch * (0.049 * Math.cos(t * 3.93 + s * 0.27) - 0.053 * pressure + 0.072 * w.dive - 0.061 * w.lift),
        s * (0.067 + 0.39 * stretch) + 0.073 * bank,
        s * (0.092 + 0.021 * Math.sin(t * 4.51)),
        'YXZ'
      )
    }
  }
}
