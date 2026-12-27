import { Group } from 'three'
import { parcel as dye, postMark, wax } from './mail'
import { bendSurface, foreLength, grip, hand, upperLength } from './limbs'
import { buckle, pelvisHeight, waistHeight } from './outfit'
import { colors, metal } from './palette'
import { Sculpt, cloth, clothBuffer, joint, mix, smooth, tau, type XYZ } from './shape'

const palette = colors.postwoman

function overcoat(b: Sculpt) {
  const c = palette
  b.loft(
    c.skin,
    [
      [126, 6.41, 5.84],
      [130.1, 5.48, 5.23],
      [136, 4.59, 4.36, 0, -0.47],
      [142, 5.52, 5.23, 0, -1.34],
    ],
    18
  )
  b.loft(
    c.coat,
    [
      [86.4, 17.13, 13.07],
      [92.31, 14.61, 11.31],
      [97.28, 12.58, 9.43],
      [104.37, 12.62, 9.79],
      [112.26, 14.91, 11.36, 0, -1.08],
      [117.66, 16.33, 12.51, 0, -1.54],
      [121.18, 16.51, 11.57, 0, -1.38],
      [125.66, 16.96, 9.91, 0, -0.46],
      [129.46, 15.77, 8.06],
      [132.41, 9.41, 6.52],
      [133.11, 4.72, 5.18],
    ],
    24,
    2,
    (a, t, p) => {
      const f = Math.sin(a * 9 + t * 2.7) * 0.49 + Math.cos(a * 4 - 0.6) * 0.51
      p.x *= 1 + 0.044 * f + 0.091 * smooth((0.27 - t) / 0.269)
      p.z *= 1 + 0.033 * f + 0.143 * smooth((0.27 - t) / 0.269)
      p.y -= smooth((0.24 - t) * 5) * (2.18 + 1.54 * Math.cos(a) - 0.61 * f)
      return 0.81 + 0.17 * t + 0.083 * f
    }
  )
  b.loft(
    c.trim,
    [
      [94.16, 14.81, 10.96],
      [98.41, 13.61, 10.78],
    ],
    24
  )
  b.loft(
    dye.band,
    [
      [94.83, 14.84, 11.16],
      [98.41, 13.84, 11.1],
    ],
    24
  )
  buckle(b, -1.71, 96.53, -11.39, 2.38, 1.81, -1)
  // 旧棉衬衣、领撑和三角形翻领都有厚度，近景可以看到细绳结压在领面上。
  b.loft(
    dye.cream,
    [
      [128.44, 7.37, 6.44],
      [131.82, 7.43, 6.42],
      [135.41, 5.42, 5.11, 0, -0.48],
    ],
    22
  )
  b.loft(
    dye.brass,
    [
      [134.11, 6.04, 5.66, 0, -0.41],
      [134.39, 5.96, 5.61, 0, -0.41],
    ],
    22
  )
  const front = (y: number) => (y > 118 ? -14.19 + (y - 118) * 0.48 : -14.19 + (118 - y) * 0.238)
  b.grid(
    14,
    13,
    (u, v) => {
      const y = 114.71 + 19.57 * v,
        x = (u - 0.5) * (12.81 - 2.41 * smooth((v - 0.81) / 0.19)) * v ** 0.63
      b.v(x, y, front(y) - 0.61 + 0.022 * x * x, dye.cream, 0.93 + 0.06 * Math.cos(21.3 * u))
    },
    false,
    true
  )
  for (const s of [-1, 1]) {
    const path = (u: number, v: number): XYZ => {
      const y = 111.84 + v * 21.31
      const notch = 1.61 * smooth((v - 0.59) / 0.08) * (1 - smooth((v - 0.67) / 0.05))
      const inner = 6.01 * v + 0.31
      const outer = 6.63 * v + 1.24 + 4.21 * Math.sin(v * Math.PI) - notch
      const x = s * mix(inner, outer, u)
      return [x, y, front(y) - 1.01 + 0.022 * x * x - 0.48 * Math.sin(u * Math.PI)]
    }
    b.grid(
      6,
      17,
      (u, t) => {
        b.v(...path(u, t), u < 0.43 ? c.trim : c.dress, 0.81 + 0.21 * u)
      },
      false,
      s > 0
    )
    b.line(
      dye.brass,
      0.119,
      Array.from({ length: 18 }, (_, i) => path(0.014, i / 17)),
      5
    )
    b.stroke(
      dye.paper,
      [
        [s * 1.43, 134.31, -5.88, 0.97, 0.56],
        [s * 2.83, 132.16, -7.76, 2.71, 0.66],
        [s * 3.96, 130.23, -9.41, 2.26, 0.59],
        [s * 4.81, 127.33, -11.12, 0.14, 0.12],
      ],
      [1, 0, 0],
      7
    )
    for (let i = 0; i < 3; i++) {
      const y = 101.17 + i * 5.11,
        x = s * (4.44 + 0.36 * i)
      const z = front(y) + x * x * 0.021 - 0.47
      b.oval(dye.aged, x, y, z, 0.94, 1.02, 0.37, 9, 6)
        .oval(metal.gold, x + 0.05, y + 0.08, z - 0.21, 0.81, 0.81, 0.33, 9, 6)
        .oval(dye.glow, x + 0.21, y + 0.34, z - 0.51, 0.29, 0.26, 0.09, 7, 5)
    }
    b.stroke(
      c.trim,
      [
        [s * 6.86, 131.67, -1.82, 0.81, 0.51],
        [s * 11.41, 130.92, -1.41, 2.77, 0.98],
        [s * 15.46, 129.78, -1.11, 2.36, 0.63],
        [s * 18.31, 128.76, -0.87, 1.79, 0.49],
      ],
      [0, 0, 1],
      8
    )
    b.oval(dye.brass, s * 10.47, 131.82, -1.58, 0.81, 0.29, 0.85, 8, 5)
    b.line(
      dye.brass,
      0.116,
      [
        [s * 9.44, 130.9, -3.49],
        [s * 11.87, 130.58, -4.21],
        [s * 15.46, 129.44, -3.48],
        [s * 17.91, 128.8, -2.61],
      ],
      5
    )
  }
  for (const s of [-1, 1]) {
    b.stroke(
      c.sash,
      [
        [s * 0.34, 128.64, -11.37, 1.11, 0.47],
        [s * 2.46, 126.57, -11.97, 1.94, 0.83],
        [s * 3.84, 124.83, -12.74, 2.43, 0.68],
        [s * 4.51, 123.51, -13.21, 1.56, 0.36],
      ],
      [0, 1, 0],
      8
    )
  }
  b.stroke(
    dye.red,
    [
      [0.17, 127.88, -11.44, 1.37, 0.54],
      [-0.47, 123.76, -13.47, 1.74, 0.61],
      [-1.17, 119.71, -14.91, 2.22, 0.56],
      [-0.44, 116.68, -15.27, 1.94, 0.51],
      [0.23, 114.72, -15.24, 0.036, 0.027],
    ],
    [1, 0, 0],
    9
  )
  b.oval(dye.wine, 0.04, 127.38, -11.87, 1.79, 1.72, 1.06, 10, 7)
    .oval(metal.gold, 0.08, 127.61, -12.49, 1.36, 1.42, 0.61, 10, 7)
    .oval(0x5ca894, 0.11, 127.69, -12.88, 0.83, 0.88, 0.57, 9, 6)
    .oval(dye.cream, 0.33, 127.97, -13.37, 0.23, 0.26, 0.15, 6, 5)
  // 左襟的旧邮徽与外露的金属钢笔帽。
  const mark = b.count
  b.box(c.trim, -10.19, 117.73, -11.63, 3.54, 1.61, 0.39, 0.2).box(
    c.coat,
    -10.19,
    117.86,
    -11.88,
    3.38,
    1.37,
    0.44,
    0.19
  )
  postMark(b, -10.21, 117.89, -12.43, 1.79)
  b.loft(
    0x172b32,
    [
      [118.49, 0.62, 0.68, -12.21, -11.58],
      [123.9, 0.57, 0.64, -12.21, -11.58],
    ],
    9
  )
  b.loft(
    metal.gold,
    [
      [123.43, 0.63, 0.66, -12.21, -11.31],
      [124.16, 0.41, 0.42, -12.21, -11.31],
      [124.31, 0.04, 0.04, -12.21, -11.31],
    ],
    9
  )
  b.line(
    dye.glow,
    0.105,
    [
      [-12.21, 123.81, -11.64],
      [-12.21, 123.29, -11.98],
      [-12.21, 120.76, -12.03],
    ],
    5
  )
  b.transform(mark, (p) => {
    p.z -= 0.46 * (p.x + 10.21)
    p.z += 0.16 * Math.max(0, p.y - 119)
  })
}

