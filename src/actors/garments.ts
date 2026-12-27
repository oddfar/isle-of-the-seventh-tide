import { Group, Mesh, Quaternion, Vector3 } from 'three'
import { Sculpt, clamp, cloth, clothBuffer, joint, mix, smooth, tau, type XYZ } from './shape'
import { boot, colors, metal, sea, type ActorPose, type Palette } from './palette'
import { buckle, pelvisHeight, shell, waistHeight } from './outfit'
import { walkOffset, walkSwing, soleAngle } from './gait'
import { hand, grip, upperLength, foreLength } from './limbs'

type Citizen = 'granny' | 'woman' | 'girl' | 'fisher'

/** 黄铜鱼坠留出月牙断口，小满遗失吊坠后只有一枚挂钩。 */
function pendant(b: Sculpt, x: number, y: number, z: number, scale: number) {
  const start = b.count
  b.oval(metal.bronze, 0, 0, 0, 2.38, 1.19, 0.47, 12, 6, 0.22)
    .oval(metal.sun, 0.1, 0.11, -0.19, 2.31, 1.07, 0.42, 12, 6, 0.22)
    .oval(0x30293b, 1.41, 0.4, -0.54, 0.21, 0.23, 0.17, 7, 4)
    .oval(metal.gold, -0.14, 1.41, 0.03, 0.35, 0.68, 0.27, 7, 5)
  b.grid(
    12,
    4,
    (u, t) => {
      const a = (u - 0.5) * Math.PI
      const px = -3.68 + 0.98 * Math.cos(a)
      const py = -0.87 + 1.47 * Math.sin(a)
      b.v(
        px + (px + 1.68) * -t,
        py + (-0.37 - py) * t,
        -0.1 - 0.39 * Math.sin(t * Math.PI),
        t < 0.24 ? metal.bronze : metal.gold,
        0.8 + 0.2 * u
      )
    },
    false,
    true
  )
  b.line(
    metal.sun,
    0.066,
    Array.from({ length: 13 }, (_, i) => {
      const a = (i / 12 - 0.5) * Math.PI
      return [-3.68 + 0.98 * Math.cos(a), -0.87 + 1.47 * Math.sin(a), -0.11]
    }),
    5
  )
  for (const s of [-1, 1])
    b.line(
      metal.bronze,
      0.11,
      [
        [-0.56 + s * 0.29, 0.73, -0.51],
        [-0.21 + s * 0.33, 0.1, -0.72],
        [-0.49 + s * 0.32, -0.87, -0.44],
      ],
      5
    )
  b.transform(start, (p) => {
    p.multiplyScalar(scale)
    p.x += x
    p.y += y
    p.z += z
  })
}

function cloak(b: Sculpt, white = false) {
  const pin = (s: number, t: number): XYZ => {
    const a = (s * 2 - 1) * (Math.PI - 0.06 - 0.38 * t)
    const f = Math.sin(6 * a - 0.74) + Math.cos(11 * a + 0.21) * 0.47
    const back =
      smooth((Math.cos(a) - 0.02) / 0.43) * smooth((Math.abs(Math.sin(a)) - 0.21) / 0.39) * smooth((t - 0.16) / 0.68)
    const outer = smooth((Math.abs(Math.sin(a)) - 0.36) / 0.39) * smooth((t - 0.382) / 0.572)
    const front = smooth((0.31 - Math.cos(a)) / 0.817)
    return [
      Math.sin(a) *
        (6 + 23.65 * Math.sin(t * 1.68) ** 0.49 + f * 0.42 * t + 2.88 * back + outer * (1.16 + 1.72 * front)),
      137.17 -
        27.64 * t +
        t * t * (1.59 * f - 3 * Math.cos(a)) +
        Math.abs(Math.sin(a)) ** 4 * 0.88 -
        back * 0.82 +
        outer * 1.938,
      Math.cos(a) * (6.41 + 15.03 * Math.sin(t * 1.21) ** 0.81 + 0.69 * t * f) +
        6.61 * back +
        outer * (0.76 - 3.709 * front),
    ]
  }
  const lines = [0, 0.09, 0.17, 0.28, 0.41, 0.58, 0.73, 0.83, 0.85, 0.89, 0.97, 1]
  const tones = white
    ? [colors.hero.coat, metal.sun, metal.bronze, colors.hero.trim, sea.deep]
    : [0xa15847, 0xecc17e, 0x9e4735, 0x71344b, 0xd18a52]
  for (const [i, [a, d]] of [
    [0, 7],
    [7, 8],
    [8, 9],
    [9, 10],
    [10, 11],
  ].entries()) {
    const col = tones[i]
    b.grid(
      40,
      d - a,
      (u, _v, _i, j) => {
        const t = lines[a + j]
        b.v(...pin(u, t), col, 0.79 + 0.21 * t + 0.1 * Math.sin(u * 11 * tau + t))
      },
      false,
      true
    )
  }
  for (const s of [0, 1])
    b.line(
      white ? colors.hero.trim : 0xe4b877,
      0.48,
      lines.map((t) => pin(s, t)),
      6
    )
  for (let i = 1; i < 23; i++) {
    const u = i / 23
    const a = pin(u - 0.013, 0.877),
      d = pin(u, 0.93),
      z = pin(u + 0.013, 0.877)
    b.line(white ? metal.gold : 0xffcd86, 0.15, [a, d, z], 5)
  }
  // 旧斗篷磨损后留下深色补丁，贝壳只在背面可见。
  if (white) shell(b, -0.91, 121.44, 16.98, 5.92, 1, -0.387)
  else shell(b, -0.32, 121.44, 16.91, 4.52, 1, -0.37)
  b.oval(metal.shadow, 0, 130.3, -10.51, 2.56, 2.17, 0.73)
    .oval(metal.gold, 0, 130.41, -10.87, 2.17, 1.84, 0.77)
    .oval(0x3e847c, 0, 130.48, -11.57, 1.52, 1.27, 0.53)
  return pin
}

