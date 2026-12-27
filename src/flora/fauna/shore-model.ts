import { Sculpt, cubic, pigment } from '../../actors/shape'
import { TAU, smooth, mix } from '../../engine/math'

const chest = 0xfff7dc,
  hood = 0x90725c,
  soot = 0x292335,
  ebony = 0x151527
const bronze = 0xc49961,
  yellow = 0xf3a629

/** 鸻鸟按腹部、肩背、尾部逐环收束，背羽与白色腹羽在同一曲面过渡。 */
export function ploverBody(low: boolean) {
  const b = new Sculpt()
  const profile = [
    [-8.64, 0.001, 0.001, 1.46],
    [-7.39, 2.81, 3.02, 1.26],
    [-5.46, 4.22, 4.54, 0.77],
    [-2.91, 4.87, 4.99, 0.23],
    [0.52, 4.71, 4.74, 0.22],
    [3.55, 3.83, 3.86, 0.34],
    [6.11, 2.61, 2.79, 1.03],
    [8.6, 1.44, 1.04, 1.59],
    [9.85, 0.001, 0.001, 1.91],
  ]
  // 取一组追随环带边界的截面。不可直接按纵向采样着色，否则胸前斜纹会出现阶梯。
  const cross = low ? 14 : 22,
    length = low ? 17 : 29
  const shoulder = (z: number) => {
    let a = 0,
      b = 1
    for (let i = 0; i < 13; i++) {
      const m = (a + b) * 0.5
      if (cubic(profile, m, 0) < z) a = m
      else b = m
    }
    return (a + b) * 0.5
  }
  const lines = Array.from({ length: cross }, (_, i) => {
    const z = -5.41 + 1.26 * Math.cos((i / cross) * TAU)
    return [shoulder(z - 0.81), shoulder(z + 0.81)]
  })
  b.grid(
    cross,
    length,
    (u, _v, i, j) => {
      const a = TAU * u,
        up = Math.cos(a)
      const [left, right] = lines[i]
      const t =
        j < 5
          ? ((left - 0.008) * j) / 4
          : j <= 7
            ? mix(left, right, (j - 5) * 0.5)
            : mix(right + 0.008, 1, (j - 8) / (length - 8))
      const z = cubic(profile, t, 0),
        x = Math.sin(a) * cubic(profile, t, 1)
      const y = cubic(profile, t, 3) + up * cubic(profile, t, 2)
      const mantle = smooth(-0.04, 0.14, up - 0.28 + 0.057 * z)
      const color = pigment(chest).clone().lerp(pigment(hood), mantle)
      if (j >= 5 && j <= 7) color.lerp(pigment(soot), smooth(0.53, 0.07, up))
      b.v(x, y, z, color, 0.82 + 0.21 * up + 0.15 * t)
    },
    true,
    true
  )
  const folded = [
    [-4.82, 3.54, 1.08, 0.024, 0.054],
    [-3.04, 3.83, 1.4, 1.14, 2.56],
    [-0.15, 3.79, 1.41, 1.47, 2.68],
    [2.26, 3.69, 1.43, 1.23, 2.31],
    [4.97, 2.74, 1.61, 1.11, 1.63],
    [7.06, 2.01, 1.88, 0.75, 0.98],
    [9.46, 1.32, 2.14, 0.017, 0.041],
  ]
  for (const s of [-1, 1]) {
    // 收拢时层叠在背上的覆羽。飞行时从肩膀伸展独立的初级飞羽。
    const cover = (t: number, a: number, d: number, tint: number, light: number) => {
      const x = cubic(folded, t, 1) + Math.cos(a) * (cubic(folded, t, 3) + d)
      const y = cubic(folded, t, 2) + Math.sin(a) * (cubic(folded, t, 4) + d)
      b.v(x * s, y, cubic(folded, t, 0), tint, light)
    }
    b.grid(
      low ? 8 : 12,
      low ? 9 : 15,
      (u, t) => {
        const a = TAU * u
        cover(t, a, 0, 0x80614f, 0.92 + 0.21 * Math.sin(a) - 0.21 * t)
      },
      true,
      s < 0
    )
    const colors = [chest, 0x594444, 0xa37e60, 0xb88961, bronze]
    for (let i = 0; i < colors.length; i++) {
      if (low && (i === 1 || i === 3)) continue
      const top = 0.29 + 0.012 * i,
        end = 0.88 - 0.061 * i
      b.grid(
        low ? 2 : 4,
        low ? 4 : 7,
        (u, t) => {
          const sweep = Math.sin(t * Math.PI) ** 0.62
          const a = -1.24 + 0.52 * i + 0.041 * Math.sin(i + 3.4 * t) + 0.475 * (u - 0.5) * sweep
          cover(mix(top, end, t), a, 0.087 * sweep + 0.049, colors[i], 0.69 + 0.38 * sweep + 0.15 * u)
        },
        false,
        s < 0
      )
    }
    if (!low)
      for (let i = 0; i < 4; i++) {
        b.grid(
          3,
          4,
          (u, t) => {
            const a = -0.82 + 0.44 * i + 0.436 * (u - 0.5) * Math.sin(t * Math.PI) ** 0.5
            cover(0.153 + 0.011 * i + 0.259 * t, a, 0.226, t > 0.76 ? 0xc29773 : 0x907052, 0.78 + 0.19 * t)
          },
          false,
          s < 0
        )
      }
    for (let i = 0; i < 3; i++) {
      const dx = (0.43 + i * 0.82) * s,
        z = 12.89 - i * 0.91
      b.stroke(
        i === 2 ? chest : soot,
        [
          [dx * 0.57, 1.88, 5.43, 0.41, 0.29],
          [dx * 0.92, 2.05 - i * 0.12, 9.42, 0.84, 0.29],
          [dx, 2.58 - i * 0.23, z - 0.81, 0.74, 0.15],
          [dx, 2.88 - i * 0.31, z, 0.031, 0.042],
        ],
        [1, 0, 0],
        low ? 4 : 6,
        1
      )
    }
  }
  return b.geometry()
}

