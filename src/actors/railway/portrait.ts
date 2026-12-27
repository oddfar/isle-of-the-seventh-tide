import { Group, MeshBasicMaterial } from 'three'
import { crown, lock } from '../hair'
import { Sculpt, cloth, joint, mix, smooth, tau, type XYZ } from '../shape'
import { dye as c, sunrise } from './colors'

/** 旧式大檐帽。帽口是硬呢，帽顶部向前微微抬升，帽檐下侧有一圈暗红贴边。 */
function peaked(b: Sculpt) {
  const first = b.count
  b.loft(
    c.coat,
    [
      [18.71, 11.38, 12.41, 0, 0.46],
      [21.22, 11.91, 13.23, 0, 0.27],
      [23.43, 12.13, 13.64],
      [24.76, 13.41, 14.61, 0, -0.16],
      [26.06, 14.69, 15.77, 0, -0.4],
      [27.62, 14.87, 15.87, 0, -0.44],
      [27.97, 13.27, 14.69, 0, -0.34],
      [28.16, 9.24, 10.26, 0, -0.31],
      [28.33, 4.73, 5.17, 0, -0.28],
      [28.4, 0.001, 0.001],
    ],
    46,
    2,
    (a, t, p) => {
      const folds = smooth((t - 0.27) / 0.19) * (1 - smooth((t - 0.44) / 0.21))
      const f = 0.151 * Math.cos(8 * a + 0.4) + 0.153 * Math.sin(13 * a - 1.6)
      p.z += folds * f
      p.x += folds * 0.46 * f
      p.y -= 0.086 * p.z * smooth(t / 0.56)
      return 0.81 + 0.16 * t + folds * 0.48 * f
    }
  )
  const band = (y0: number, y1: number, r0: number, r1: number, color: number, shine = 0.1) => {
    b.loft(
      color,
      [
        [y0, r0, r0 + 1.01, 0, 0.22],
        [y1, r1, r1 + 1.05, 0, 0.22],
      ],
      44,
      1,
      (a, _t, p) => {
        p.y -= p.z * 0.029
        return 0.84 + shine * Math.cos(a * 2 - 0.67)
      }
    )
  }
  band(18.47, 23.28, 11.78, 12.61, c.lining)
  band(19.29, 22.94, 12.04, 12.76, c.sash)
  band(22.69, 23.04, 12.83, 12.87, c.gold)
  band(18.54, 18.86, 12.09, 12.16, c.copper)
  const seam: XYZ[] = []
  for (let i = 0; i <= 58; ++i) {
    const a = (tau * i) / 58,
      z = 16.09 * Math.cos(a) - 0.46
    seam.push([15.12 * Math.sin(a), 27.44 - 0.086 * z, z])
  }
  b.line(c.trim, 0.296, seam, 7)
  b.line(
    c.dust,
    0.113,
    seam.map(([x, y, z]) => [x, y + 0.217, z]),
    6
  )
  const visor = (u: number, t: number): XYZ => {
    const a = 2 * u - 1,
      h = 1 - a * a
    return [
      12.13 * Math.sin(a * 1.22) + 4 * t * a * h,
      19.26 + 0.1 * a * a - (1.71 + 0.84 * a * a) * t,
      -12.64 * Math.cos(a * 1.22) - 6.83 * t * h ** 0.61 + 0.31 * a * a,
    ]
  }
  for (const [a, d, col] of [
    [0, 0.77, c.tip],
    [0.77, 0.82, c.steelDeep],
    [0.82, 1, c.lining],
  ]) {
    b.grid(
      40,
      4,
      (s, v) => {
        const t = mix(a, d, v)
        b.v(...visor(s, t), col, 0.72 + 0.42 * t + 0.11 * Math.cos(9 * s + 1.4))
      },
      false
    )
  }
  b.line(
    c.claret,
    0.193,
    Array.from({ length: 41 }, (_, i) => visor(i / 40, 1)),
    7
  )
  b.line(
    c.tip,
    0.124,
    Array.from({ length: 41 }, (_, i) => visor(i / 40, 0.998)),
    6
  )
  for (const s of [-1, 1]) {
    const points = Array.from({ length: 30 }, (_, i) => {
      const a = (i / 29) * 1.474
      return [12.39 * s * Math.sin(a), 19.91 + 0.91 * Math.sin(a) ** 2, -13.49 * Math.cos(a) + 0.21] as XYZ
    })
    b.line(c.metal, 0.369, points, 7)
    for (let i = 0; i < 2; ++i) {
      b.line(
        i ? c.gold : c.glow,
        0.144,
        points.map(([x, y, z], j) => {
          const k = j * 0.96 + i * Math.PI
          return [x + s * 0.21 * Math.sin((j / 29) * 1.47), y + 0.21 * Math.cos(k), z - 0.296 + 0.093 * Math.sin(k)]
        }),
        6,
        2
      )
    }
    const p = points.at(-1)!
    b.oval(c.copper, ...p, 0.58, 1.12, 1.23, 12, 7)
      .oval(c.gold, p[0] + s * 0.326, p[1], p[2], 0.54, 0.91, 0.94, 10, 7)
      .oval(c.glow, p[0] + s * 0.81, p[1] + 0.3, p[2] - 0.26, 0.121, 0.29, 0.29, 8, 6)
    for (let i = 0; i < 2; i++) {
      const a = 1.99 + i * 0.152
      b.oval(c.lining, s * 12.32 * Math.sin(a), 24.46, 13.66 * Math.cos(a), 0.281, 0.343, 0.332, 8, 5)
    }
  }
  const badge = b.count
  b.oval(c.metal, 0, 24.76, -15.21, 1.98, 2.04, 0.741, 16, 8)
  sunrise(b, 0, 24.76, -15.65, 2.49)
  // 斜帽墙前窄后宽，徽托随帽墙向上向外倾，双翼沿帽弧回折。
  b.transform(badge, (p) => {
    p.z += 0.941 - 0.436 * (p.y - 24.76) + 0.021 * p.x * p.x
  })
  b.transform(first, (p) => {
    p.y += 0.23 - 0.031 * p.x - 0.016 * p.z
    p.x += 0.016 * (p.y - 22)
  })
}