function crossbody(b: Sculpt) {
  const points: XYZ[] = [
    [-16.81, 95.14, 6.11],
    [-12.14, 102.11, 9.01],
    [-3.87, 111.01, 11.47],
    [5.16, 121.23, 10.24],
    [10.33, 127.35, 6.47],
    [12.81, 130.82, 2.84],
    [12.31, 131.32, -2.16],
    [10.61, 127.59, -8.22],
    [7.14, 120.69, -13.21],
    [4.16, 116.23, -14.68],
    [-1.64, 110.32, -14.51],
    [-7.61, 103.39, -10.54],
    [-13.55, 97.33, -6.59],
    [-18.27, 92.88, -4.36],
  ]
  b.stroke(
    dye.band,
    points.map((p) => [...p, 1.71, 0.51]),
    [1, 1, 0],
    8,
    3
  )
  b.stroke(
    dye.hide,
    points.map(([x, y, z]) => [x, y + 0.16, z + (z > 0 ? 0.31 : -0.29), 1.41, 0.42]),
    [1, 1, 0],
    8,
    3
  )
  b.line(
    dye.brass,
    0.073,
    points.map(([x, y, z]) => [x - 0.79, y + 0.76, z + (z > 0 ? 0.54 : -0.61)]),
    5,
    3
  )
  const first = b.count
  buckle(b, 0, 0, 0, 1.91, 1.43, -1)
  b.transform(first, (p) => {
    const x = p.x,
      y = p.y
    p.x = x * 0.81 + y * 0.59 + 8.54
    p.y = -x * 0.59 + y * 0.81 + 123.16
    p.z += -12.91 + y * 0.64
  })
}