/** 面具、眉线与后脑褐色花冠顺着圆滑头骨生长，避免独立色片穿入眼眶。 */
export function ploverHead(low: boolean) {
  const b = new Sculpt()
  const rings = [
    [-1.46, 0.002, 0.003, 0.54],
    [-0.44, 2.76, 3.1, -0.38],
    [1.02, 3.53, 3.57, -1.07],
    [2.41, 3.68, 3.86, -1.56],
    [3.96, 3.74, 4.12, -1.69],
    [5.01, 3.78, 4.11, -1.66],
    [6.16, 3.29, 3.39, -1.62],
    [7.01, 2.05, 2.51, -1.49],
    [7.54, 0.002, 0.002, -1.49],
  ]
  b.grid(low ? 16 : 26, low ? 17 : 28, (u, t) => {
    const a = TAU * u,
      y = cubic(rings, t, 0)
    const x = Math.sin(a) * cubic(rings, t, 1),
      z = Math.cos(a) * cubic(rings, t, 2) + cubic(rings, t, 3)
    const back = smooth(-2.9, 0.26, z)
    const crown = smooth(5.77 - 0.91 * back, 6.14 - 0.79 * back, y)
    const mask = smooth(1.27, 0.68, Math.abs(y - 4.25 + 0.14 * z)) * smooth(1.87, 0.82, z)
    const color = pigment(chest)
      .clone()
      .lerp(pigment(hood), Math.max(crown, back * smooth(1.1, 2.43, y)))
    color.lerp(pigment(soot), mask)
    b.v(x, y, z, color, 0.81 + 0.22 * t)
  })
  for (const s of [-1, 1]) {
    const x = 3.46 * s
    b.oval(yellow, x, 4.71, -3.22, 0.39, 0.91, 0.94, low ? 8 : 12, low ? 4 : 7)
    b.oval(ebony, x + 0.081 * s, 4.71, -3.23, 0.43, 0.75, 0.75, low ? 8 : 12, low ? 4 : 7)
    b.oval(0xffffff, x + 0.443 * s, 4.99, -3.49, 0.085, 0.19, 0.16, 6, 4)
    if (!low) b.oval(0xdac0a6, x + 0.452 * s, 4.45, -3.12, 0.071, 0.089, 0.092, 6, 4)
  }
  b.stroke(
    yellow,
    [
      [0, 3.85, -4.21, 0.67, 0.91],
      [0, 3.61, -5.87, 0.87, 0.61],
      [0, 3.46, -7.12, 0.42, 0.29],
    ],
    [1, 0, 0],
    low ? 6 : 9,
    2
  )
  b.stroke(
    ebony,
    [
      [0, 3.53, -6.29, 0.71, 0.46],
      [0, 3.39, -7.8, 0.4, 0.32],
      [0, 3.17, -8.93, 0.058, 0.081],
    ],
    [1, 0, 0],
    low ? 6 : 9,
    2
  )
  if (!low) for (const s of [-1, 1]) b.oval(soot, 0.712 * s, 3.79, -6.01, 0.087, 0.11, 0.21, 6, 4)
  return b.geometry()
}

