import { Group, Quaternion, Vector3 } from 'three'
import { bendSurface, foreLength, grip, hand, upperLength } from '../limbs'
import { colors } from '../palette'
import { buckle, pelvisHeight, waistHeight } from '../outfit'
import { Sculpt, cloth, clothBuffer, cubic, joint, mix, smooth, type Section, type XYZ } from '../shape'
import { wristJoin } from './hands'
import { dye as c, sunrise } from './colors'

/** 乔姨的长裤、柔软裤脚和旧皮鞋。裤子前方保留熨烫过的中缝。 */
function trousers(base: Group, torso: Group) {
  const b = new Sculpt()
  for (const s of [-1, 1]) {
    const first = b.count
    const wool: Section[] = [
      [8.14, 6.61, 6.89],
      [9.69, 7.63, 7.28],
      [11.74, 7.38, 7.16],
      [13.93, 6.87, 6.68],
      [18.4, 6.63, 6.99],
      [27.01, 6.57, 7.42],
      [33.84, 6.56, 6.77],
      [38.84, 6.75, 6.98, 0, -0.94],
      [42.91, 7.31, 7.88, 0, -1.23],
      [46.81, 7, 7.48, 0, -1.62],
      [50.18, 7.19, 7.43, 0, -1.05],
      [62.61, 7.46, 8.52],
      [74.17, 8.86, 9.37],
      [81.27, 8.97, 10.48],
      [87.96, 8.02, 9.43],
    ]
    b.loft(c.dress, wool, 20, 2, (a, t, p) => {
      const pinch = Math.cos(5 * a + 11 * t) + 0.64 * Math.sin(7 * a - 18 * t)
      const wave = (1 - smooth(t / 0.35)) * 0.045 + 0.033 * Math.exp(-((t - 0.52) ** 2) * 208)
      p.z *= 1 + wave * pinch
      p.x *= 1 + wave * pinch
      p.y += wave * 12 * pinch
      return 0.85 + 0.08 * Math.sin(a * 4) + 0.083 * Math.cos(a * 2) + wave * 2.9 * pinch
    })
    for (const s2 of [-1, 1]) {
      const points = Array.from({ length: 24 }, (_, j) => {
        const t = 0.093 + (0.805 * j) / 23
        return [
          s2 * 0.17,
          cubic(wool as number[][], t, 0),
          cubic(wool as number[][], t, 4) + s2 * cubic(wool as number[][], t, 2),
        ] as XYZ
      })
      b.line(c.coat, 0.151, points, 5)
    }
    b.loft(
      c.trim,
      [
        [8.51, 7.09, 7.18],
        [9.32, 7.66, 7.49],
      ],
      18
    )
    b.loft(
      c.tip,
      [
        [0, 0.03, 0.03, 0, -5.24],
        [0.14, 5.84, 11.44, 0, -5.04],
        [2.67, 5.93, 11.76, 0, -5.03],
        [2.91, 5.71, 11.48, 0, -5.21],
      ],
      22
    )
    b.loft(
      c.edge,
      [
        [2.82, 5.78, 11.54, 0, -5.19],
        [4.61, 5.67, 11.29, 0, -5.16],
        [6.06, 5.37, 10.07, 0, -4.47],
        [7.28, 5.03, 8.51, 0, -2.61],
        [10.23, 4.87, 5.81, 0, 0.03],
        [13.71, 4.74, 5.54],
      ],
      22
    )
    b.loft(
      c.hide,
      [
        [2.69, 5.99, 11.81, 0, -5.029],
        [3.07, 5.89, 11.71, 0, -5.09],
      ],
      22
    )
    b.stroke(
      c.tip,
      [
        [-4.67, 5.6, -7.72, 0.97, 0.76],
        [-1.59, 7.59, -8.51, 1.31, 0.71],
        [1.71, 7.52, -8.61, 1.26, 0.68],
        [4.93, 5.47, -7.48, 0.96, 0.58],
      ],
      [0, 0, 1],
      9
    )
    b.oval(c.copper, s * 3.86, 6.98, -8.09, 0.88, 0.36, 0.91, 8, 6)
    b.transform(first, (p) => {
      const x = p.x,
        z = p.z,
        y = p.y,
        open = 1 - smooth((y - 28) / 57)
      const ox = s * (7.79 + open * 1.73)
      p.x = ox + x - s * (0.064 + 0.057 * open) * z
      p.z = z + s * 0.097 * x - s * 4.62 * open
      const taper = smooth((y - 68.23) / 10.36)
      p.x *= 1 - 0.114 * taper
      p.z *= 1 - 0.104 * taper
      p.y -= pelvisHeight
    })
  }
  const mesh = b.finish(base, '深蓝直筒裤、裤脚和棕皮鞋', cloth)
  // 送票时腰与上衣一起前倾，靠近膝盖的裤管仍然竖直。
  const { live, rest, positions } = clothBuffer(mesh)
  const origin = new Vector3(0, waistHeight - pelvisHeight, 0)
  const indices: number[] = [],
    weights: number[] = []
  for (let k = 0; k < rest.length; k += 3) {
    const t = smooth((rest[k + 1] + pelvisHeight - 58.87) / 17.91)
    if (t) {
      indices.push(k)
      weights.push(t)
    }
  }
  const v = new Vector3(),
    q = new Quaternion()
  return () => {
    for (let i = 0; i < indices.length; i++) {
      const k = indices[i],
        t = weights[i]
      q.identity().slerp(torso.quaternion, t)
      v.fromArray(rest, k).sub(origin).applyQuaternion(q).add(origin)
      v.y += t * (torso.position.y - origin.y)
      v.toArray(live, k)
    }
    positions.needsUpdate = true
  }
}