/** 白披风在贝壳旁先亮，沿衣褶向领口和两只袖口散开。旧斗篷与新披风沿用同一组顶点。 */
function homeward(mesh: Mesh, start: number) {
  const next = new Sculpt(),
    pin = cloak(next, true)
  const geometry = next.geometry()
  const color = mesh.geometry.getAttribute('color'),
    position = mesh.geometry.getAttribute('position')
  const normal = mesh.geometry.getAttribute('normal')
  const rest = position.array.slice(start * 3),
    rgb = color.array.slice(start * 3),
    basis = normal.array.slice(start * 3)
  const target = geometry.getAttribute('normal').array
  const lag = new Float32Array(rest.length / 3)
  for (let i = 0, k = 0; i < lag.length; i++, k += 3) {
    lag[i] = clamp(Math.hypot(rest[k] + 0.32, rest[k + 1] - 121.44, rest[k + 2] - 16.91) / 38)
  }
  geometry.dispose()
  const hem = new Sculpt(),
    roots: number[] = [],
    rings = [0, 0.18, 0.39, 0.61, 0.8, 0.863, 0.89, 0.97, 1]
  for (const [a, d, col] of [
    [0, 5, colors.hero.coat],
    [5, 6, metal.sun],
    [6, 7, colors.hero.trim],
    [7, 8, sea.deep],
  ]) {
    hem.grid(
      28,
      d - a,
      (u, _v, _i, j) => {
        const t = rings[a + j],
          s = Math.sin(u * Math.PI)
        const [x, y, z] = pin(0.301 + 0.25 * u, 0.705)
        roots.push(x, y - 2.79, z - 3.1)
        hem.v(
          x - (1.62 + 6.84 * s) * t,
          y - t * (12.67 + 16.88 * s),
          z - 2.44 + (3.17 + 2.86 * s) * t,
          col,
          0.63 + 0.15 * t + 0.096 * Math.cos(u * 14)
        )
      },
      false,
      true
    )
  }
  const flap = hem.finish(mesh, '归乡白披风下摆', cloth)
  const { positions, live, rest: fold } = clothBuffer(flap, 11)
  let last = -1
  return (gait: number, p: ActorPose, advance: number) => {
    const amount = clamp(p.homeCape ?? 0)
    if (last !== amount) {
      for (let i = 0, k = 0; i < lag.length; i++, k += 3) {
        const weight = smooth((amount - 0.43 * lag[i]) / 0.57)
        const lift = 0.86 * Math.sin(weight * Math.PI)
        for (let d = 0; d < 3; d++) {
          const index = k + d,
            out = start * 3 + index
          position.array[out] = mix(rest[index], next.xyz[index], weight)
          normal.array[out] = mix(basis[index], target[index], weight)
          color.array[out] = mix(rgb[index], next.rgb[index], weight) * (1 + lift)
        }
      }
      last = amount
      color.needsUpdate = position.needsUpdate = normal.needsUpdate = true
    }
    const show = smooth((amount - 0.27) / 0.64)
    flap.visible = show > 0.004
    if (!flap.visible) return
    const sway = Math.cos(p.time * 2.7) + advance * Math.sin(gait * 2)
    for (let k = 0; k < live.length; k += 3) {
      const f = smooth((113 - fold[k + 1]) / 22) * show
      live[k] = mix(roots[k], fold[k], show) - f * (1.34 + 0.87 * sway)
      live[k + 1] = mix(roots[k + 1], fold[k + 1], show) + f * 0.97 * Math.sin(p.time * 3.13 + fold[k] * 0.11)
      live[k + 2] = mix(roots[k + 2], fold[k + 2], show) + f * (1.41 + 1.71 * advance + 0.81 * sway)
    }
    positions.needsUpdate = true
  }
}