function satchel(pelvis: Group) {
  const anchor = joint(pelvis, '暗红色邮包', -20.4, 10.76, 1.46)
  const b = new Sculpt()
  b.box(dye.wine, 0, -10.14, 0.14, 13.64, 9.81, 4.68, 1.26, 24)
    .box(dye.red, 0, -10.66, -0.41, 13.26, 9.46, 4.76, 0.91, 24)
    .box(dye.wine, 0, -6.37, -4.33, 13.69, 5.36, 1.31, 0.78, 24)
    .box(dye.scarlet, 0, -6.26, -4.82, 13.28, 5.03, 1.14, 0.78, 24)
  for (const s of [-1, 1]) {
    b.box(dye.band, s * 9.36, -11.33, -5.61, 1.44, 7.54, 0.82, 0.41).box(
      dye.hide,
      s * 9.36,
      -10.83,
      -6.16,
      1.01,
      6.87,
      0.53,
      0.37
    )
    buckle(b, s * 9.36, -12.49, -6.88, 1.46, 1.51, -1)
    b.oval(metal.gold, s * 9.36, -6.47, -6.78, 0.41, 0.41, 0.23, 7, 5)
    b.line(
      dye.brass,
      0.116,
      [
        [s * 12.61, -1.87, -5.66],
        [s * 12.53, -9.41, -5.74],
        [s * 10.27, -10.59, -5.92],
        [s * 4.61, -10.58, -6.04],
      ],
      5
    )
  }
  postMark(b, 0, -6.87, -6.06, 2.79)
  for (let i = 0; i < 3; i++) {
    const start = b.count
    b.box(i === 2 ? dye.paper : dye.fold, 0, 0, 0, 7.63, 4.44, 0.22, 0.11, 16)
    b.line(
      dye.aged,
      0.071,
      [
        [-7.48, 4.42, -0.28],
        [0, -0.41, -0.31],
        [7.48, 4.41, -0.28],
      ],
      5
    )
    if (i === 2) wax(b, 0, -0.49, -0.41, 0.84)
    b.transform(start, (p) => {
      const x = p.x,
        y = p.y,
        a = 0.11 - i * 0.19
      p.x = x * Math.cos(a) - y * Math.sin(a) - 3.62 + i * 2.62
      p.y = x * Math.sin(a) + y * Math.cos(a) + 0.11 - i * 0.49
      p.z += 1.46 - i * 1.49
    })
  }
  b.finish(anchor, '信笺与皮革搭袢', cloth)
  return anchor
}