const pattern: Section[] = [
  [77.61, 18.79, 14.18],
  [81.27, 18.62, 13.93],
  [85.97, 18.01, 13.46],
  [92.81, 16.53, 12.34],
  [98.41, 15.77, 11.78],
  [106.21, 15.86, 12.39, 0, -0.37],
  [114.48, 16.96, 13.51, 0, -1.41],
  [118.84, 17.51, 13.17, 0, -1.39],
  [123.97, 17.72, 11.47, 0, -0.96],
  [127.21, 18.84, 9.38, 0, -0.46],
  [129.96, 17.11, 7.96],
  [131.28, 11.61, 7.13],
  [132.66, 5.74, 5.67],
]

function front(x: number, y: number) {
  let i = 0
  while (i < pattern.length - 2 && pattern[i + 1][0] < y) i++
  const t = (i + smoothLinear((y - pattern[i][0]) / (pattern[i + 1][0] - pattern[i][0]))) / (pattern.length - 1)
  const rx = cubic(pattern as number[][], t, 1),
    rz = cubic(pattern as number[][], t, 2)
  return cubic(pattern as number[][], t, 4) - rz * Math.sqrt(Math.max(0.02, 1 - (x / rx) ** 2))
}

function smoothLinear(v: number) {
  return Math.max(0, Math.min(1, v))
}