function apron(b: Sculpt) {
  const p = (u: number, t: number): XYZ => {
    const a = (u - 0.5) * (1.73 + 0.44 * t)
    const f = Math.cos(a * 9 + 1.57 * t)
    return [
      Math.sin(a) * (15.31 + 12.66 * t + 0.51 * f),
      93.76 - 57.42 * t + t * t * (Math.pow(Math.abs(a), 4) * 4 + 0.92 * f),
      -Math.cos(a) * (12.43 + 11.77 * t + 0.76 * t * f) - 0.81,
    ]
  }
  b.grid(
    22,
    9,
    (u, t) => {
      b.v(...p(u, t), 0xe2c293, 0.84 + 0.1 * t + 0.11 * Math.cos(u * 22.2 + t))
    },
    false,
    true
  )
  for (const t of [0.9, 0.95, 1]) {
    b.line(
      t === 0.95 ? 0x7f4530 : 0xc0864e,
      0.28,
      Array.from({ length: 24 }, (_, i) => p(i / 23, t)),
      5
    )
  }
  b.line(
    0x9d764e,
    0.29,
    Array.from({ length: 20 }, (_, i) => p(i / 19, 0.18)),
    5
  )
  for (let i = -1; i <= 1; i++) {
    const x = i * 7.58,
      y = 85 + Math.abs(i) * 0.67,
      z = -16.64 + Math.abs(i) * 1.54
    b.loft(
      i === 0 ? 0x467c78 : 0x8e5732,
      [
        [y - 6.4, 1.5, 1.43, x, z],
        [y - 5.8, 2.11, 1.9, x, z],
        [y - 1.11, 2.31, 1.84, x, z],
        [y - 0.31, 1.11, 1.18, x, z],
        [y + 1.67, 1.11, 1.14, x, z],
      ],
      10
    )
    b.loft(
      0xeac88d,
      [
        [y - 5, 2.16, 2, x, z],
        [y - 1.84, 2.41, 1.96, x, z],
      ],
      10
    )
    b.loft(
      0xb88144,
      [
        [y + 1.5, 1.33, 1.21, x, z],
        [y + 2.41, 1.54, 1.24, x, z],
        [y + 2.53, 0.01, 0.01, x, z],
      ],
      8
    )
    b.oval(metal.bronze, x, y - 3.49, z - 2.03, 0.86, 0.89, 0.29, 8, 4)
  }
}

function fullSkirt(b: Sculpt, c: Palette, kind: Citizen) {
  const girl = kind === 'girl',
    witch = kind === 'woman'
  const floor = girl ? 44 : witch ? 26 : 14
  const p = (a: number, t: number): XYZ => {
    const f = Math.sin(a * 9 + 0.51 * t),
      v = Math.cos(5 * a - 0.8 * t)
    const fold = t * (1.17 * f + 0.62 * v)
    const r = girl ? 16.42 : 13.6
    const ragged = witch ? 5.78 * Math.cos(8 * a + 0.81) + 3.62 * Math.sin(13 * a + 0.72) : 0
    return [
      (14.26 + r * t + 1.12 * fold) * Math.sin(a),
      94.62 + (floor - 94.62) * t + t * t * (fold + ragged),
      (10.91 + (r - 1.91) * t + 0.92 * fold) * Math.cos(a) + t * t * 0.54,
    ]
  }
  const bands = [0, 0.09, 0.19, 0.31, 0.48, 0.62, 0.74, 0.85, 0.9, 0.92, 0.966, 1]
  for (const [a, d, col] of [
    [0, 8, c.dress],
    [8, 9, witch ? c.sash : c.coat],
    [9, 10, c.trim],
    [10, 11, witch ? 0x241d35 : c.coat],
  ]) {
    b.grid(
      42,
      d - a,
      (s, _v, _i, j) => {
        const t = bands[a + j]
        b.v(...p(s * tau, t), col, 0.63 + 0.32 * t + 0.127 * Math.sin(s * tau * 9 + 0.9 * t))
      },
      true,
      true
    )
  }
  if (girl) {
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * tau,
        x = Math.sin(a),
        z = Math.cos(a)
      const q = p(a, 0.79)
      q[0] += x * 0.34
      q[2] += z * 0.34
      b.oval(0xffe6ae, ...q, 0.96, 1.16, 0.94, 6, 4)
    }
  }
  if (kind === 'granny') apron(b)
}