function skirt(pelvis: Group) {
  const b = new Sculpt()
  const c = palette
  const p = (a: number, t: number): XYZ => {
    const wave = Math.cos(a * 13 + t * 0.91) + 0.39 * Math.sin(a * 6 + t * 1.42)
    const r = t * (13.81 + 1.63 * wave)
    return [
      Math.sin(a) * (14.07 + r),
      93.54 - t * 66.23 + t * t * (1.46 * wave - 0.71 * Math.cos(a * 4)),
      Math.cos(a) * (10.53 + r),
    ]
  }
  for (const [a, d, col] of [
    [0, 0.81, c.dress],
    [0.81, 0.83, dye.brass],
    [0.83, 0.92, c.trim],
    [0.92, 0.93, dye.green],
    [0.93, 1, c.trim],
  ]) {
    b.grid(
      52,
      a === 0 ? 8 : 1,
      (s, u) => {
        const t = mix(a, d, u)
        b.v(...p(s * tau, t), col, 0.72 + 0.21 * t + 0.116 * Math.cos(s * tau * 13 + t * 0.91))
      },
      true,
      true
    )
  }
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * tau
    const arc = [p(a - 0.12, 0.864), p(a, 0.89), p(a + 0.12, 0.864)]
    b.line(
      dye.green,
      0.154,
      arc.map(([x, y, z]) => [x * 1.01, y, z * 1.01]),
      5,
      2
    )
  }
  const mesh = b.finish(pelvis, '海水色百褶长裙', cloth)
  mesh.position.y = -pelvisHeight
  const { live, rest, positions } = clothBuffer(mesh, 6)
  return (time: number, lean: number) => {
    for (let k = 0; k < rest.length; k += 3) {
      const w = smooth((83 - rest[k + 1]) / 58)
      const phase = time * 1.71 + rest[k] * 0.11
      live[k] = rest[k] - w * (1.29 + 0.79 * Math.sin(phase))
      live[k + 1] = rest[k + 1] + w * (0.56 + 0.51 * Math.cos(phase))
      live[k + 2] = rest[k + 2] + w * (1.37 * lean + 0.61 * Math.cos(phase + 0.13))
    }
    positions.needsUpdate = true
  }
}

function boots(pelvis: Group) {
  const b = new Sculpt()
  for (const s of [-1, 1]) {
    const first = b.count
    b.loft(
      0x213d46,
      [
        [8.61, 3.54, 3.67],
        [18.21, 3.89, 4.08],
        [32.87, 5.47, 5.48],
        [47.1, 5.12, 5.1],
        [81, 6.43, 6.21],
      ],
      14
    )
    b.loft(
      dye.band,
      [
        [0, 0.03, 0.03, 0, -4.1],
        [0.21, 5.67, 10.94, 0, -4.21],
        [2.67, 5.77, 11.08, 0, -4.21],
      ],
      14
    )
    b.loft(
      0x503736,
      [
        [2.44, 5.63, 10.93, 0, -4.21],
        [6.68, 5.21, 9.74, 0, -3.86],
        [10.23, 4.53, 6.13, 0, -1.61],
        [16.28, 4.77, 5.36],
        [21.21, 5.61, 5.76],
        [22.64, 4.16, 4.31],
      ],
      14
    )
    b.loft(
      dye.hide,
      [
        [16.31, 5.46, 5.73],
        [20.41, 5.74, 6.12],
      ],
      14
    )
    b.loft(
      dye.brass,
      [
        [19.46, 5.83, 6.22],
        [20.03, 5.74, 6.12],
      ],
      14
    )
    b.oval(dye.glow, s * 5.31, 17.61, -1.04, 0.71, 0.83, 0.54, 8, 5)
    b.transform(first, (p) => {
      const x = p.x,
        z = p.z
      p.x = x + 7.61 * s - 0.093 * s * z
      p.z = z + 0.093 * s * x - 3.31 * s
      p.y -= pelvisHeight
    })
  }
  b.finish(pelvis, '旧皮鞋与袜套')
}