function jacket(b: Sculpt) {
  b.loft(
    c.skin,
    [
      [126.48, 5.77, 5.4],
      [131.51, 5.32, 5.35],
      [135.31, 5.04, 4.59, 0, -0.47],
      [142.68, 5.11, 5.14, 0, -1.28],
    ],
    22
  )
  b.loft(c.coat, pattern, 32, 2, (a, t, p) => {
    const press = 0.23 * Math.cos(a * 12 + t * 7.61) + 0.31 * Math.sin(a * 6 + t * 3.41)
    const f = smooth((0.31 - t) / 0.289)
    p.y -= f * (1.38 + 2.01 * Math.cos(a) + 0.98 * press)
    p.x *= 1 + 0.056 * press
    p.z *= 1 + 0.033 * press
    return 0.77 + 0.21 * t + 0.153 * press
  })
  b.loft(
    c.trim,
    [
      [92.73, 16.99, 12.89],
      [96.44, 16.34, 12.47],
    ],
    28
  )
  b.loft(
    c.edge,
    [
      [93.27, 17.01, 12.97],
      [96.41, 16.41, 12.59],
    ],
    28
  )
  buckle(b, -1.76, 94.82, -13.21, 2.38, 1.96, -1)
  b.line(
    c.trim,
    0.144,
    Array.from({ length: 18 }, (_, i) => {
      const y = 79.37 + 1.93 * i
      return [1.91, y, front(1.91, y) - 0.23]
    }),
    6
  )
  // 双排包铜扣，翻领下两颗靠近腰线，最下面的衣摆压线随身体一起俯动。
  for (const s of [-1, 1]) {
    for (const y of [84.46, 90.13, 100.51, 106.27, 112.51, 118.61]) {
      const x = s * (4.42 + Math.max(0, y - 100) * 0.036),
        z = front(x, y) - 0.24
      b.oval(c.trim, x, y, z, 1.19, 1.19, 0.47, 10, 7)
        .oval(c.copper, x, y, z - 0.23, 1.036, 1.036, 0.55, 10, 7)
        .oval(c.gold, x, y, z - 0.57, 0.843, 0.843, 0.34, 10, 6)
        .oval(c.bright, x + 0.173, y + 0.323, z - 0.849, 0.26, 0.23, 0.09, 7, 5)
    }
    const panel = (low: number, high: number, pocket: number) => {
      b.grid(
        8,
        3,
        (u, v) => {
          const x = s * (7.18 + u * 6.79),
            y = mix(low, high, v) + u * 0.82
          b.v(x, y, front(x, y) - 0.39 - 0.47 * v, pocket, v * 0.19 + 0.8)
        },
        false,
        s > 0
      )
      const line: XYZ[] = Array.from({ length: 11 }, (_, j) => {
        const x = s * (7.18 + j * 0.679),
          y = low + j * 0.082
        return [x, y, front(x, y) - 0.54]
      })
      b.line(c.trim, 0.171, line, 5)
      const x = 10.4 * s,
        y = low + 1.73
      b.oval(c.gold, x, y, front(x, y) - 1.21, 0.55, 0.51, 0.21, 8, 5)
    }
    panel(86.21, 89.43, c.indigo)
    panel(114.3, 117.36, c.dust)
    b.stroke(
      c.trim,
      [
        [s * 6.31, 131.83, -1.97, 0.41, 0.69],
        [s * 10.51, 131.87, -1.77, 2.31, 0.72],
        [s * 15.61, 130.23, -1.31, 2.46, 0.83],
        [s * 18.96, 129.36, -0.77, 1.89, 0.81],
      ],
      [0, 0, 1],
      10,
      3
    )
    b.oval(c.gold, s * 9.54, 132.54, -1.77, 0.91, 0.26, 0.91, 8, 6)
    for (let i = 0; i < 2; ++i) {
      const x = 14.32 + i * 1.38
      b.line(
        i ? c.gold : c.glow,
        0.186,
        [
          [s * x, 130.93 - i * 0.31, -3.78],
          [s * (x + 0.25), 131.47 - i * 0.38, -1.61],
          [s * (x + 0.46), 131.05 - i * 0.37, 0.67],
        ],
        6
      )
    }
  }
  b.loft(
    c.wool,
    [
      [128.21, 7.22, 6.72],
      [132.57, 6.18, 5.89, 0, -0.28],
      [135.65, 5.16, 4.97, 0, -0.52],
    ],
    23
  )
  b.grid(
    10,
    14,
    (u, v) => {
      const x = (u - 0.5) * 11.74 * (0.14 + 0.86 * v),
        y = 113.7 + v * 18.81
      b.v(x, y, front(x, y) - 0.57, c.wool, 0.94 + 0.061 * Math.cos(24 * u))
    },
    false,
    true
  )
  for (const s of [-1, 1]) {
    const edge = (u: number, v: number): XYZ => {
      const y = 111.83 + 20.42 * v
      const notch = 1.44 * smooth((v - 0.576) / 0.073) * (1 - smooth((v - 0.647) / 0.072))
      const inner = 5.56 * v + 0.47
      const outer = 6.62 * v + 0.61 + 5.73 * Math.sin(v * Math.PI) - notch
      const x = s * mix(inner, outer, u)
      return [x, y, front(x, y) - 0.93 - 0.54 * Math.sin(u * Math.PI)]
    }
    b.grid(
      5,
      24,
      (u, v) => {
        b.v(...edge(u, v), u < 0.51 ? c.indigo : c.dress, 0.94 - 0.077 * (1 - u))
      },
      false,
      s > 0
    )
    b.line(
      c.piping,
      0.108,
      Array.from({ length: 25 }, (_, j) => edge(0.021, j / 24)),
      5
    )
    b.stroke(
      c.fold,
      [
        [s * 0.61, 133.41, -5.87, 1.07, 0.38],
        [s * 2.44, 131.44, -7.68, 2.34, 0.83],
        [s * 4.26, 128.91, -9.41, 2.14, 0.68],
        [s * 5.19, 125.71, -11.31, 0.08, 0.04],
      ],
      [1, 0, 0],
      8
    )
    b.stroke(
      c.sash,
      [
        [s * 3.02, 133.59, -6.27, 1.19, 0.71],
        [s * 2.47, 131.36, -8.41, 2.07, 0.76],
        [s * 1.26, 128.47, -10.51, 1.93, 0.78],
        [s * 0.31, 127.13, -11.36, 1.91, 0.73],
      ],
      [1, 0, 0],
      9,
      3
    )
  }
  b.stroke(
    c.sash,
    [
      [0, 127.73, -11.81, 1.37, 0.81],
      [-0.91, 124.61, -13.86, 1.99, 0.89],
      [-1.12, 121.83, -15.37, 2.39, 0.69],
      [0.01, 118.16, -16.13, 1.71, 0.56],
      [0.34, 115.34, -15.81, 0.06, 0.02],
    ],
    [1, 0, 0],
    9,
    3
  )
  b.stroke(
    c.scarlet,
    [
      [0.11, 127.73, -12.24, 1.33, 0.79],
      [1.73, 125.76, -13.04, 2.11, 0.94],
      [3.83, 123.67, -14.42, 2.37, 1.01],
      [3.71, 120.17, -15.43, 1.09, 0.71],
      [3.42, 118.64, -15.24, 0.037, 0.023],
    ],
    [1, 0, 0],
    9,
    3
  )
  b.oval(c.claret, 0.02, 127.33, -12.69, 2.36, 1.91, 1.38, 12, 7, 0.21)
    .oval(c.gold, 0, 127.36, -13.79, 1.12, 1.23, 0.56, 10, 7)
    .oval(0x417c7d, 0, 127.46, -14.01, 0.81, 0.94, 0.46, 10, 6)
    .oval(c.bright, 0.22, 127.77, -14.37, 0.26, 0.26, 0.11, 7, 5)
  // 左襟的双轨徽与两根票夹签笔。
  const id = b.count
  b.box(c.trim, -10.31, 120.31, -12.11, 3.54, 1.43, 0.31, 0.26, 16).box(
    c.metal,
    -10.31,
    120.31,
    -12.32,
    3.43,
    1.29,
    0.29,
    0.26,
    16
  )
  sunrise(b, -10.31, 120.37, -12.66, 1.27)
  b.transform(id, (p) => {
    p.z -= 0.51 * (p.x + 10.31)
    p.z += 0.24 * (p.y - 120.31)
  })
  for (let i = 0; i < 2; ++i) {
    const x = -13.43 + i * 1.21,
      z = front(x, 119.24)
    b.loft(
      i ? c.copper : c.edge,
      [
        [116.51, 0.49, 0.5, x, z - 0.27],
        [121.08, 0.46, 0.49, x, z - 0.27],
      ],
      8
    )
    b.oval(c.gold, x, 121.17, z - 0.27, 0.49, 0.33, 0.51, 7, 5)
  }
}