export function ploverLeg(low: boolean) {
  const b = new Sculpt(),
    n = low ? 4 : 6
  b.loft(
    yellow,
    [
      [-4.12, 0.21, 0.21],
      [-2.63, 0.24, 0.24],
      [-0.65, 0.27, 0.27],
      [-0.03, 0.34, 0.34],
    ],
    n
  )
  b.oval(0xe98725, 0, -0.01, 0, 0.36, 0.38, 0.38, n, 4)
  return b.geometry()
}

export function ploverFoot(low: boolean) {
  const b = new Sculpt(),
    n = low ? 4 : 6
  for (let i = -1; i <= 1; i++)
    b.stroke(
      yellow,
      [
        [0, 0.03, 0, 0.27],
        [i * 0.63, -0.12, -1.04, 0.18],
        [i * 1.12, -0.17, -2.52 + 0.78 * Math.abs(i), 0.047],
      ],
      [0, 1, 0],
      n,
      1
    )
  b.oval(0xe98725, 0, 0, 0, 0.28, 0.29, 0.29, n, 3)
  return b.geometry()
}

export function ploverWing(low: boolean) {
  const b = new Sculpt()
  const profile = [
    [0.24, -1.46, 6.52],
    [2.96, -2.14, 8.52],
    [7.71, -2.84, 8.71],
    [11.27, -1.89, 8.06],
    [15.49, 0.21, 7.38],
    [19, 3.06, 6.24],
    [21.21, 4.93, 5.33],
  ]
  b.grid(
    low ? 10 : 21,
    7,
    (u, t, i, j) => {
      const x = cubic(profile, u, 0)
      const z = mix(cubic(profile, u, 1), cubic(profile, u, 2), t) + 0.27 * Math.sin(i * 2.7) * t ** 3
      const stripe = j === 4 || (j === 5 && u > 0.69)
      const color = stripe ? chest : j < 3 && u < 0.52 ? hood : soot
      b.v(
        x,
        0.47 * Math.sin(t * Math.PI) - 0.34 * Math.sin(u * TAU),
        z,
        color,
        0.74 + 0.21 * Math.sin(t * Math.PI) + 0.051 * (i % 2)
      )
    },
    false,
    true
  )
  for (let i = 0; i < 6; i++) {
    const x = 9.86 + i * 2.06,
      z = 9.94 - i * 0.64
    b.stroke(
      soot,
      [
        [x - 3.57, 0.36, z - 3.97, 0.16, 0.07],
        [x - 0.56, 0.21, z - 1.29, 0.98, 0.14],
        [x + 0.7, 0.11, z, 0.13, 0.041],
      ],
      [1, 0, 0],
      low ? 4 : 6,
      1
    )
  }
  return b.geometry()
}

const crabRed = 0xe14d24,
  clawRed = 0xff722d,
  shell = 0xf48b3a,
  pearly = 0xffdaa2
/** 甲背前宽后窄，壳缘锯齿与乳白斑点取自潮池里贝壳的配色。 */
export function crabBody(low: boolean) {
  const b = new Sculpt()
  b.loft(
    crabRed,
    [
      [-1.49, 0.44, 0.46],
      [-1.18, 3.26, 2.81],
      [-0.13, 4.42, 3.45],
      [0.43, 4.81, 3.41],
      [1.29, 3.97, 2.86],
      [1.79, 2.84, 2.38],
      [2.11, 0.21, 0.21],
    ],
    low ? 15 : 24,
    2,
    (a, t, p) => {
      p.x *= 1 - 0.087 * p.z
      p.z *= 1 - 0.19 * Math.max(0, -Math.cos(a))
      return 0.84 + 0.31 * t + 0.09 * Math.sin(6 * a)
    }
  )
  b.oval(pearly, 0, -0.87, -0.37, 3.39, 0.89, 2.85, low ? 8 : 15, low ? 4 : 6)
  for (const k of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const dx = (4.61 - i * 0.27) * k,
        dz = -1.52 + i * 0.98
      b.stroke(
        i === 1 ? shell : clawRed,
        [
          [dx * 0.77, 0.53, dz + 0.13, 0.57, 0.72],
          [dx, 0.57, dz, 0.4, 0.49],
          [dx + 1.16 * k, 0.71, dz - 0.73, 0.042, 0.04],
        ],
        [0, 1, 0],
        6,
        1
      )
    }
    for (const [x, y, z, r] of [
      [1.14, 1.97, -0.29, 0.43],
      [2.13, 1.79, 0.65, 0.31],
      [2.77, 1.61, -0.77, 0.27],
      [0.57, 1.92, 1.08, 0.19],
    ])
      b.oval(pearly, k * x, y, z, r, 0.16, r * 0.88, low ? 5 : 7, 3)
    b.stroke(
      shell,
      [
        [k * 1.79, 0.43, -1.74, 0.48],
        [k * 2.13, 1.68, -2.19, 0.42],
        [k * 2.26, 2.48, -2.47, 0.34],
      ],
      [1, 0, 0],
      low ? 5 : 8,
      1
    )
    b.oval(ebony, k * 2.25, 2.66, -2.52, 0.64, 0.76, 0.64, low ? 7 : 10, low ? 5 : 7)
    b.oval(chest, k * 2.38, 2.95, -3.01, 0.15, 0.18, 0.16, 6, 4)
    if (!low) {
      b.line(
        pearly,
        0.061,
        [
          [0.83 * k, 0.11, -2.37],
          [1.11 * k, 0.61, -3.49],
          [1.86 * k, 0.93, -4.04],
        ],
        4
      )
      b.oval(shell, k * 1.92, 0.94, -4.08, 0.103, 0.15, 0.12, 6, 3)
    }
  }
  if (!low)
    for (const s of [-1, 1]) {
      b.stroke(
        0x9b371d,
        [
          [0.94 * s, -0.11, -2.63, 0.37],
          [0.6 * s, -0.23, -2.89, 0.32],
          [0.27 * s, -0.64, -2.87, 0.17],
        ],
        [0, 1, 0],
        6,
        2
      )
      b.stroke(
        pearly,
        [
          [0.94 * s, 0.07, -2.86, 0.13],
          [0.67 * s, 0.012, -3.13, 0.14],
          [0.31 * s, -0.12, -3.22, 0.04],
        ],
        [0, 1, 0],
        5,
        1
      )
    }
  return b.geometry()
}