/** 鬓边银丝梳到颈后，旋成低髻。细发和发梳都从同一个盘发表面取样。 */
function lowBun(b: Sculpt) {
  function surface(a: number, t: number, lift = 0): XYZ {
    const turn = a + 0.21 + 0.09 * t + 0.93 * t * t
    const latitude = mix(-0.51, Math.PI * 0.5, t)
    const crease =
      Math.cos(12 * a + 0.24 * Math.cos(4 * a)) + 0.39 * Math.sin(6 * a - 0.74) + 0.33 * Math.sin(23 * a + 0.16)
    const wave = smooth(t / 0.36) * (1 - smooth((t - 0.86) / 0.14))
    const r = Math.cos(latitude)
    const edge = (0.147 + 0.135 * r) * crease * wave
    return [
      0.22 + (7.47 + edge + lift) * r * Math.sin(turn),
      6.46 + (6.14 + edge + lift) * r * Math.cos(turn),
      14.871 + (6.39 + edge + lift) * Math.sin(latitude) - 0.37 * smooth((t - 0.871) / 0.126),
    ]
  }
  b.grid(
    108,
    20,
    (s, t) => {
      const a = tau * s
      const group = 0.14 * Math.sin(a * 4 - 0.48) + 0.096 * Math.cos(a * 7 + 0.72) + 0.16 * Math.sin(a * 2)
      const lock = 0.186 * Math.cos(12 * a + 0.24 * Math.cos(4 * a)) + 0.049 * Math.sin(26 * a + 0.01)
      const glint = 0.45 * Math.exp(-((t - 0.487 - 0.036 * Math.cos(3 * a)) ** 2) * 141)
      b.v(...surface(a, t), c.hair, 0.86 + group + lock + glint - 0.3 * smooth((t - 0.84) / 0.14))
    },
    true,
    true
  )
  for (let i = 0; i < 18; i++) {
    const s = (i / 18) * tau + 0.062 * Math.sin(i * 3.1)
    const length = 0.176 + 0.133 * (0.5 + 0.5 * Math.cos(i * 6.43))
    const start = 0.38 + 0.21 * (0.5 + 0.5 * Math.sin(i * 3.01))
    b.grid(
      3,
      10,
      (u, v) => {
        const h = Math.sin(v * Math.PI)
        const turn = s + 0.021 * Math.sin(v * 2.7) + (u - 0.5) * 0.041 * h
        b.v(...surface(turn, start + length * v, 0.066), i % 4 ? 0x887574 : 0xae9e95, 0.73 + 0.24 * h)
      },
      false,
      true
    )
  }
  const comb = (x: number, y: number, d = 0): XYZ => {
    const f = Math.max(0.086, 1 - ((x - 0.22) / 7.47) ** 2 - ((y - 6.46) / 6.14) ** 2)
    return [x, y, 15.516 + 6.39 * Math.sqrt(f) + d]
  }
  const arch = (x: number) => 10.441 - 0.034 * x * x
  const path = Array.from({ length: 31 }, (_, i) => -0.963 * 5.87 + (11.31 * i) / 30)
  b.line(
    c.metal,
    0.241,
    path.map((x) => comb(x, arch(x))),
    7
  )
  b.line(
    c.gold,
    0.131,
    path.map((x) => comb(x, arch(x) + 0.11, 0.139)),
    7
  )
  for (const s of [-1, 1]) {
    const x = 5.61 * s,
      y = arch(x)
    b.oval(c.gold, ...comb(x, y), 0.51, 0.49, 0.48, 10, 7).oval(
      c.bright,
      ...comb(x + 0.11 * s, y + 0.137, 0.381),
      0.131,
      0.129,
      0.125,
      7,
      5
    )
    b.line(c.copper, 0.196, [comb(x, y), [5.787 * s, 9.33, 17.994], [5.48 * s, 8.94, 15.44]], 7, 3)
    for (let i = 0; i < 3; i++) {
      const px = s * (1.97 + 1.12 * i),
        py = arch(px)
      b.stroke(
        c.copper,
        [
          [...comb(px, py), 0.18, 0.181],
          [...comb(px, py - 0.61, -0.36), 0.134, 0.14],
          [px, py - 2.37, 16.52, 0.031, 0.023],
        ],
        [1, 0, 0],
        7,
        2
      )
    }
  }
  const center = comb(0, arch(0), 0.09)
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * tau + 0.21,
      x = 0.804 * Math.sin(a),
      y = 0.811 * Math.cos(a)
    b.oval(i % 2 ? c.gold : c.glow, x, center[1] + y, center[2] - y * 0.52, 0.356, 0.693, 0.217, 9, 6, -a)
  }
  b.oval(c.metal, ...center, 0.65, 0.667, 0.51, 12, 8)
    .oval(0x39726c, 0, center[1], center[2] + 0.16, 0.543, 0.551, 0.46, 10, 7)
    .oval(0xe4f8d4, 0.13, center[1] + 0.174, center[2] + 0.589, 0.126, 0.118, 0.087, 7, 5)
}