function ticketBag(torso: Group) {
  const b = new Sculpt()
  const path: XYZ[] = [
    [-18.54, 91.74, 4.71],
    [-13.73, 101.41, 8.32],
    [-4.72, 111.06, 12.89],
    [4.78, 120.32, 11.97],
    [11.73, 128.32, 7.34],
    [13.81, 131.46, 1.76],
    [13.64, 131.61, -1.82],
    [13.26, 129.31, -7.91],
    [10.64, 122.91, -12.11],
    [6.64, 115.91, -14.84],
    [1.73, 109.41, -15.03],
    [-4.61, 104.16, -13.84],
    [-13.47, 96.31, -9.54],
    [-21.08, 91.51, -4.91],
  ]
  b.stroke(
    c.edge,
    path.map((p) => [...p, 1.93, 0.61]),
    [1, 1, 0],
    9,
    3
  )
  b.stroke(
    c.hide,
    path.map(([x, y, z]) => [x, y + 0.16, z + (z > 0 ? 0.36 : -0.36), 1.69, 0.41]),
    [1, 1, 0],
    9,
    3
  )
  for (const s of [-1, 1]) {
    b.line(
      c.cord,
      0.073,
      path.map(([x, y, z]) => [x + s * 0.94, y - s * 1.05, z + (z > 0 ? 0.57 : -0.71)]),
      5,
      3
    )
  }
  const first = b.count
  buckle(b, 0, 0, 0, 2.016, 1.73, -1)
  b.transform(first, (p) => {
    const x = p.x,
      y = p.y
    p.x = 0.87 * x + 0.52 * y + 9.54
    p.y = -0.52 * x + 0.87 * y + 121.18
    p.z += -13.98 + 0.51 * y + 0.26 * x
  })
  b.finish(torso, '售票袋斜肩带', cloth).position.y = -waistHeight
  const bag = joint(torso, '列车票袋', -21.42, 91.31 - waistHeight, 0.86)
  const p = new Sculpt()
  p.box(c.edge, 0, -9.04, 0.41, 12.17, 9.62, 4.43, 1.27, 26)
    .box(c.hide, 0, -9.43, -0.11, 11.96, 9.16, 4.54, 0.87, 26)
    .box(c.wax, 0, -9.83, -4.74, 11.51, 8.04, 0.94, 0.81, 26)
    .box(c.edge, 0, -5.01, -5.61, 11.62, 4.08, 0.71, 0.67, 26)
    .box(c.hide, 0, -4.89, -5.87, 11.52, 3.91, 0.73, 0.61, 26)
  for (const s of [-1, 1]) {
    const x = 7.49 * s
    p.box(c.edge, x, -10.33, -6.44, 1.23, 6.21, 0.46, 0.37, 16).box(
      c.hide,
      x,
      -10.33,
      -6.76,
      0.98,
      5.97,
      0.37,
      0.31,
      16
    )
    buckle(p, x, -11.31, -7.33, 1.41, 1.27, -1)
    p.oval(c.copper, x, -6.12, -7.07, 0.54, 0.56, 0.27, 7, 5)
    p.line(
      c.cord,
      0.079,
      [
        [s * 10.76, -2.09, -6.54],
        [s * 10.72, -7.4, -6.56],
        [s * 9.47, -8.2, -6.62],
        [s * 1.18, -8.26, -6.62],
      ],
      5
    )
  }
  p.box(c.edge, 1.67, 0.67, 0.23, 8.29, 0.87, 2.14, 0.36, 20).box(
    c.hide,
    1.67,
    0.88,
    -1.34,
    8.23,
    0.83,
    0.62,
    0.27,
    20
  )
  p.line(
    c.cord,
    0.089,
    [
      [-6.3, 1.07, -1.96],
      [1.68, 1.07, -1.96],
      [9.63, 1.07, -1.96],
    ],
    5
  )
  for (let i = 0; i < 5; i++) {
    const start = p.count
    p.box(i % 2 ? c.fold : c.wool, 0, 0, 0, 5.67, 3.79, 0.144, 0.071, 12).box(
      c.sash,
      4.76,
      1.38,
      -0.16,
      0.11,
      2.19,
      0.057,
      0.032,
      8
    )
    p.transform(start, (v) => {
      const x = v.x,
        y = v.y,
        a = 0.33 - i * 0.176
      v.x = x * Math.cos(a) - y * Math.sin(a) + 0.11 + i * 0.84
      v.y = x * Math.sin(a) + y * Math.cos(a) - i * 0.143
      v.z += 1.23 - i * 0.487
    })
  }
  sunrise(p, 0, -5.32, -6.69, 2.09, false)
  p.finish(bag, '搭扣、备用客票和皮面压花', cloth)
  return bag
}