export function postUniform(pelvis: Group, torso: Group) {
  const b = new Sculpt()
  overcoat(b)
  crossbody(b)
  b.finish(torso, '铜章制服与领结', cloth).position.y = -waistHeight
  const bag = satchel(pelvis)
  const hem = skirt(pelvis)
  boots(pelvis)
  return (time: number, lean: number) => {
    hem(time, lean)
    bag.rotation.set(
      -0.012 + 0.019 * Math.cos(time * 2.36),
      1.03 + 0.029 * Math.sin(time * 1.91),
      -0.094 + 0.061 * lean,
      'YXZ'
    )
  }
}

export function postArm(torso: Group, s: number, scale: number) {
  const side = s < 0 ? '左' : '右'
  const shoulder = joint(torso, side + '肩', s * 16.43, 126.67 - waistHeight, 0.04)
  const elbow = joint(shoulder, side + '肘', 0, -upperLength, 0)
  const wrist = joint(elbow, side + '腕', 0, -foreLength, 0)
  const socket = joint(wrist, side + '手道具锚点', -s * 3.08, -7.03, -0.74)
  socket.scale.setScalar(100 / scale)
  const b = new Sculpt(),
    fore = new Sculpt()
  b.loft(
    palette.coat,
    [
      [-44.81, 3.53, 3.77],
      [-42.21, 3.91, 4.01],
      [-38.61, 4.88, 5.04],
      [-33.91, 5.41, 5.16],
      [-30.41, 5.27, 5.29],
      [-28.46, 5.13, 5.26],
      [-27.43, 5.16, 5.21],
      [-26.53, 5.14, 5.21],
      [-25.41, 5.11, 5.21],
      [-24.16, 5.12, 5.23],
      [-22.37, 5.19, 5.46],
      [-19.75, 5.17, 5.52],
      [-12.18, 5.47, 6.01],
      [-6.74, 5.73, 6.66],
      [-2.81, 5.83, 6.12],
      [1.84, 5.03, 5.41],
      [4.18, 2.77, 2.73],
      [5.21, 0.02, 0.03],
    ],
    16,
    1,
    (a, t, p) => {
      const f = 0.08 * Math.sin(a * 5 + 0.42 + t * 4.11)
      p.x *= 1 + f
      return 0.82 + 0.21 * t + f
    }
  )
  const sleeve = b.count
  b.loft(
    dye.deep,
    [
      [-15.72, 5.71, 6.22],
      [-13.18, 5.87, 6.42],
    ],
    16
  )
  b.loft(
    dye.brass,
    [
      [-14.64, 5.91, 6.46],
      [-14.16, 5.93, 6.52],
    ],
    16
  )
  fore.loft(
    palette.skin,
    [
      [-25.12, 0.04, 0.04],
      [-24.41, 2.21, 2.31],
      [-21.45, 2.47, 2.85],
      [-17.01, 3.13, 3.28],
      [-14.46, 3.57, 3.48],
    ],
    14
  )
  fore.loft(
    dye.cream,
    [
      [-22.19, 2.28, 2.63],
      [-21.27, 3.51, 3.82],
      [-16.39, 4.41, 4.63],
    ],
    14
  )
  fore.loft(
    dye.deep,
    [
      [-20.16, 3.91, 4.13],
      [-15.03, 4.74, 4.96],
    ],
    14
  )
  fore.loft(
    dye.brass,
    [
      [-19.21, 4.14, 4.39],
      [-18.67, 4.21, 4.47],
    ],
    14
  )
  for (let i = 0; i < 2; i++)
    fore.oval(metal.gold, s * (4.11 + i * 0.32), -18.66 + i * 2.01, -0.19, 0.47, 0.61, 0.6, 8, 5)
  fore.finish(elbow, side + '袖口与铜扣')
  const bend = bendSurface(b.finish(shoulder, side + '制服袖'), elbow, upperLength, sleeve, 7.82)
  const palm = new Sculpt()
  hand(palm, palette, s)
  const close = grip(palm.finish(wrist, side + '手'), palette, s)
  return { s, shoulder, elbow, wrist, socket, bend, close }
}