function robe(b: Sculpt, c: Palette, kind: Citizen) {
  const fisherman = kind === 'fisher'
  const girl = kind === 'girl'
  const broad = fisherman ? 1.26 : kind === 'granny' ? 1.09 : 1
  const color = kind === 'granny' ? 0x655777 : c.coat
  b.loft(
    c.skin,
    [
      [126, 6.83, 6.83],
      [131.06, 5.75, 5.14],
      [140, 4.73, 4.67, 0, -0.61],
      [145, 6.74, 6.36, 0, -1.23],
    ],
    14
  )
  const start = b.count
  b.loft(
    color,
    [
      [91.31, 14.31, 11.44],
      [99.73, 13.55, 10.43],
      [111.47, 14.91, 11.31, 0, -0.8],
      [120.46, 16.32, 11.86, 0, -1.02],
      [127.9, 17.1, 9.12],
      [131.26, 12.88, 7.92],
      [133.63, 5.03, 5.09],
    ],
    20,
    1,
    (a, t, p) => {
      const f = Math.sin(9 * a + 0.54 + t * 2.7) * 0.53 + Math.cos(4 * a - 0.6) * 0.47
      p.x *= 1 + 0.044 * f
      p.z *= 1 + 0.037 * f
      return 0.79 + 0.16 * t + 0.088 * f
    }
  )
  b.loft(
    c.trim,
    [
      [91.26, 14.76, 11.93],
      [94.38, 14.53, 11.76],
      [98.45, 14.38, 11.27],
    ],
    20
  )
  b.loft(
    c.sash,
    [
      [93.26, 14.88, 11.99],
      [96.29, 14.91, 11.77],
    ],
    20
  )
  b.loft(
    c.trim,
    [
      [130.91, 8.48, 7.22, 0, -0.61],
      [134.39, 7.72, 6.88, 0, -0.73],
      [135.31, 5.11, 5.65, 0, -0.54],
    ],
    18
  )
  b.loft(
    metal.bronze,
    [
      [133.81, 8, 7.02, 0, -0.71],
      [134.42, 7.72, 6.94, 0, -0.73],
    ],
    18
  )
  if (kind === 'girl' || kind === 'woman') {
    for (const s of [-1, 1]) {
      b.stroke(
        c.dress,
        [
          [13.11 * s, 129.54, -6.36, 1.91, 0.73],
          [12.72 * s, 123.73, -9.41, 2.07, 0.64],
          [12.42 * s, 114.81, -9.11, 2.08, 0.61],
          [10.5 * s, 106.34, -8.13, 2.17, 0.59],
          [10.17 * s, 96.43, -7.12, 2.31, 0.57],
        ],
        [1, 0, 0],
        6
      )
      b.line(
        metal.bronze,
        0.17,
        [
          [4.57 * s, 133.02, -6.36],
          [5.3 * s, 129.21, -8.76],
          [3.58 * s, 124.88, -11.51],
          [0, 120.46, -13.68],
        ],
        5,
        2
      )
      if (girl) b.oval(metal.sun, s * 10.83, 104.64, -8.53, 0.94, 1.01, 0.67, 7, 4)
    }
    if (girl) {
      b.line(
        metal.gold,
        0.23,
        Array.from({ length: 17 }, (_, i) => {
          const a = (i / 16) * Math.PI * 1.65
          return [Math.sin(a), 119.51 + Math.cos(a), -13.78]
        }),
        6
      )
    } else pendant(b, 0, 118.16, -14.03, 1.23)
    b.oval(c.sash, -8.76, 94.47, -9.37, 2.81, 2.76, 2.06, 8, 5)
    b.stroke(
      c.sash,
      [
        [-8.37, 94.11, -9.45, 1.57, 0.71],
        [-9.96, 86.67, -12.1, 2.37, 0.68],
        [-11.46, 79.11, -13.46, 1.42, 0.51],
      ],
      [1, 0, 0],
      6
    )
    if (girl) {
      b.loft(
        c.dress,
        [
          [95.93, 14.1, 11.2],
          [104.51, 14.88, 11.89, 0, -0.73],
          [112.61, 15.02, 12.34, 0, -0.96],
        ],
        20
      )
      for (const s of [-1, 1]) b.oval(c.coat, s * 2.41, 106.33, -13.21, 1.91, 2.81, 0.69, 8, 5, s * 0.51)
      b.oval(metal.gold, 0, 106.15, -13.61, 1.3, 1.27, 0.71, 8, 5)
    }
  }
  if (fisherman) {
    b.loft(
      c.dress,
      [
        [86.44, 16.66, 11.89],
        [97.21, 15.52, 12.51],
        [109.31, 15.52, 13.48, 0, -0.58],
        [115.26, 16.34, 13.51, 0, -0.94],
      ],
      22
    )
    for (const s of [-1, 1]) {
      b.stroke(
        c.dress,
        [
          [11.68 * s, 130.44, 6.46, 1.91, 0.74],
          [12.16 * s, 131.49, -0.43, 1.98, 0.83],
          [11.63 * s, 128.76, -7.68, 2.13, 0.77],
          [10.29 * s, 120.42, -11.5, 2.22, 0.81],
          [9.37 * s, 112.21, -12.67, 2.03, 0.71],
        ],
        [1, 0, 0],
        7
      )
      b.oval(metal.gold, s * 9.39, 113.13, -13.22, 0.89, 0.93, 0.53, 8, 4)
    }
    b.loft(
      boot.rim,
      [
        [92.47, 16.26, 12.94],
        [97.46, 16.14, 13.23],
      ],
      22
    )
    buckle(b, 0, 95.02, -13.32, 2.27, 2.37, -1)
    b.box(boot.leather, 9.16, 94.56, -11.92, 4.67, 4.61, 2.61, 0.71)
      .box(boot.seam, 9.16, 96.37, -13.49, 4.71, 2.75, 1.41, 0.69)
      .oval(metal.gold, 9.16, 94.66, -14.93, 0.69, 0.66, 0.42, 8, 5)
    for (let i = 0; i < 4; i++) {
      const p: XYZ[] = []
      for (let j = 0; j <= 22; j++)
        p.push([
          -13.62 + i * 0.72 + 7.13 * Math.cos((j * tau) / 22),
          105.7 + 12.48 * Math.sin((j * tau) / 22),
          -11.94 - i * 0.72 + 0.84 * Math.cos((j * tau) / 22),
        ])
      b.line(i % 2 ? 0xa36939 : 0xe1b074, 0.74, p, 6)
    }
    b.box(boot.rim, -12.02, 117.16, -12.88, 3.54, 1.67, 2.56, 0.64)
  }
  b.transform(start, (p) => {
    p.x *= broad
    p.z *= Math.sqrt(broad)
  })
}