export function crabLeg(low: boolean) {
  const b = new Sculpt(),
    n = low ? 4 : 6
  b.stroke(
    crabRed,
    [
      [0, 0, 0, 0.39],
      [1.67, 0.33, 0, 0.51],
      [3.38, 1.31, 0, 0.37],
    ],
    [0, 1, 0],
    n,
    1
  )
  b.oval(shell, 3.38, 1.32, 0, 0.48, 0.44, 0.43, n, 3)
  b.stroke(
    clawRed,
    [
      [3.38, 1.31, 0, 0.39],
      [4.5, -0.51, 0, 0.29],
      [5.67, -1.66, 0, 0.26],
    ],
    [0, 1, 0],
    n,
    1
  )
  b.oval(shell, 5.6, -1.58, 0, 0.33, 0.32, 0.32, n, 4)
  b.stroke(
    pearly,
    [
      [5.47, -1.45, 0, 0.31],
      [5.88, -1.94, 0.04, 0.23],
      [6.3, -2.86, 0.16, 0.041],
    ],
    [0, 1, 0],
    n,
    1
  )
  return b.geometry()
}

export function crabClaws(low: boolean) {
  const b = new Sculpt(),
    n = low ? 5 : 8
  for (const s of [-1, 1]) {
    const first = b.count
    b.stroke(
      crabRed,
      [
        [2.44 * s, 0, 0, 0.49],
        [4.11 * s, -0.02, -0.64, 0.64],
        [5.14 * s, 0.47, -1.86, 0.71],
        [4.91 * s, 1.23, -2.97, 0.81],
      ],
      [0, 1, 0],
      n,
      2
    )
    b.oval(clawRed, 4.72 * s, 1.49, -3.48, 1.42, 1.29, 1.56, n * 2, n)
    b.stroke(
      clawRed,
      [
        [5.61 * s, 1.63, -3.84, 0.49],
        [5.48 * s, 1.97, -5.04, 0.53],
        [4.91 * s, 2.28, -5.83, 0.34],
      ],
      [1, 0, 0],
      n,
      2
    )
    b.stroke(
      pearly,
      [
        [5.03 * s, 2.22, -5.69, 0.42],
        [4.51 * s, 2.33, -6.09, 0.29],
        [3.96 * s, 2.21, -6.28, 0.032],
      ],
      [1, 0, 0],
      n,
      1
    )
    b.stroke(
      shell,
      [
        [4.12 * s, 1.32, -3.61, 0.64],
        [3.51 * s, 1.47, -4.56, 0.51],
        [3.44 * s, 1.43, -5.83, 0.059],
      ],
      [1, 0, 0],
      n,
      2
    )
    if (s === 1)
      b.transform(first, (p) => {
        p.x = 2.44 + (p.x - 2.44) * 1.13
        p.y *= 1.24
        p.z *= 1.21
      })
  }
  return b.geometry()
}