export function railUniform(pelvis: Group, torso: Group) {
  const b = new Sculpt()
  jacket(b)
  b.finish(torso, '双排扣靛青铁路制服', cloth).position.y = -waistHeight
  const bag = ticketBag(torso)
  const hem = trousers(pelvis, torso)
  return (time: number, lean: number) => {
    hem()
    bag.rotation.set(
      0.034 + 0.024 * Math.sin(time * 1.62) + 0.116 * lean,
      1.08 + 0.029 * Math.cos(time * 1.6),
      -0.074 + 0.086 * lean,
      'YXZ'
    )
  }
}

export function railArm(torso: Group, s: number) {
  const side = s < 0 ? '左' : '右'
  const shoulder = joint(torso, side + '肩', s * 17.82, 126.41 - waistHeight, 0.16)
  const elbow = joint(shoulder, side + '肘', 0, -upperLength, 0)
  const wrist = joint(elbow, side + '腕', 0, -foreLength, 0)
  const socket = joint(wrist, side + '手道具锚点', -s * 3.08, -7.03, -0.74)
  socket.scale.setScalar(100)
  const b = new Sculpt(),
    fore = new Sculpt(),
    palm = new Sculpt()
  b.loft(
    c.coat,
    [
      [-44.73, 3.89, 4.03],
      [-42.21, 4.27, 4.68],
      [-38.61, 4.94, 5.37],
      [-33.91, 5.61, 5.74],
      [-30.41, 5.46, 5.41],
      [-28.46, 5.28, 5.37],
      [-27.43, 5.36, 5.42],
      [-26.53, 5.31, 5.46],
      [-25.41, 5.34, 5.39],
      [-24.16, 5.42, 5.51],
      [-22.37, 5.78, 5.94],
      [-19.75, 5.91, 6.01],
      [-12.18, 6.34, 6.45],
      [-6.74, 6.73, 6.87],
      [-2.81, 6.41, 6.81],
      [1.81, 5.49, 5.61],
      [4.17, 3.11, 3.26],
      [5.16, 0.01, 0.01],
    ],
    16,
    1,
    (a, t, p) => {
      const f = 0.059 * Math.sin(a * 5 + 0.42 + t * 4.11)
      p.x *= 1 + f
      return 0.75 + 0.27 * t + f
    }
  )
  const sleeve = b.count
  b.loft(
    c.trim,
    [
      [-14.09, 6.61, 6.72],
      [-10.67, 6.88, 6.98],
    ],
    16
  )
  for (let i = 0; i < 2; ++i) {
    const y = -13.67 + 2.13 * i
    b.loft(
      c.gold,
      [
        [y, 6.76 + i * 0.21, 6.91 + i * 0.22],
        [y + 0.44, 6.79 + i * 0.21, 6.93 + i * 0.22],
      ],
      16
    )
  }
  fore.loft(
    c.wool,
    [
      [-22.08, 2.17, 2.44],
      [-21.76, 3.39, 3.71],
      [-16.45, 4.72, 4.71],
    ],
    16
  )
  fore.loft(
    c.trim,
    [
      [-20.47, 4.15, 4.31],
      [-14.73, 5.19, 5.27],
    ],
    16
  )
  fore.loft(
    c.gold,
    [
      [-19.76, 4.37, 4.53],
      [-19.21, 4.49, 4.61],
    ],
    16
  )
  fore.loft(
    c.copper,
    [
      [-18.71, 4.6, 4.69],
      [-18.35, 4.61, 4.74],
    ],
    16
  )
  for (let i = 0; i < 2; i++)
    fore.oval(c.gold, s * (4.39 + i * 0.32), -18.27 + i * 1.96, -0.41, 0.57, 0.67, 0.67, 8, 6)
  fore.finish(elbow, side + '双道袖箍')
  const curve = bendSurface(b.finish(shoulder, side + '铁路制服袖'), elbow, upperLength, sleeve, 7.82)
  hand(palm, colors.conductor, s)
  const mesh = palm.finish(wrist, side + '手')
  const close = grip(mesh, colors.conductor, s)
  const join = wristJoin(mesh, wrist)
  const bend = () => {
    curve()
    join()
  }
  return { s, shoulder, elbow, wrist, socket, bend, close }
}