function boots(b: Sculpt, kind: Citizen, s: number) {
  const c = colors[kind]
  if (kind === 'fisher') {
    b.loft(
      c.dress,
      [
        [26.2, 6.7, 6.6],
        [40.72, 7.64, 8.42],
        [56.23, 7.89, 9.77],
        [78.71, 9.02, 11.16],
        [89.91, 8.87, 10.17],
      ],
      14
    )
    b.loft(
      0x283241,
      [
        [3.64, 6.21, 6.68],
        [10.78, 5.41, 6.27],
        [27.83, 7.06, 7.72],
        [36.16, 8.16, 8.75],
        [38.28, 7.36, 7.94],
      ],
      14
    )
    b.loft(
      0x835232,
      [
        [32.62, 8.29, 8.83],
        [38.64, 8.66, 9.24],
      ],
      14
    )
    b.loft(
      metal.gold,
      [
        [36.4, 8.61, 9.17],
        [37.16, 8.73, 9.28],
      ],
      14
    )
  } else {
    b.loft(
      kind === 'girl' ? 0xf1eddd : c.skin,
      [
        [4.21, 3.76, 4.06],
        [15.51, 3.91, 4.18, 0, 0.72],
        [27.44, 5.2, 5.16, 0, 1.08],
        [39.35, 4.48, 4.89, 0, 0.58],
        [47.33, 4.61, 4.82, 0, -0.32],
        [66.52, 5.78, 6.68],
        [80.27, 5.94, 5.46],
      ],
      12
    )
    if (kind === 'girl') {
      b.loft(
        c.trim,
        [
          [32.91, 5.12, 5.52, 0, 0.88],
          [34.32, 5.2, 5.47, 0, 0.81],
        ],
        12
      )
      b.loft(
        c.sash,
        [
          [34.81, 5.14, 5.47, 0, 0.78],
          [35.62, 5.18, 5.43, 0, 0.72],
        ],
        12
      )
    }
  }
  const shade = kind === 'woman' ? 0x342133 : kind === 'fisher' ? 0x283241 : boot.leather
  const first = b.count
  b.loft(
    boot.soles,
    [
      [0, 0, 0, 0, -4.58],
      [0, 5.62, 10.71, 0, -4.58],
      [2.46, 5.7, 10.87, 0, -4.58],
    ],
    14
  )
  b.loft(
    shade,
    [
      [2.21, 5.78, 10.98, 0, -4.6],
      [5.87, 5.41, 10.11, 0, -4.18],
      [8.49, 4.74, 6.91, 0, -2.14],
      [10.72, 4.47, 5.16],
      [12.61, 4.19, 4.31],
    ],
    14
  )
  b.loft(
    boot.rim,
    [
      [10.38, 4.81, 5.41],
      [13.17, 4.97, 5.61],
      [13.53, 3.41, 3.54],
    ],
    12
  )
  b.oval(metal.bronze, s * 4.74, 11.76, -1.2, 0.51, 0.84, 0.83, 7, 4)
  if (kind === 'fisher')
    b.transform(first, (p) => {
      p.x *= 1.28
      p.z *= 1.13
    })
  if (kind === 'girl') {
    b.line(
      0xe4aa74,
      0.51,
      [
        [-4.47, 6.51, -7.42],
        [-2.81, 7.77, -9.41],
        [0, 8.46, -10.07],
        [2.67, 7.84, -9.41],
        [4.57, 6.41, -7.43],
      ],
      6
    )
    b.oval(metal.gold, s * 4.01, 7.42, -7.41, 0.84, 0.84, 0.77, 7, 5)
  }
}

/**
 * 岛民驻足时鞋底要贴合小路和湖畔的坡度。低处跟随地面，偏移在膝下平滑消退。
 * 服装上端仍与骨盆绑定，因此转向交谈时不会拉开一道接缝。
 */