function silver(b: Sculpt) {
  const fringe = b.count
  crown(b, c)
  // 低髻以一束一束反卷成形。银白鬓发沿两侧发缝汇到后脑。
  for (let i = -6; i <= 6; ++i) {
    const a = i * 0.284,
      s = Math.sin(a),
      z = Math.cos(a)
    const v = Math.sin(i * 1.6)
    lock(
      b,
      i % 4 ? c.hair : c.hairShade,
      [
        [s * 8.46, 21.04, 10.3 * z + 1, 2.49, 1.91],
        [s * 10.86, 16.04, 11.97 * z + 1.11, 2.57, 1.33],
        [s * 11.11, 10.41, 11.7 * z + 1.08, 2.96, 1.21],
        [s * 9.68, 6.41 + 0.42 * v, 9.66 * z + 3.68, 2.48, 1.36],
        [s * 6.14, 4.58 + 1.61 * v, 6.31 * z + 7.61, 1.73, 1.23],
        [1.23 * s, 5.11 + 0.93 * v, 2.46 * z + 11.41, 0.63, 0.44],
      ],
      [z, 0, -s],
      0.36,
      8
    )
  }
  b.transform(fringe, (p) => {
    const cap = smooth((p.y - 15.31) / 3.03)
    p.z *= 1 - cap * 0.184
    p.x *= 1 - cap * 0.103
  })
  lowBun(b)
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const d = 0.267 * i
      lock(
        b,
        i % 2 ? 0xa2938a : 0x7d6c6d,
        [
          [side * (9.49 - 0.173 * i), 19.43, -4.88 - 0.386 * i, 0.261, 0.223],
          [side * (10.46 + d * 0.61), 16.01, -3.47 - 0.43 * i, 0.391 - 0.046 * i, 0.263],
          [side * (11.06 + d * 0.69), 12.76 + 0.117 * i, -1.13 - 0.459 * i, 0.299 - 0.039 * i, 0.243],
          [side * (10.83 + d * 0.76), 10.45 + d, 1.39 - 0.31 * i, 0.208, 0.149],
          [side * 9.16, 8.71, 6.69 - 0.39 * i, 0.032, 0.029],
        ],
        [0.46, 0, side],
        0.44,
        6
      )
    }
    lock(
      b,
      c.hair,
      [
        [side * 7.68, 20.11, -7.12, 2.27, 1.27],
        [side * 9.56, 17.51, -6.27, 2.45, 1.06],
        [side * 10.16, 13.51, -4.25, 1.28, 0.97],
        [side * 9.74, 9.01, -3.83, 0.75, 0.66],
        [side * 9.03, 7.84, -5.74, 0.34, 0.27],
        [side * 9.67, 6.46, -5.16, 0.02, 0.01],
      ],
      [0.44, 0, side],
      0.31,
      8
    )
    lock(
      b,
      c.hairGlint,
      [
        [side * 9.34, 16.51, -6.84, 0.01, 0.01],
        [side * 10.13, 14.44, -5.62, 0.21, 0.16],
        [side * 9.98, 11.28, -4.84, 0.26, 0.18],
        [side * 9.61, 8.91, -4.96, 0.013, 0.013],
      ],
      [0.44, 0, side],
      0.43,
      6
    )
    b.oval(c.gold, side * 10.24, 7.29, -1.46, 0.63, 0.67, 0.67, 10, 6).oval(
      c.bright,
      side * 10.51,
      7.33,
      -1.69,
      0.51,
      0.49,
      0.5,
      9,
      6
    )
  }
  const along: XYZ = [1, 0, 0]
  for (let i = 0; i < 4; i++) {
    const d = i * 0.641
    lock(
      b,
      i === 2 ? 0x59464c : c.hair,
      [
        [-4.25 + d, 21.16, -8.51, 0.94, 0.88],
        [-3.31 + d, 19.31, -10.65, 1.68, 0.884],
        [-1.17 + d, 17.64 + 0.26 * i, -11.19, 1.45, 0.81],
        [2.41 + d, 16.78 + 0.17 * i, -10.53, 1.46, 0.72],
        [6.31 + d * 0.79, 16.62 + 0.31 * i, -9.41, 1.23, 0.57],
        [8.93, 14.67 + d, -6.14, 0.026, 0.016],
      ],
      along,
      0.33,
      9
    )
  }
  lock(
    b,
    c.hair,
    [
      [-3.91, 22.04, -8.16, 1.07, 1.1],
      [-4.82, 18.96, -10.31, 2, 1.45],
      [-7.18, 16.31, -9.12, 1.64, 0.89],
      [-8.67, 13.91, -6.17, 0.77, 0.73],
      [-8.23, 11.74, -6.61, 0.062, 0.057],
    ],
    along,
    0.32,
    9
  )
  lock(
    b,
    c.hairGlint,
    [
      [-4.01, 19.62, -11.74, 0.01, 0.01],
      [-5.28, 18.32, -11.74, 0.23, 0.21],
      [-7.31, 16.01, -9.78, 0.197, 0.16],
      [-8.68, 13.64, -6.63, 0.02, 0.01],
    ],
    along,
    0.26,
    6
  )
}