function fitShoe(mesh: Mesh) {
  const { live, rest, positions } = clothBuffer(mesh, 12)
  const strength = new Float32Array(rest.length / 3)
  for (let i = 0; i < strength.length; i++) strength[i] = smooth((44 - rest[i * 3 + 1]) / 29)
  let lastX = NaN,
    lastZ = NaN,
    lastHeight = NaN
  let walking = false
  return (pose: ActorPose, step = 0, lift = 0, angle = 0) => {
    if (step || lift || angle) {
      // 长裙下的迈步在膝部以上逐渐衰减，保持裙摆完整。鞋底围绕踝部滚动。
      const sine = Math.sin(angle),
        cosine = Math.cos(angle)
      const floor = 7.65 * (1 - cosine) - Math.max(6.11 * sine, -15.29 * sine)
      for (let i = 0, k = 0; i < strength.length; i++, k += 3) {
        const w = strength[i]
        const y = rest[k + 1] - 7.65,
          z = rest[k + 2]
        live[k + 1] = rest[k + 1] + w * (lift + y * (cosine - 1) - z * sine - floor)
        live[k + 2] = rest[k + 2] + w * (step + z * (cosine - 1) + y * sine)
      }
      walking = true
      positions.needsUpdate = true
      return
    }
    if (walking) {
      walking = false
      lastHeight = NaN
      live.set(rest)
    }
    let gx = 0,
      gz = 0,
      h = 0
    const sample = pose.ground
    if (sample && pose.speed < 0.12) {
      mesh.updateWorldMatrix(true, false)
      const m = mesh.matrixWorld.elements
      const x = m[12] - 5 * m[8],
        z = m[14] - 5 * m[10]
      const a = sample(x, z)
      const u = sample(x + 6 * m[0], z + 6 * m[2])
      const v = sample(x + 6 * m[8], z + 6 * m[10])
      if (Number.isFinite(a + u + v) && Math.abs(a - m[13]) < 0.17) {
        h = clamp((a - m[13]) / m[5], -10, 10)
        gx = clamp((u - a) / (6 * m[5]), -0.55, 0.55)
        gz = clamp((v - a) / (6 * m[5]), -0.55, 0.55)
      }
    }
    if (Math.abs(lastX - gx) < 0.002 && Math.abs(lastZ - gz) < 0.002 && Math.abs(lastHeight - h) < 0.05) return
    lastX = gx
    lastZ = gz
    lastHeight = h
    for (let i = 0, k = 0; i < strength.length; i++, k += 3) {
      const dh = h + rest[k] * gx + (rest[k + 2] + 5) * gz
      live[k + 1] = rest[k + 1] + strength[i] * dh
    }
    positions.needsUpdate = true
  }
}

export function citizenBody(pelvis: Group, torso: Group, kind: Citizen) {
  const c = colors[kind]
  const top = new Sculpt()
  robe(top, c, kind)
  const coat = top.count
  if (kind === 'granny') cloak(top)
  const mesh = top.finish(torso, '衣领、上装与信物', cloth)
  mesh.position.y = -waistHeight
  let change: ReturnType<typeof homeward> | undefined
  const steps = [-1, 1].map((s) => {
    const lower = new Sculpt()
    boots(lower, kind, s)
    const pivot = joint(pelvis, s < 0 ? '左髋' : '右髋', s * (kind === 'fisher' ? 10.47 : 7.39), 0, -2.66 * s)
    const mesh = lower.finish(pivot, '布鞋与绑腿')
    mesh.position.y = -pelvisHeight
    pivot.rotation.y = -s * 0.12
    return { pivot, fit: fitShoe(mesh) }
  })
  let drape: Group | null = null
  let hem: ReturnType<typeof clothBuffer> | undefined
  if (kind !== 'fisher') {
    const skirt = new Sculpt()
    fullSkirt(skirt, c, kind)
    drape = joint(pelvis, '裙褶', 0, 10.71, 0)
    const skirtMesh = skirt.finish(drape, '裙摆与饰边', cloth)
    skirtMesh.position.y = -pelvisHeight - 10.71
    if (kind === 'granny') hem = clothBuffer(skirtMesh, 9)
  }
  let walking = false
  const forward = [0, 0]
  return (gait: number, pose: ActorPose, cycle: number, amount: number) => {
    const move = clamp(pose.speed / 2.26)
    if (kind === 'granny' && ((pose.homeCape ?? 0) > 0 || change)) {
      change ??= homeward(mesh, coat)
      change(gait, pose, amount)
    }
    if (kind === 'granny' && drape && hem && amount > 0.001) {
      const rate = gait / tau
      for (const [i, pair] of steps.entries()) {
        const phase = (rate + i * 0.5) % 1
        const rise = walkSwing(phase, 0.56)
        const z = walkOffset(phase, 0.56) * cycle * amount
        const height = 4.9 * Math.sin(rise * Math.PI) ** 1.39 * amount
        const pitch = soleAngle(phase, 0.56) * 0.71 * amount
        pair.pivot.rotation.set(0, (i ? -0.12 : 0.12) * (1 - 0.59 * amount), 0)
        pair.fit(pose, z, height + pelvisHeight - pelvis.position.y, pitch)
        forward[i] = z
      }
      drape.rotation.z = 0.017 * Math.sin(pose.time * 1.64) + 0.034 * move * Math.cos(gait)
      const { rest, live, positions } = hem
      for (let k = 0; k < rest.length; k += 3) {
        const x = rest[k],
          y = rest[k + 1],
          z = rest[k + 2]
        if (y > 67) continue
        // 在裙摆中心不能平均两只反向移动的鞋。前后布料分别随着最远的脚尖和鞋跟运动。
        const sign = Math.sign(z)
        const left = sign * (forward[0] + 2.66) - Math.max(0, Math.abs(x + 7.39) - 8.7) * 1.21
        const right = sign * (forward[1] - 2.66) - Math.max(0, Math.abs(x - 7.39) - 8.7) * 1.21
        const reach = Math.max(0, left, right)
        const bend = smooth((67 - y) / 49) * smooth((Math.abs(z) - 4) / 11)
        const swing = Math.max(reach * 0.277, reach - 11.94) * bend
        live[k + 2] = z + sign * swing
        live[k + 1] = y + 0.121 * swing
      }
      walking = true
      positions.needsUpdate = true
      return
    }
    if (walking && hem) {
      walking = false
      hem.live.set(hem.rest)
      hem.positions.needsUpdate = true
      steps[0].pivot.rotation.y = 0.12
      steps[1].pivot.rotation.y = -0.12
    }
    steps[0].pivot.rotation.x = move * 0.24 * Math.cos(gait)
    steps[1].pivot.rotation.x = -move * 0.24 * Math.cos(gait)
    for (const pair of steps) pair.fit(pose)
    if (drape) drape.rotation.z = 0.017 * Math.sin(pose.time * 1.64) + 0.041 * move * Math.cos(gait)
  }
}

export function citizenArm(torso: Group, kind: Citizen, s: number) {
  const c = colors[kind],
    side = s < 0 ? '左' : '右'
  const broad = kind === 'fisher' ? 1.18 : kind === 'granny' ? 1.04 : 1
  const shoulder = joint(torso, side + '肩', s * 16.36 * broad, 126.31 - waistHeight, 0.04)
  const elbow = joint(shoulder, side + '肘', 0, -upperLength, 0)
  const wrist = joint(elbow, side + '腕', 0, -foreLength, 0)
  const socket = joint(wrist, side + '手道具锚点', -s * 3.08 * broad, -7.03, -0.74)
  socket.scale.setScalar(100)
  const b = new Sculpt(),
    fore = new Sculpt()
  const col = kind === 'granny' ? 0x655777 : c.coat
  b.loft(
    col,
    [
      [-27.34, 4.03, 4.3],
      [-24.36, 4.71, 5.07],
      [-17.42, 5.61, 6.26],
      [-11.39, 6.32, 6.67],
      [-4.18, 6.09, 6.46],
      [2.21, 4.69, 5.03],
      [4.36, 0.02, 0.02],
    ],
    12,
    1,
    (a, t, p) => {
      const wave = Math.cos(a * 6 + t * 3) * 0.51 + Math.sin(a * 3 + 1.68) * 0.49
      p.x *= 1 + 0.069 * wave
      p.z *= 1 + 0.057 * wave
      return 0.72 + 0.26 * t + 0.1 * wave
    }
  )
  if (kind === 'granny')
    b.transform(0, (p) => {
      p.x *= 0.86
      p.z *= 0.86
    })
  b.loft(
    c.trim,
    [
      [-26.47, 5.03, 5.27],
      [-23.08, 5.44, 5.51],
    ],
    12
  )
  b.loft(
    kind === 'fisher' ? metal.gold : c.sash,
    [
      [-24.48, 5.51, 5.56],
      [-23.3, 5.46, 5.63],
    ],
    12
  )
  const thick = kind === 'granny',
    child = kind === 'girl'
  if (child) {
    b.loft(
      c.trim,
      [
        [-26.47, 3.54, 3.61],
        [-26.47, 5.03, 5.27],
      ],
      12
    )
    b.loft(
      c.coat,
      [
        [-27.34, 2.77, 2.84],
        [-27.34, 4.12, 4.38],
      ],
      12
    )
  }
  const cuff = b.count
  // 弯肘时外侧布料绷起并封住袖口，内侧保留一层收紧的折边。
  if (thick) b.oval(col, 0, -upperLength + 0.16, 0, 4.59, 4.78, 4.72, 12, 8)
  else if (child)
    b.loft(
      c.skin,
      [
        [-29.56, 0.09, 0.11],
        [-28.72, 2.42, 2.56],
        [-27.53, 3.16, 3.32],
        [-25.67, 3.62, 3.71],
        [-21.74, 3.74, 3.68],
        [-17.18, 3.87, 3.83],
      ],
      12
    )
  else b.oval(c.skin, 0, -upperLength + 0.12, 0.13, 3.54, 3.47, 3.63, 12, 7)
  if (child) {
    // 小满掌根和小臂各留十个顶点，合拢鹿角时共用这一圈腕部截面。
    fore.loft(
      c.skin,
      [
        [-foreLength, 2.23, 2.41],
        [-20.74, 2.45, 2.62],
        [-16.41, 2.84, 3.14],
        [-6.65, 3.89, 4.03],
        [-1.94, 3.64, 3.67],
        [1.84, 2.23, 2.64],
      ],
      10,
      1,
      (_a, t) => 1 - 0.089 * Math.sin(t * Math.PI)
    )
  } else
    fore.loft(
      thick ? col : c.skin,
      [
        [-25, 2.16, 2.21],
        [-22.21, 2.49, 2.61],
        [-14.48, 3.03, 3.48],
        [-6.65, 3.89, 4.03],
        [-1.94, 3.64, 3.67],
        [1.84, 2.23, 2.64],
      ],
      12,
      1,
      (_a, t, p) => {
        p.x *= thick ? 1.43 : 1
        p.z *= thick ? 1.43 : 1
        return 0.76 + 0.21 * t
      }
    )
  if (kind === 'granny' || kind === 'fisher') {
    fore.loft(
      boot.rim,
      [
        [-23.31, 2.91, 2.97],
        [-23.31, 3.79, 4.21],
        [-18.47, 4.07, 4.45],
      ],
      12
    )
    fore.loft(
      metal.bronze,
      [
        [-22.81, 3.94, 4.27],
        [-22.21, 3.93, 4.36],
      ],
      12
    )
  }
  const h = fore.count
  const palm = kind === 'granny' || kind === 'girl' ? new Sculpt() : fore
  hand(palm, c, s)
  if (palm === fore)
    fore.transform(h, (p) => {
      p.y -= foreLength
    })
  const sleeve = b.finish(shoulder, side + '衣袖')
  sleeve.scale.set(broad, 1, broad)
  const arm = fore.finish(elbow, side + '手与腕')
  arm.scale.set(broad, 1, broad)
  const skin = palm === fore ? arm : palm.finish(wrist, side + '手掌')
  const close = palm === fore ? grip(arm, c, s, h, foreLength) : grip(skin, c, s)
  const align = child ? alignWrist(arm, skin, wrist, sleeve, cuff) : undefined
  return { shoulder, elbow, wrist, socket, s, close, align }
}