function spectacles(parent: Group) {
  const pivot = joint(parent, '半框老花镜')
  const b = new Sculpt(),
    glass = new Sculpt()
  for (const s of [-1, 1]) {
    const frame = (a: number): XYZ => {
      const x = 4.37 + 3.47 * Math.cos(a)
      return [x * s, 11.21 + 2.34 * Math.sin(a) + 0.09 * (x - 4.37), -12.14 + 0.025 * x * x]
    }
    const arc = (a: number, d: number, n: number) => Array.from({ length: n + 1 }, (_, i) => frame(mix(a, d, i / n)))
    // 镜片比金丝框略凸，只有迎光的斜面留下一线冷色。
    glass.grid(
      44,
      13,
      (u, v) => {
        const x = 4.37 + 3.46 * v * Math.cos(u * tau),
          y = 11.21 + 2.33 * v * Math.sin(u * tau) + 0.09 * (x - 4.37)
        const sheen = (x - 4.37) * s + 0.67 * (y - 11.21)
        const flash = 0.48 * Math.exp(-((sheen + 1.91) ** 2) * 14) + 0.73 * Math.exp(-((sheen - 1.94) ** 2) * 13)
        glass.v(s * x, y, -12.14 + 0.025 * x * x - 0.19 * (1 - v * v), 0xb9dbdd, 0.11 + 0.69 * v * v + flash)
      },
      true,
      s < 0
    )
    b.line(c.metal, 0.164, arc(-0.24, Math.PI + 0.16, 18), 7)
    b.line(
      c.gold,
      0.089,
      arc(0.12, Math.PI + 0.13, 18).map(([x, y, z]) => [x, y + 0.063, z - 0.091]),
      6
    )
    b.line(c.copper, 0.104, arc(Math.PI + 0.11, tau - 0.18, 17), 6)
    b.line(
      c.glow,
      0.067,
      arc(4.63, 5.51, 8).map(([x, y, z]) => [x, y + 0.013, z - 0.056]),
      5
    )
    b.line(
      c.bright,
      0.071,
      arc(0.36, 0.86, 5).map(([x, y, z]) => [x * 0.964, y - 0.11, z - 0.103]),
      5
    )
    b.line(
      c.metal,
      0.107,
      [
        [s * 7.81, 11.69, -10.64],
        [s * 8.66, 11.76, -10.11],
        [s * 9.85, 11.71, -6.66],
        [s * 10.82, 10.86, -1.13],
        [s * 10.51, 9.69, 0.41],
      ],
      7,
      3
    )
    b.oval(c.gold, s * 8.24, 11.67, -10.46, 0.31, 0.164, 0.157, 8, 5)
    b.line(
      c.copper,
      0.087,
      [
        [s * 1.01, 10.81, -12.12],
        [s * 1.23, 10.61, -11.64],
        [s * 1.18, 10.43, -11.11],
      ],
      6
    )
    b.oval(c.fold, s * 1.127, 10.44, -11.04, 0.174, 0.519, 0.23, 8, 6, s * 0.23)
  }
  b.line(
    c.gold,
    0.107,
    [
      [-1.09, 11.86, -12.16],
      [-0.54, 12.05, -12.31],
      [0.54, 12.05, -12.31],
      [1.09, 11.86, -12.16],
    ],
    7,
    3
  )
  b.finish(pivot, '镜桥、琥珀框和金丝镜腿', cloth)
  const lenses = glass.finish(
    pivot,
    '镜片微光',
    new MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.114,
      depthWrite: false,
    })
  )
  lenses.castShadow = lenses.receiveShadow = false
  return (look: number) => {
    pivot.position.y = -0.37 * look
    pivot.position.z = -0.079 * look
  }
}

export function railPortrait(head: Group, b: Sculpt) {
  silver(b)
  peaked(b)
  return spectacles(head)
}