function alignWrist(arm: Mesh, hand: Mesh, wrist: Group, sleeve: Mesh, cuff: number) {
  const posSleeve = sleeve.geometry.getAttribute('position')
  const seams = posSleeve.array.slice(0, cuff * 3)
  const pos = arm.geometry.getAttribute('position'),
    normal = arm.geometry.getAttribute('normal')
  const palm = hand.geometry.getAttribute('position'),
    soft = hand.geometry.getAttribute('normal')
  const previous = new Quaternion(0, 0, 0, 0),
    mid = new Quaternion(),
    out = new Quaternion(),
    p = new Vector3()
  const ring = Array.from({ length: 10 }, (_, i) => new Vector3().fromBufferAttribute(palm, i + 50))
  const basis = Array.from({ length: 10 }, (_, i) => new Vector3().fromBufferAttribute(soft, i + 50))
  return () => {
    if (previous.equals(wrist.quaternion)) return
    // 弯肘抓住鹿角时，内侧袖布朝肩膀缩起，外侧的滚边仍盖住关节。
    const gather = smooth((1 - Math.abs(wrist.quaternion.w)) / 0.024)
    for (let i = 0; i < cuff; ++i) {
      const y = seams[i * 3 + 1],
        z = seams[i * 3 + 2]
      posSleeve.setY(i, y + gather * smooth((-y - 12.31) / 10.58) * (2.84 - 0.38 * z))
    }
    posSleeve.needsUpdate = true
    previous.copy(wrist.quaternion)
    mid.identity().slerp(previous, 0.5)
    out.copy(mid).invert()
    for (let i = 0; i < 10; ++i) {
      p.copy(ring[i]).applyQuaternion(mid)
      pos.setXYZ(i, p.x, p.y - foreLength, p.z)
      p.copy(ring[i]).applyQuaternion(out)
      palm.setXYZ(i + 50, p.x, p.y, p.z)
      p.copy(basis[i]).applyQuaternion(mid)
      normal.setXYZ(i, p.x, p.y, p.z)
      p.copy(basis[i]).applyQuaternion(out)
      soft.setXYZ(i + 50, p.x, p.y, p.z)
    }
    pos.needsUpdate = normal.needsUpdate = palm.needsUpdate = soft.needsUpdate = true
  }
}
