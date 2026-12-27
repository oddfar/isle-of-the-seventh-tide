import { Group, Matrix4, Quaternion, Vector3, type Mesh } from 'three'
import { onBoard } from './railway/seat'
import type { Performance } from './scenes'
import { drapeAroundLog } from './cinematicProps'
import {
  Sculpt,
  clamp,
  cloth,
  clothBuffer,
  cubic,
  fabricNormals,
  joint,
  mix,
  smooth,
  tau,
  type Section,
  type XYZ,
} from './shape'
import { boot, colors, metal, sea, type Kind, type Palette } from './palette'

/** 上衣以下摆为原点附着到腰椎，直立姿态时的横截面按离地高度定义。 */
export const pelvisHeight = 83
export const waistHeight = 96
export const neckHeight = 138

export function buckle(b: Sculpt, cx: number, cy: number, cz: number, rx: number, ry: number, sign = 1) {
  const size = Math.max(0.16, Math.min(rx, ry) * 0.14)
  const p: XYZ[] = [
    [-rx + 0.28, -ry, 0],
    [rx - 0.28, -ry, 0],
    [rx, -ry + 0.28, 0],
    [rx, ry - 0.28, 0],
    [rx - 0.28, ry, 0],
    [-rx + 0.28, ry, 0],
    [-rx, ry - 0.28, 0],
    [-rx, -ry + 0.28, 0],
    [-rx + 0.28, -ry, 0],
    [0, -ry, 0],
  ]
  b.line(
    metal.gold,
    size,
    p.map(([x, y, z]) => [x + cx, y + cy, z + cz]),
    6
  )
  b.line(
    metal.sun,
    size * 0.73,
    [
      [cx, cy - ry * 0.63, cz],
      [cx, cy + ry, cz + sign * 0.2],
    ],
    5
  )
}

/** 贝壳由九条凸肋和较暗的下缘围成，近看能看到根部铆钉与放射刻线。 */
export function shell(b: Sculpt, x: number, y: number, z: number, r: number, side: number, slope: number) {
  const first = b.count
  const spread = 1.09
  const p = (a: number, s: number, d: number): XYZ => [
    Math.sin(a) * s,
    Math.cos(a) * s - r * 0.56,
    d + 0.54 * Math.sin((s / r) * Math.PI),
  ]
  b.grid(
    36,
    5,
    (u, v) => {
      const a = spread * (2 * u - 1),
        len = r * (0.18 + 0.82 * v)
      b.v(...p(a, len, 0), metal.shadow, 0.92 + 0.21 * v)
    },
    false,
    side > 0
  )
  for (let i = 0; i < 9; i++) {
    const a0 = ((i / 9) * 2 - 1) * spread,
      a1 = (((i + 1) / 9) * 2 - 1) * spread
    b.grid(
      5,
      5,
      (u, v) => {
        const a = mix(a0, a1, u)
        const curve = Math.sin(Math.PI * u)
        const len = r * (0.09 + v * (0.85 + 0.073 * curve))
        b.v(
          ...p(a, len, 0.095 + curve * 0.32 * v),
          u > 0.2 ? metal.gold : metal.bronze,
          0.67 + curve * 0.44 + v * 0.16
        )
      },
      false,
      side > 0
    )
    const a = mix(a0, a1, 0.48)
    // 两件斗篷使用同一份图样，左下角的第三条金线都缺了一针。
    if (i === 2) {
      b.stroke(
        metal.sun,
        [
          [...p(a, 0.16 * r, 0.17), 0.025],
          [...p(a, 0.27 * r, 0.25), 0.092],
        ],
        [1, 0, 0],
        5
      )
      b.stroke(
        metal.shadow,
        [
          [...p(a, 0.28 * r, 0.24), 0.092],
          [...p(a, 0.49 * r, 0.33), 0.089],
        ],
        [1, 0, 0],
        5
      )
      b.stroke(
        metal.sun,
        [
          [...p(a, 0.5 * r, 0.34), 0.086],
          [...p(a, 1.008 * r, 0.37), 0.02],
        ],
        [1, 0, 0],
        5
      )
    } else
      b.stroke(
        metal.sun,
        [
          [...p(a, 0.16 * r, 0.17), 0.025],
          [...p(a, 0.71 * r, 0.36), 0.103],
          [...p(a, 1.008 * r, 0.37), 0.02],
        ],
        [1, 0, 0],
        5,
        2
      )
  }
  b.oval(metal.gold, 0, -r * 0.51, 0.43, r * 0.245, r * 0.121, 0.37, 10, 5).oval(
    metal.shine,
    0,
    -r * 0.462,
    0.73,
    r * 0.096,
    r * 0.106,
    0.29,
    8,
    5
  )
  b.transform(first, (p) => {
    p.x += x
    p.z = z + side * p.z + slope * p.y
    p.y += y
  })
}

function sash(b: Sculpt, c: Palette) {
  b.loft(
    c.trim,
    [
      [89.98, 14.48, 11],
      [91.14, 14.1, 10.48],
      [94.4, 13.42, 10.2],
      [98.85, 13.21, 10.1],
      [100.44, 13.29, 10.22],
    ],
    28
  )
  b.loft(
    boot.leather,
    [
      [92.38, 14.1, 10.65],
      [92.78, 14.31, 10.73],
      [96.87, 13.81, 10.61],
      [97.13, 13.42, 10.15],
    ],
    28
  )
  for (const [y, rx, rz] of [
    [92.87, 14.3, 10.82],
    [96.61, 13.88, 10.67],
  ]) {
    b.loft(
      boot.seam,
      [
        [y, rx, rz],
        [y + 0.2, rx, rz],
      ],
      28
    )
  }
  buckle(b, 0, 94.82, -10.93, 2.52, 2.18, -1)
  for (const s of [-1, 1]) {
    const start = b.count
    b.box(boot.rim, s * 6.41, 94.79, -9.6, 0.79, 2.83, 0.56, 0.11, 12).oval(
      metal.gold,
      s * 6.41,
      94.61,
      -10.18,
      0.38,
      0.38,
      0.2,
      7,
      4
    )
    b.transform(start, (p) => {
      p.z += (p.x - s * 6.41) * s * 0.36
    })
  }
}

/** 珍珠色衬衣、深色束腰与颈饰。 */
export function blouse(b: Sculpt, kind: Kind) {
  const c = colors[kind]
  b.loft(
    c.skin,
    [
      [126, 6.8, 5.6],
      [131, 5.6, 4.7],
      [137, 4.68, 4.31, 0, -0.52],
      [142, 4.97, 4.79, 0, -1.2],
      [145, 6.27, 5.61, 0, -1.48],
    ],
    18,
    1,
    (_a, t) => 0.75 + Math.sin(t * Math.PI) * 0.17
  )
  b.loft(
    c.coat,
    [
      [94, 12.76, 9.12],
      [100, 12.89, 9.48],
      [106, 13.29, 10.14],
      [113, 14.88, 11.02, 0, -1.14],
      [118, 16.3, 11.38, 0, -1.41],
      [124, 16.33, 10.27, 0, -0.9],
      [127.76, 16.67, 8.48],
      [130.68, 12.51, 7.66],
      [132.66, 5.47, 5.55],
    ],
    28,
    2,
    (a, t, p) => {
      const fold = Math.sin(a * 9 + t * 2.4) * 0.68 + Math.sin(a * 5 - 1.6) * 0.32
      p.x *= 1 + fold * 0.038 * (1 - t)
      p.z *= 1 + fold * 0.041 * (1 - t)
      return 0.84 + 0.16 * t + fold * 0.082 * (1 - t)
    }
  )
  b.loft(
    c.dress,
    [
      [95.11, 13, 10],
      [101.78, 13.61, 10.53],
      [107.8, 14.41, 10.96],
      [110, 15.1, 11.53, 0, -0.63],
    ],
    28,
    1,
    (a, t, p) => {
      p.y -= Math.pow(t, 2) * Math.pow(Math.max(0, -Math.cos(a)), 7) * 3.76
      return 0.8 + 0.24 * t
    }
  )
  for (const sign of [-1, 1]) {
    b.line(c.trim, 0.53, [
      [sign * 4.82, 97.6, -9.67],
      [sign * 4.95, 102.4, -10.18],
      [sign * 6.81, 109, -10.88],
    ])
    b.line(metal.bronze, 0.19, [
      [sign * 4.26, 98.05, -10.05],
      [sign * 4.37, 102.4, -10.28],
      [sign * 6.24, 109, -11.43],
    ])
  }
  for (const [y, z] of [
    [99.82, -10.72],
    [102.53, -10.99],
    [105.2, -11.38],
  ]) {
    b.oval(metal.gold, 0, y, z, 0.51, 0.51, 0.34, 8, 5)
  }
  sash(b, c)
  // 领口露出一小段暗蓝色内衬，朱色领结与发带互相呼应。
  b.loft(
    c.trim,
    [
      [130.1, 7.4, 6.24, 0, -0.75],
      [133.6, 6.5, 6.11, 0, -0.79],
      [136.97, 5.56, 5.23, 0, -0.84],
      [137.47, 4.65, 4.72, 0, -0.88],
    ],
    20
  )
  b.loft(
    metal.gold,
    [
      [136.62, 5.82, 5.51, 0, -0.84],
      [136.98, 5.76, 5.46, 0, -0.84],
    ],
    20
  )
  for (const s of [-1, 1]) {
    b.stroke(
      c.sash,
      [
        [0, 130.3, -9.65, 1.28, 0.6],
        [2.18 * s, 125, -12.29, 1.66, 0.47],
        [3.05 * s, 118, -13.21, 1.73, 0.41],
        [2.09 * s, 113.61 + s * 2.12, -12.74, 1.17, 0.37],
      ],
      [1, 0, 0],
      8
    )
  }
  b.oval(metal.shadow, 0, 129.22, -10.37, 2.34, 2.97, 0.78, 14, 7)
    .oval(metal.gold, 0, 129.36, -10.62, 2.18, 2.78, 0.76, 14, 7)
    .oval(sea.deep, 0, 129.41, -10.91, 1.61, 2.31, 0.76, 12, 7)
    .oval(0x43b5ba, 0, 129.56, -11.47, 1.12, 1.65, 0.43, 12, 7)
    .oval(0xdff4ee, 0.36, 130.26, -11.87, 0.29, 0.45, 0.13, 7, 4)
}

const capeProfile: Section[] = [
  [135.94, 5.91, 5.38, 0, -0.7],
  [132.66, 12.42, 8.11, 0, -0.33],
  [129.84, 19.86, 10.29, 0, 0.36],
  [125.07, 24.37, 12.62, -0.32, 0.57],
  [117.86, 27.74, 14.88, -0.85, 1.19],
  [110.14, 30.01, 17.14, -1.96, 1.97],
]

function cloakPoint(a: number, t: number): XYZ {
  const pp = capeProfile as number[][]
  const c = Math.cos(a),
    s = Math.sin(a)
  const rear = Math.max(0, c),
    wind = t * t
  const wave = 0.63 * Math.cos(7 * a + 0.13) + 0.36 * Math.cos(4 * a - 1.12)
  const x = cubic(pp, t, 1) * s * (1 + wave * 0.041 * t) + cubic(pp, t, 3)
  const y = cubic(pp, t, 0) - wind * (rear * 5.33 + wave * 1.25 - 2.7 * s)
  const z = cubic(pp, t, 2) * c * (1 + wave * 0.06 * t) + cubic(pp, t, 4) + rear * wind * 1.9
  return [x, y, z]
}

function capeHem(b: Sculpt, c: Palette) {
  const rows = [0, 0.09, 0.18, 0.27, 0.39, 0.5, 0.6, 0.7, 0.79, 0.85, 0.882, 0.895, 0.904, 0.923, 0.99, 1]
  const columns = 64
  const anchor: number[] = []
  function layer(start: number, end: number, color: number, br: number) {
    b.grid(
      columns,
      end - start,
      (s, _v, _i, j) => {
        if (_i === 0) anchor[j + start] = b.count
        const t = rows[j + start]
        const a = (s * 2 - 1) * (Math.PI - 0.07 - 0.38 * t)
        const p = cloakPoint(a, t)
        const fold = 0.13 * Math.sin(7 * a + 1.37) * t + 0.055 * Math.sin(a * 5 - 0.75)
        b.v(...p, color, (0.86 + 0.13 * t + fold) * br)
      },
      false,
      true
    )
  }
  layer(0, 10, c.coat, 1)
  layer(10, 11, metal.sun, 0.9)
  layer(11, 12, metal.bronze, 0.9)
  layer(12, 14, c.trim, 1)
  layer(14, 15, sea.deep, 0.94)
  const pipe = b.count
  for (const side of [-1, 1]) {
    const edge = rows.map((t) => cloakPoint(side * (Math.PI - 0.07 - 0.38 * t), t))
    b.line(c.trim, 0.73, edge, 7)
    b.line(
      metal.sun,
      0.15,
      rows.map((t) => {
        const p = cloakPoint(side * (Math.PI - 0.14 - 0.38 * t), t)
        p[2] -= 0.16
        return p
      }),
      5
    )
  }
  // 仅背面有第二层斜裁布片，风把左下角吹向海面。
  const flap = (s: number, t: number): XYZ => {
    const a = mix(-1.44, 0.37, s)
    const f = Math.sin(s * Math.PI),
      wave = Math.cos(a * 7 - 0.28)
    const x = (18.8 + t * 3.1) * Math.sin(a) - 3.25 - t * (3.14 + 3 * f) + wave * t
    const y = 116.23 - t * (9.2 + 16.29 * f) + wave * 1.32 * t
    const z = (13.71 + 6.59 * t) * Math.cos(a) - 1.75 + t * 2.11 + wave * 0.81
    return [x, y, z]
  }
  const flapStart = b.count
  const seamRow = rows.indexOf(0.79) * (columns + 1)
  const stitches: number[] = []
  const ends = [0, 0.24, 0.46, 0.67, 0.87, 0.9, 0.98, 1]
  for (const [j0, j1, color] of [
    [0, 4, c.coat],
    [4, 5, metal.gold],
    [5, 6, c.trim],
    [6, 7, sea.deep],
  ]) {
    b.grid(
      28,
      j1 - j0,
      (s, _v, _i, j) => {
        const t = ends[j + j0]
        b.v(...flap(s, t), color, 0.67 + 0.15 * t + 0.096 * Math.cos(s * 14))
        stitches.push(seamRow + mix(19, 35.27, s), s, t)
      },
      false,
      true
    )
  }
  // 抬肘收线时滚边会挤成弧线，把金线和深蓝绲条缝回每一圈的布片上。
  const seam = (rest: Float32Array, live: Float32Array) => {
    const count = rows.length
    for (let i = 0; i < 2; ++i)
      for (let j = 0; j < count; ++j) {
        const first = pipe + i * count * 12
        const k = (anchor[j] + i * columns) * 3
        const adjacent = k + (i ? -3 : 3)
        const u = (0.07 * (columns * 0.5)) / (Math.PI - 0.07 - 0.38 * rows[j])
        for (let d = 0; d < 3; d++) {
          const change = live[k + d] - rest[k + d]
          const shade = mix(change, live[adjacent + d] - rest[adjacent + d], u)
          for (let l = 0; l < 7; l++) {
            const idx = (first + j * 7 + l) * 3 + d
            live[idx] = rest[idx] + change
          }
          for (let l = 0; l < 5; l++) {
            const idx = (first + count * 7 + j * 5 + l) * 3 + d
            live[idx] = rest[idx] + shade
          }
        }
      }
  }
  return { flapStart, stitches, seam, pipe }
}

function shoulderStrap(b: Sculpt) {
  const pts: [number, number, number][] = [
    [12.28, 92.88, 15.76],
    [12.68, 97, 16.17],
    [13.1, 104.1, 17.42],
    [13.77, 111.51, 17.92],
    [14.12, 119, 15.3],
    [13.86, 125, 12.41],
    [13.52, 130.32, 8.51],
    [13.17, 132.79, 0.36],
    [13.38, 130.71, -7.27],
    [13.21, 125.51, -11.03],
    [12.63, 117.96, -12.92],
    [11.74, 110.14, -14.07],
    [11.41, 103.14, -8.05],
    [11.74, 97.42, -6.61],
    [11.66, 94.91, -5.43],
  ]
  b.stroke(
    boot.rim,
    pts.map(([x, y, z]) => [x, y, z, 1.44, 0.46]),
    [1, 0, 0],
    8,
    2
  )
  b.stroke(
    boot.leather,
    pts.map(([x, y, z], i) => [x + 0.12, y + 0.11, z + (i < 8 ? 0.23 : -0.23), 1.18, 0.42]),
    [1, 0, 0],
    8,
    2
  )
  b.line(
    boot.seam,
    0.114,
    pts.map(([x, y, z], i) => [x + 0.96, y + 0.22, z + (i < 8 ? 0.42 : -0.42)]),
    5,
    2
  )
  const mark = b.count
  buckle(b, 14.01, 116.39, 16.74, 1.52, 1.78)
  b.transform(mark, (p) => {
    p.z -= (p.y - 116.39) * 0.37
  })
  buckle(b, 12.76, 117.44, -13.61, 1.42, 1.62, -1)
}

/** 双臂举起时，披肩两角沿锁骨收拢，后摆被穿过肩后的气流托高。背包带仍绕过肩峰。 */
function flyingCape(rest: Float32Array, flapStart: number, flapEnd: number, strap: number, stitches: number[]) {
  const pose = new Float32Array(rest.length),
    pull = new Float32Array(rest.length / 3)
  for (let i = 0, k = 0; k < rest.length; ++i, k += 3) {
    const x = rest[k],
      y = rest[k + 1],
      z = rest[k + 2],
      a = Math.abs(x)
    if (i >= strap) {
      const buckle = smooth((y - 100) / 19)
      pose[k] = x - 0.06 * buckle
      pose[k + 1] = y + 0.91 * smooth((y - 121) / 9)
      pose[k + 2] = z + (z > 0 ? 1.12 + 5.33 * smooth((126 - y) / 13) : -1.23) * buckle
      continue
    }
    const hem = i >= flapStart && i < flapEnd
    const sleeve = smooth((a - 8.7) / 10.21)
    const depth = smooth((z + 4.14) / 16.11)
    const tail = smooth((129.6 - y) / 28.71) * depth
    if (hem) {
      // 斜裁布片的上边缝在披肩内层。先顺着衣身垂下，越过深蓝滚边再向后扬起。
      const j = (i - flapStart) * 3
      const column = stitches[j],
        s = stitches[j + 1],
        t = stitches[j + 2]
      const from = Math.floor(column),
        m = from * 3,
        h = column - from
      const bell = Math.sin(Math.PI * s),
        arc = Math.sin(Math.PI * t)
      pose[k] = mix(pose[m], pose[m + 3], h) - (3.43 + 9.31 * bell + 2.46 * (1 - s)) * t
      pose[k + 1] = mix(pose[m + 1], pose[m + 4], h) - (11.64 + 13.13 * bell + 5.73 * (1 - s)) * t - 1.43 * arc
      pose[k + 2] =
        mix(pose[m + 2], pose[m + 5], h) - 0.71 - 1.27 * arc + (6.03 + 4.43 * bell + 3.7 * (1 - s)) * t * t
      pull[i] = mix(mix(pull[from], pull[from + 1], h), 0.54 + 0.26 * bell, t)
      continue
    }
    const side = sleeve * smooth((14.36 - Math.abs(z + 0.74)) / 10.74)
    const gather = smooth((a - 9.16) / 21)
    const arch = Math.max(0, 132.09 - y) * side
    const coat = tail * (1 - 0.7 * smooth((x - 2.6) / 10.11))
    pull[i] = coat * 0.71
    pose[k] = x * (1 - gather * (0.388 - 0.276 * depth))
    pose[k + 1] = y + arch + 1.61 * coat
    pose[k + 2] = z + side * z * 0.37 + coat * 3.23 + 0.6 * sleeve * Math.sign(z)
  }
  return { pose, pull }
}

/** 窗边抬臂时，右前襟沿肩峰绕到背面。滚边与布面使用同一条折线，挎包带仍贴锁骨。 */
function carriageFolds(rest: Float32Array, edge: number, strap: number, staged = false) {
  const shape = new Float32Array(rest.length),
    weight = new Float32Array(edge)
  for (let i = 0, k = 0; i < edge; ++i, k += 3) {
    const x = rest[k],
      y = rest[k + 1],
      z = rest[k + 2]
    if (x === 0) continue
    const a = Math.atan2(Math.abs(x), 1.67 * z)
    const w = staged ? smooth((a - 0.49) / 0.72) : smooth((a - 0.34) / 0.59)
    if (w === 0) continue
    const r = Math.hypot(x, 1.67 * z)
    const tail = smooth((131.1 - y) / 14.31)
    const u = smooth((a - 0.58) / 2.31)
    const arc = staged ? 0.49 + 0.332 * (a - 0.49) : 0.31 + 0.733 * u + 0.339 * tail
    shape[k] = Math.sign(x) * r * Math.sin(arc)
    shape[k + 1] = y + 1.23 * u + Math.sin(7.11 * a) * tail * 1.019
    shape[k + 2] = (r * Math.cos(arc)) / 1.67 + 0.78
    weight[i] = w
  }
  for (let k = strap * 3; k < rest.length; k += 3) {
    const x = rest[k],
      y = rest[k + 1],
      z = rest[k + 2]
    const pad = smooth((y - 109.7) / 14.91) * smooth((14.31 - z) / 15)
    shape[k] = x - pad * 5.61
    shape[k + 1] = y + 0.87 * pad
    shape[k + 2] = z - 1.42 * pad
  }
  return { shape, weight }
}

function settleCloth(mesh: Mesh, puppet: Group) {
  const relative = new Matrix4()
  const array = mesh.geometry.getAttribute('position').array
  return () => {
    mesh.updateWorldMatrix(true, false)
    relative.copy(puppet.matrixWorld).invert().multiply(mesh.matrixWorld)
    const m = relative.elements
    for (let k = 0; k < array.length; k += 3) {
      const y = m[1] * array[k] + m[5] * array[k + 1] + m[9] * array[k + 2] + m[13]
      if (y > 0.71) continue
      const lift = 0.51 - y + 0.04 * Math.sin(array[k + 2])
      array[k] += lift * m[1]
      array[k + 1] += lift * m[5]
      array[k + 2] += lift * m[9]
    }
  }
}

export function travelCape(torso: Group, kind: Kind, bagAnchor: Group) {
  const c = colors[kind]
  const b = new Sculpt()
  const { flapStart, stitches, seam: stitchEdge, pipe } = capeHem(b, c)
  const flapEnd = b.count
  shell(b, -2.64, 122.25, 15.17, 5.07, 1, -0.38)
  const strap = b.count,
    seam = b.indices.length
  shoulderStrap(b)
  const mesh: Mesh = b.finish(torso, '海风披肩与金贝壳', cloth)
  const indices = b.indices.length
  let passing: typeof cloth | undefined,
    changing = false
  mesh.position.y = -waistHeight
  const buf = clothBuffer(mesh)
  const normals = fabricNormals(mesh, flapEnd)
  const clearLog = drapeAroundLog(mesh)
  const settle = settleCloth(mesh, torso.parent!.parent! as Group)
  const weights: number[] = []
  const sides: number[] = []
  const drapes: number[] = []
  const attachment = new Vector3()
  const direction = new Vector3()
  const sleeve = new Vector3()
  const railPose = new Matrix4()
  const align = [new Quaternion(), new Quaternion()]
  const actual = [
    { x: 0, z: 0 },
    { x: 0, z: 0 },
  ]
  let trainFold: ReturnType<typeof carriageFolds> | undefined, highFold: ReturnType<typeof carriageFolds> | undefined
  let sky: ReturnType<typeof flyingCape> | undefined
  for (let k = 0; k < buf.rest.length; k += 3) {
    const x = buf.rest[k],
      y = buf.rest[k + 1],
      z = buf.rest[k + 2]
    weights.push(smooth((128 - y) / 27) * clamp((8 - x) / 16) * clamp((z + 15) / 14))
    sides.push(smooth((Math.abs(x) - 5.6) / 14.66) * smooth((136 - y) / 10.8))
    drapes.push(smooth((132 - y) / 19) * smooth((z + 8) / 18))
  }
  return (
    time: number,
    run: number,
    air: number,
    gait: number,
    left: Group,
    right: Group,
    scene?: Performance,
    homeCape = 0
  ) => {
    const { live, rest } = buf
    const flight = scene?.flight ?? 0
    const train = onBoard(scene?.action)
    const angling = scene?.action === 'angling'
    const action = scene?.action
    const liftArms =
      action === 'drink' ||
      action === 'fear' ||
      action === 'wave' ||
      action === 'bite' ||
      action === 'poison' ||
      action === 'knife' ||
      action === 'candle' ||
      action === 'pet' ||
      action === 'crouch'
    const wrap =
      liftArms ||
      !scene ||
      action === 'sleep' ||
      action === 'sit' ||
      action === 'fall' ||
      action === 'ride' ||
      action === 'idle'
    const gatherArms = liftArms ? 1 : scene ? 0 : smooth((0.51 - run) / 0.38) * (1 - smooth(air / 0.26))
    const support = wrap || train || angling
    if (train) railPose.multiplyMatrices(torso.parent!.matrix, torso.matrix)
    const paddling = scene?.action === 'paddle'
    const portrait = paddling ? 0.864 : (scene?.guide?.reach ?? scene?.focus?.weight ?? 0)
    if (flight > 0 || (!train && portrait > 0)) sky ??= flyingCape(rest, flapStart, flapEnd, strap, stitches)
    bagAnchor.getWorldPosition(attachment)
    torso.worldToLocal(attachment)
    if (scene || wrap) {
      for (let j = 0; j < 2; j++) {
        const part = j ? right : left
        direction.set(0, -1, 0).applyQuaternion(part.quaternion)
        if (support || portrait) align[j].copy(part.quaternion).invert()
        // 打水时手肘会高过肩头，布边只跟随前后分量，避免跨过正上方时突然翻面。
        const wet = action === 'swim' || action === 'paddle'
        actual[j].x = Math.atan2(-direction.z, wet ? 0.41 + Math.max(0, -direction.y) : -direction.y)
        actual[j].z = Math.asin(clamp(direction.x, -1, 1)) * (wet ? 0.74 : 1)
      }
    }
    const lift = run * (4.78 + 1.9 * Math.sin(gait * 2 + 0.48)) + air * 4.71
    const wave = 1.19 * Math.sin(time * 2.44) + 0.43 * Math.sin(time * 4.9)
    const trailLeft = scene ? 0 : smooth((-left.rotation.x - 0.53) / 0.576)
    const trailRight = scene ? 0 : smooth((-right.rotation.x - 0.53) / 0.576)
    const swing = train
      ? smooth(Math.max(actual[1].x - 0.51, portrait * 0.832 - 0.151) / 0.66) * smooth(portrait / 0.241)
      : 0
    const sweepLeft = gatherArms
      ? gatherArms *
        smooth((Math.hypot(Math.max(0, actual[0].x), Math.max(0, -actual[0].z - 0.22)) - 0.294) / 1.127) *
        smooth((actual[0].x + 0.48) / 0.764)
      : 0
    const sweepRight = gatherArms
      ? gatherArms *
        smooth((Math.hypot(Math.max(0, actual[1].x), Math.max(0, actual[1].z - 0.22)) - 0.294) / 1.127) *
        smooth((actual[1].x + 0.48) / 0.764)
      : swing
    if (sweepRight || sweepLeft) {
      if (train) trainFold ??= carriageFolds(rest, flapStart, strap)
      else highFold ??= carriageFolds(rest, flapStart, strap, true)
    }
    const rail = train ? trainFold : highFold
    const sweep = angling ? smooth((actual[0].x - 0.483) / 0.449) * smooth((actual[0].z + 0.716) / 0.646) : 0
    const tuckLeft = train ? 0 : portrait * smooth((actual[0].x - 0.76) / 0.96)
    const tuckRight = train ? 0 : portrait * smooth((actual[1].x - 0.76) / 0.96)
    // 替潮时只淡去披风与贝壳。原有的肩带继续托着挎包，其他镜头仍只绘制一个网格。
    const pass = scene?.pillow ? 0 : smooth(homeCape)
    if (pass > 0 && pass < 1) {
      if (!passing) {
        passing = cloth.clone()
        passing.transparent = true
        passing.depthWrite = false
      }
      if (!changing) {
        mesh.geometry.addGroup(0, seam, 0)
        mesh.geometry.addGroup(seam, indices - seam, 1)
        mesh.material = [passing, cloth]
        changing = true
      }
      passing.opacity = 1 - pass
    } else if (changing) {
      mesh.material = cloth
      mesh.geometry.clearGroups()
      changing = false
    }
    mesh.geometry.setDrawRange(pass === 1 ? seam : 0, scene?.pillow ? seam : Infinity)
    const count = scene?.pillow ? strap : weights.length
    for (let i = 0, k = 0; i < count; i++, k += 3) {
      if ((angling || wrap) && i >= pipe && i < flapStart) continue
      const x = rest[k],
        y = rest[k + 1],
        z = rest[k + 2],
        f = weights[i]
      const arm = scene ? actual[x < 0 ? 0 : 1] : x < 0 ? left.rotation : right.rotation
      const ax = sides[i]
      const flap = i >= flapStart && i < flapEnd
      const segment = i >= strap ? smooth((y - 97) / 16) : flap && !train ? 1 - portrait * 0.67 : 1
      // 后摆贴着手肘滑动，不让整片披肩随手臂翻过头顶。
      const upper =
        scene?.action === 'drift' || scene?.action === 'swim' || scene?.action === 'paddle'
          ? 1.31
          : scene?.action === 'wave' || scene?.action === 'fear'
            ? 1.04
            : 0.62
      const a =
        clamp(arm.x + 0.09, flap ? -0.34 : -0.52, upper) *
        ax *
        segment *
        (scene && arm.x > 0 ? 1 - 0.7 * smooth((z + 4) / 16) : 1)
      const h = (arm.z - Math.sign(x) * 0.22) * ax * segment * (flap ? 0.69 : 1)
      const ca = Math.cos(a),
        sa = Math.sin(a),
        ch = Math.cos(h),
        sh = Math.sin(h)
      const dx = x - Math.sign(x) * 16.28,
        dy = y - 126.54,
        dz = z - 0.04
      const lifted = dy * ca - dz * sa
      const wind = Math.sin(time * 3.42 + x * 0.133)
      const trail = clamp((-arm.x - 0.18) / 0.96) * ax * drapes[i] * segment
      live[k] =
        x + dx * (ch - 1) - lifted * sh + f * (wave - 1.14 * wind - run * 1.5) + Math.sign(x) * run * ax * 1.23
      live[k + 1] = 126.54 + dx * sh + lifted * ch + f * (wind * 1.62 + lift) * (1 - 0.83 * ax)
      live[k + 2] =
        0.04 + dy * sa + dz * ca + f * (1.46 * wind + lift * 1.2) * (1 - 0.32 * ax) + trail * (flap ? 12.4 : 10.4)
      // 冲刺时，后伸的肘部先把披肩两层一起向上撑开，再沿衣角滑出。
      const pull = x < 0 ? trailLeft : trailRight * 0.69
      if (pull > 0 && (i < flapEnd || (i >= strap && z > 0))) {
        const gather =
          pull * smooth((Math.abs(x) - 3.4) / 14.41) * smooth((131.47 - y) / 13.01) * smooth((z + 4.89) / 10.81)
        live[k + 1] += gather * (flap ? 7.34 : i >= strap ? 5.78 : 5.38)
        live[k + 2] += gather * (flap ? 2.16 : i >= strap ? 1.95 : 1.04)
        if (i >= strap) {
          live[k + 1] += pull * 0.74 * smooth((y - 122) / 6.7)
          live[k + 2] += pull * 2.35 * smooth((116 - y) / 5.38)
        }
      }
      const gathered =
        flight ||
        Math.max(
          paddling ? 0.63 * ax : 0,
          (x < 0 ? tuckLeft : tuckRight) * smooth((Math.abs(x) - 3.4) / 8.71),
          flap && !train ? portrait * 0.59 : 0
        )
      if (gathered > 0 && sky) {
        const skyPull = sky.pull[i]
        live[k] = mix(live[k], sky.pose[k] + skyPull * (wave - 1.42 * wind - 1.9), gathered)
        live[k + 1] = mix(live[k + 1], sky.pose[k + 1] + skyPull * (wind * 2.85 + 1.18 * lift), gathered)
        live[k + 2] = mix(live[k + 2], sky.pose[k + 2] + skyPull * (0.81 * wind + lift * 0.71), gathered)
      }
      const sweepArm = x > 0 ? sweepRight : sweepLeft
      if (rail && sweepArm) {
        if (i < flapStart && (x > 0 || wrap)) {
          const fold = rail.weight[i] * sweepArm
          const arc = train ? Math.sin(fold * Math.PI) : Math.sin(sweepArm * Math.PI) * rail.weight[i]
          const liftSide = wrap ? smooth((Math.abs(arm.z) - 0.39) / 0.56) : 0
          const flank = smooth((Math.abs(x) - 2.31) / 8.14)
          live[k] = mix(live[k], rail.shape[k], fold) + Math.sign(x) * (8.91 + 6.73 * liftSide) * arc * flank
          live[k + 1] =
            mix(live[k + 1], rail.shape[k + 1], fold) +
            arc * (2.73 + 7.421 * liftSide + 8.23 * smooth((-z - 0.31) / 9.63)) * flank
          live[k + 2] =
            mix(live[k + 2], rail.shape[k + 2], fold) -
            arc * (2.33 - 11.49 * liftSide + 2.6 * smooth((-z - 0.28) / 8.71)) * flank
        } else if (i >= strap) {
          live[k] = mix(live[k], rail.shape[k], sweepArm)
          live[k + 1] = mix(live[k + 1], rail.shape[k + 1], sweepArm)
          live[k + 2] = mix(live[k + 2], rail.shape[k + 2], sweepArm)
        }
      }
      if (sweep && i < flapStart && x < 0) {
        // 左肘在胸前摇轮时，先把披肩滚边向侧上方拢起，再允许袖口托住整片布料。
        const gather = sweep * smooth((130.4 - y) / 13.31) * smooth((0.831 - z) / 11.43) * smooth((-x - 1.6) / 6.44)
        live[k] -= 2.14 * gather
        live[k + 1] += 6.34 * gather
        live[k + 2] -= 0.91 * gather
      }
      if ((support || portrait) && i < flapStart && Math.abs(x) > (support ? 2.16 : 8.1)) {
        // 抬手时把肩前的布料放到袖筒外侧。袖口之后逐渐放手，避免随小臂折返。
        const side = x < 0 ? -1 : 1,
          shoulder = x < 0 ? left : right
        sleeve
          .set(live[k] - side * 16.28, live[k + 1] - 126.54, live[k + 2] - 0.04)
          .applyQuaternion(align[x < 0 ? 0 : 1])
        const y = sleeve.y
        if (y < (support ? 5.31 : 3.12) && y > (angling || wrap ? -23.4 : -19.23)) {
          const dx = sleeve.x - side * 0.48,
            dz = sleeve.z
          const up = support ? Math.max(0, y + 1.31) : 0
          const r = Math.sqrt(dx * dx + 0.869 * dz * dz + up * up)
          const limit = Math.max(6.32, 8.48 - 0.0314 * (y + 9) ** 2) + (wrap ? 0.456 : support ? 0.251 : 0)
          const d = limit - r
          if (d > -0.78 && r > 0.001) {
            const padding = 0.5 * (d + Math.sqrt(d * d + 0.22))
            const weight = support ? 1 : portrait * smooth((3.12 - y) / 4.21)
            const push =
              (Math.min(wrap ? 7.46 : support ? 6.24 : 4.41, padding) *
                weight *
                (angling || wrap ? smooth((23.4 + y) / 4.21) : smooth((19.23 + y) / (train ? 1.36 : 2.54)))) /
              r
            sleeve.set(dx * push, up * push, dz * push).applyQuaternion(shoulder.quaternion)
            live[k] += sleeve.x
            live[k + 1] += sleeve.y
            live[k + 2] += sleeve.z
          }
        }
      }
      if (portrait && !train && flap) {
        const under = smooth((y - 95.46) / 13.16) * portrait
        live[k + 2] -= 3.12 * under
        live[k] += 2.14 * under
      }
      if (train && live[k] > 11.3) {
        // 肩前的披肩角从窗台内侧掠过。计算到木条边缘的距离，留一点活动余量。
        const m = railPose.elements,
          px = live[k],
          py = live[k + 1] - waistHeight,
          pz = live[k + 2]
        const localX = px * m[0] + py * m[4] + pz * m[8] + m[12]
        const localY = px * m[1] + py * m[5] + pz * m[9] + m[13]
        const overlap = localX - 30.21
        if (overlap > -1 && localY > 86 && localY < 102) {
          const d =
            0.5 *
            (overlap + Math.sqrt(1.13 + overlap * overlap)) *
            smooth((102 - localY) / 3.8) *
            smooth((localY - 86) / 5.3)
          live[k] -= m[0] * d
          live[k + 1] -= m[4] * d
          live[k + 2] -= m[8] * d
        }
      }
      if (i >= strap && pass > 0) {
        // 脱去披风后，肩带贴回内衫，金属搭扣沿肩带内收。
        const upper = smooth((y - 97) / 15)
        const mid = upper * (1 - smooth((y - 119) / 13))
        live[k] = mix(live[k], x - 1.54 * upper, pass)
        live[k + 1] = mix(live[k + 1], y - 0.6 * upper, pass)
        live[k + 2] = mix(live[k + 2], z + mid * (z > 0 ? -4.74 : 2.17), pass)
      }
      if (i >= strap && z > 0) {
        const blend = smooth((112 - y) / 15)
        live[k] = mix(live[k], x + attachment.x - 12.31, blend)
        live[k + 1] = mix(live[k + 1], y + attachment.y + 0.29, blend)
        live[k + 2] = mix(live[k + 2], z + attachment.z - 15.29, blend)
      }
    }
    if (angling || wrap) stitchEdge(rest, live)
    if (scene?.log) clearLog(scene.log)
    if (scene?.sand) settle()
    buf.positions.needsUpdate = true
    normals()
  }
}

/** 把相邻折褶共享的截面分开，保留衣料压褶的净边。 */
export function travelSkirt(pelvis: Group, torso: Group, kind: Kind) {
  const b = new Sculpt(),
    c = colors[kind]
  const rows = [0, 0.35, 1.95, 2.31, 2.98, 3.54, 5.9, 10.4, 16.01, 21.62, 27.58, 32.4, 37.64, 41.28, 44.22]
  const folds = 12
  const weights: number[] = []
  const band = (start: number, end: number, color: number, scale: number) => {
    b.grid(folds * 8, end - start, (s, _v, _i, j) => {
      const a = tau * s,
        x = Math.sin(a),
        z = Math.cos(a)
      const t = rows[start + j] / rows[rows.length - 1]
      const f = 1 - t,
        f2 = f * f
      const fold = Math.cos(a * folds + 0.74 * t)
      const wave = Math.cos(5 * a + 0.63) * 0.68 + Math.sin(a * 3 + 1.74) * 0.32
      const ripple = 1 + (0.062 * fold + 0.026 * wave) * f
      const rx = 10.72 + 21.09 * f ** 1.19 + 1.93 * Math.sin(f * Math.PI)
      const rz = 8.35 + 18.11 * f ** 1.18 + 1.91 * Math.sin(f * Math.PI)
      const y = 98.6 - 44.22 * f + f2 * (-3.71 * z + 0.89 * fold + 0.87 * wave)
      const brightness =
        0.8 + 0.24 * f + 0.093 * wave + (0.16 * fold - 0.21 * Math.max(-fold, 0) ** 3) * (0.28 + 0.71 * f)
      b.v(rx * x * ripple - f2 * 2.31, y, rz * z * ripple + f2 * 3.5, color, brightness * scale)
      weights.push(f, x, z)
    })
  }
  band(0, 1, sea.deep, 0.72)
  band(1, 2, sea.indigo, 0.92)
  band(2, 3, metal.bronze, 0.95)
  band(3, 4, metal.sun, 0.92)
  band(4, 5, sea.deep, 1.04)
  band(5, 14, c.dress, 1.11)
  const mesh = b.finish(pelvis, '海蓝百褶旅行裙', cloth)
  mesh.position.y = -pelvisHeight
  const buf = clothBuffer(mesh, 36)
  const normals = fabricNormals(mesh)
  const settle = settleCloth(mesh, pelvis.parent! as Group)
  const fitted = new Vector3()
  const inverse = new Quaternion(),
    vertical = new Vector3()
  const shape = new Float32Array(weights.length)
  for (let i = 0; i < shape.length; i += 3) {
    const f = weights[i],
      x = weights[i + 1]
    shape[i] = smooth(1.02 - x * 1.3)
    shape[i + 1] = smooth(1.02 + x * 1.3)
    shape[i + 2] = Math.sin(f * 2.7) * 13.2 + f * f * 8.7
  }
  return (
    time: number,
    run: number,
    air: number,
    gait: number,
    left: number,
    right: number,
    seat: number,
    heelL: number,
    heelR: number,
    scene?: Performance
  ) => {
    const { live, rest } = buf
    const train = onBoard(scene?.action)
    const swim = scene?.action === 'paddle'
    if (swim) vertical.set(0, 1, 0).applyQuaternion(inverse.copy(pelvis.quaternion).invert())
    const gust = Math.sin(time * 2.41) * 1.13 + Math.sin(time * 3.21) * 0.38
    const step = Math.sin(gait * 2 + 0.41) * run
    for (let k = 0; k < rest.length; k += 3) {
      const f = weights[k],
        x = weights[k + 1],
        z = weights[k + 2],
        f2 = f * f
      const front = Math.max(0, -z),
        rear = Math.max(0, z)
      const a = Math.max(left * shape[k], right * shape[k + 1])
      const trail = Math.min(left * shape[k], right * shape[k + 1])
      const fore = clamp((a - 0.17) / 1.14),
        back = clamp((-trail - 0.06) / 0.62)
      const heel = Math.max(heelL * shape[k], heelR * shape[k + 1])
      const high = smooth((a - 0.94) / 0.38) * f2 * 5.18 * (1 - 0.6 * air)
      const lift = front * (fore * fore * shape[k + 2] + seat * 6.86 * f2 + high) + rear * (back * 4.82 + heel) * f2
      live[k] = rest[k] + f2 * (gust * (1.42 - x * 0.34) - 1.9 + x * (air * 2.27 + run * 1.83 + step * 0.79))
      live[k + 1] = rest[k + 1] + lift + f2 * ((1.5 + rear * 4.01) * (run + 0.23 * step) + air * 2.17 + gust * x)
      live[k + 2] =
        rest[k + 2] +
        f2 * rear * (back * 12.2 + air * 3.12 + run * 6.28) -
        front * f * (0.79 + 0.21 * f) * fore * 23.68
      // 最上面几圈裙褶缝在腰封内侧。跑跳抬膝时，只有离开腰封的布片跟腿向前。
      if (f < 0.51 && !scene?.sand && seat < 0.01) {
        const keep = smooth((0.47 - f) / 0.29) * (1 - (scene?.fold ?? 0))
        const size = Math.hypot(rest[k] / 13.46, rest[k + 2] / 9.91)
        const shrink = smooth((0.25 - f) / 0.098) * (1 - Math.min(1, 1 / size))
        fitted
          .set(rest[k] * (1 - shrink), rest[k + 1] - waistHeight, rest[k + 2] * (1 - shrink))
          .applyQuaternion(torso.quaternion)
          .add(torso.position)
        live[k] = mix(live[k], fitted.x, keep)
        live[k + 1] = mix(live[k + 1], fitted.y + pelvisHeight, keep)
        live[k + 2] = mix(live[k + 2], fitted.z, keep)
      }
      if (scene?.action === 'drift' || scene?.action === 'swim') {
        const swirl = Math.sin(time * 2.9 + f * 3.1 + x * 1.1)
        live[k] += f2 * 3.14 * swirl
        live[k + 1] += f2 * (5.2 + 3.1 * swirl)
        live[k + 2] += f2 * (11.46 - 0.31 * swirl)
      }
      if (swim) {
        // 裙褶顺水向后收，左右脚蹬水时在腰线以下留下错开的涟漪。
        const eddy = Math.sin(time * 5.41 + f * 3.92 + x * 1.53)
        live[k] += f2 * (1.86 * eddy - 2.37 * x)
        live[k + 1] += f2 * (1.31 + 1.23 * eddy)
        live[k + 2] += f2 * (1.84 + 0.82 * eddy)
        // 迎水的一侧稍微贴腿，后摆压在水面以下，避免裙边从挎包后方反复冒出。
        const excess =
          pelvis.position.y +
          live[k] * vertical.x +
          (live[k + 1] - pelvisHeight) * vertical.y +
          live[k + 2] * vertical.z -
          101.76
        if (excess > -2.35) {
          const sink = 0.5 * (excess + Math.sqrt(excess * excess + 0.91))
          live[k] -= vertical.x * sink
          live[k + 1] -= vertical.y * sink
          live[k + 2] -= vertical.z * sink
        }
      }
      if (scene?.flightShin && f > 0.38 && z > 0.38) {
        // 左脚在风里向后收。用小腿的水平投影托起靴口上方的几褶布，避免后摆被靴筒穿过。
        const { base, direction: d } = scene.flightShin
        const dx = live[k] - base.x,
          dz = live[k + 2] - base.z
        const norm = d.x * d.x + d.z * d.z
        const offset = (d.x * dx + d.z * dz) / Math.max(0.51, norm)
        if (offset > 0 && offset < 38 && norm > 0.51) {
          const r2 = (dx - d.x * offset) ** 2 + (dz - d.z * offset) ** 2
          const target = pelvisHeight + base.y + d.y * offset + 7.3 - 0.049 * r2 + 6.6 * (1 - f)
          const weight =
            smooth(offset / 9) * smooth((39 - offset) / 9) * smooth((196 - r2) / 102) * smooth((norm - 0.51) / 0.28)
          live[k + 1] += weight * Math.max(0, target - live[k + 1])
        }
      }
      if (scene?.fold) {
        live[k + 1] = Math.max(live[k + 1], pelvisHeight - 44 + scene.fold * 14.68)
        if (scene.action === 'crouch' || scene.action === 'pet') {
          const leftKnee = smooth((0.31 - x) / 0.51) * smooth((0.19 - z) / 0.76)
          const shape = pelvisHeight + 15.61 - 19.31 * f + 16.96 * Math.sin(Math.PI * f)
          live[k + 1] += Math.max(0, shape - live[k + 1]) * leftKnee * scene.fold
          live[k + 2] -= 10.72 * leftKnee * f * scene.fold
          if (scene.action === 'pet') {
            // 布料被左膝托起，正中一束往里折，给仰起下巴的猫留出空隙。
            const center = smooth((18.16 - Math.abs(live[k] - 0.49)) / 11.94)
            const limit = -29.74 - 7.11 * scene.fold
            live[k + 2] += Math.max(0, limit - live[k + 2]) * center
          }
          if (scene.knee && live[k + 2] < -18) {
            const knee = scene.knee
            const r = (live[k] - knee.x) ** 2 + (live[k + 1] - pelvisHeight - knee.y) ** 2
            const bulge = 7.1 - r * 0.059
            const lift = Math.max(0, live[k + 2] - knee.z + bulge)
            if (r < 157) live[k + 2] -= lift * smooth((157 - r) / 78) * smooth((-live[k + 2] - 18) / 9)
          }
        }
      }
      if (train) {
        // 客车坐垫宽而平。前褶搭在双膝上，侧褶延着坐面摊开，后褶压在腰下。
        const front = smooth((0.31 - z) / 1.07)
        const knee = 15.61 - 12.31 * f + 7.13 * Math.sin(f * Math.PI)
        const top = waistHeight + 2.6
        live[k] = rest[k] * (1 + 0.052 * f) - run * 2.9 * f2
        live[k + 1] = mix(Math.max(pelvisHeight - 8.42, rest[k + 1]), pelvisHeight + knee, front)
        live[k + 1] += f2 * (0.41 + run * 0.72) * x * gust
        live[k + 1] = Math.max(pelvisHeight - 7.91, live[k + 1])
        live[k + 2] = rest[k + 2] - f * (13.72 + 8.29 * front)
        if (f < 0.316) {
          const pin = smooth((0.316 - f) / 0.217)
          fitted
            .set(rest[k], top - waistHeight - 41.14 * f, rest[k + 2])
            .applyQuaternion(torso.quaternion)
            .add(torso.position)
          live[k] = mix(live[k], fitted.x, pin)
          live[k + 1] = mix(live[k + 1], fitted.y + pelvisHeight, pin)
          live[k + 2] = mix(live[k + 2], fitted.z, pin)
        }
      } else if (scene?.action === 'ride' || scene?.action === 'helm') {
        // 中间座板上方留出布料厚度，前侧沿膝盖下垂，后侧绕过板边。
        const panel = smooth((0.27 - z) / 0.96)
        const knee = 15.61 - 13.87 * f + 15.12 * Math.sin(f * Math.PI)
        const skirtZ = rest[k + 2] - f * (13.9 + front * 15.3)
        const outer = smooth((Math.abs(skirtZ + 1.1) - 12.8) / 6.7)
        const base = Math.max(-9.51 - 6.46 * outer, rest[k + 1] - pelvisHeight)
        live[k] = rest[k] * (1 - 0.108 * f)
        live[k + 1] = pelvisHeight + mix(base, knee, panel) + 0.29 * x * gust
        live[k + 2] = skirtZ
      } else if (seat > 0.001) {
        const panel = smooth((0.1 - z) / 0.79)
        const knee = 15.6 - f * 5.21 + (20.1 + 5.73 * x) * Math.sin(f * Math.PI) + 6.71 * f2 * smooth(0.49 - x)
        const back = Math.max(-14.69 + f2 * 1.61, rest[k + 1] - pelvisHeight)
        live[k] = mix(live[k], rest[k] * (1 + f2 * 0.14), seat)
        live[k + 1] = mix(live[k + 1], pelvisHeight + mix(back, knee, panel), seat)
        live[k + 2] = mix(live[k + 2], rest[k + 2] - f * (16.91 + front * 14.38), seat)
      }
    }
    if (scene?.sand) settle()
    buf.positions.needsUpdate = true
    normals()
  }
}

export function leatherBag(pelvis: Group) {
  const pivot = joint(pelvis, '挎包吊点', 12.3, 12.71, 15.28)
  const b = new Sculpt()
  const e = 0x8e4a2a,
    p = 0xbb6d3e
  b.box(boot.rim, 0, -8.36, 0.1, 9.37, 7.67, 3.8, 0.89, 24)
    .box(e, 0, -8.01, 0.56, 9.1, 7.51, 3.65, 1.05, 24)
    .box(boot.leather, 0, -8.5, 2.91, 8.56, 7.09, 1.32, 0.79, 24)
    .box(0x9b5231, 0, -8.45, 3.18, 8.22, 6.8, 1.32, 0.82, 24)
    .box(boot.rim, 0, -4.58, 3.49, 9.28, 4.31, 1.68, 0.64, 24)
    .box(0xae6037, 0, -4.32, 3.71, 9.08, 4.18, 1.61, 0.71, 24)
    .box(boot.leather, 0, -9.65, 5.02, 1.74, 4.08, 0.46, 0.33, 16)
    .box(0x77402a, 0, -9.52, 5.27, 1.35, 3.79, 0.43, 0.27)
  for (const sign of [-1, 1]) {
    b.box(boot.rim, sign * 8.15, -7.85, 3.91, 0.54, 6.93, 0.79, 0.28, 12)
    b.box(p, sign * 8.14, -7.82, 4.14, 0.27, 6.72, 0.59, 0.22, 12)
    b.oval(metal.gold, sign * 7.35, -6.87, 5.12, 0.39, 0.39, 0.34, 7, 4)
    b.oval(metal.sun, sign * 7.39, -6.74, 5.39, 0.16, 0.17, 0.12, 6, 3)
    b.line(boot.seam, 0.13, [
      [sign * 8.54, -1.34, 5.01],
      [sign * 8.38, -5.27, 5.09],
      [sign * 8.06, -7.38, 5.15],
      [sign * 6.48, -7.91, 5.32],
      [sign * 1.87, -7.89, 5.36],
    ])
    b.box(boot.rim, sign * 8.67, -4.85, -0.37, 0.91, 3.74, 1.17, 0.58)
    b.oval(metal.bronze, sign * 9.39, -4.61, 0.33, 0.41, 0.62, 0.56, 8, 5)
  }
  buckle(b, 0, -10.27, 5.81, 1.73, 1.82)
  b.oval(metal.gold, 0, -6.77, 5.72, 0.36, 0.38, 0.21, 7, 4)
  b.finish(pivot, '牛皮挎包与黄铜搭扣')
  const folded = new Sculpt()
  const loop: XYZ[] = [
    [-8.71, -4.16, 0.41],
    [-11.36, -1.7, 4.73],
    [-11.71, 4.42, 5.51],
    [-5.21, 6.17, 5.61],
    [0.07, 4.28, 5.31],
    [8.41, 6.14, 5.42],
    [13.17, 2.77, 5.22],
    [12.33, -3.14, 4.77],
    [8.71, -4.21, 0.41],
  ]
  folded.stroke(
    boot.rim,
    loop.map(([x, y, z]) => [x, y, z, 0.51, 1.41]),
    [0, 0, 1],
    8,
    3
  )
  folded.stroke(
    boot.leather,
    loop.map(([x, y, z]) => [x, y, z - 0.19, 0.49, 1.12]),
    [0, 0, 1],
    7,
    3
  )
  folded.line(
    boot.seam,
    0.11,
    loop.map(([x, y, z]) => [x, y + 0.56, z - 0.68]),
    5,
    3
  )
  buckle(folded, -5.27, 6.26, 4.71, 1.41, 1.74, -1)
  const strap = folded.finish(pivot, '枕边收起的肩带')
  strap.visible = false
  const inverse = new Quaternion(),
    flat = new Quaternion(),
    mat = new Matrix4(),
    point = new Vector3()
  flat.setFromAxisAngle(new Vector3(1, 0, 0), Math.PI * 0.5)
  return {
    anchor: pivot,
    update: (
      time: number,
      run: number,
      gait: number,
      air: number,
      tilt: number,
      arm: number,
      roll: number,
      scene?: Performance
    ) => {
      strap.visible = !!scene?.pillow
      if (scene?.pillow) {
        inverse.copy(pelvis.quaternion).invert()
        pivot.position
          .set(-0.86, 6.37 + (scene.pillowHeight ?? 0), 75.44)
          .sub(pelvis.position)
          .applyQuaternion(inverse)
        pivot.quaternion.copy(inverse).multiply(flat)
        return
      }
      pivot.rotation.set(
        -0.09 + run * (0.097 * Math.cos(gait * 2) - 0.154) - air * 0.21,
        0.39 + 0.07 * Math.sin(gait) * run,
        0.077 + 0.032 * Math.sin(time * 3) + 0.09 * run * Math.sin(gait + 0.51)
      )
      pivot.position.x = 12.3 - 2.27 * run * smooth((-arm - 0.08) / 0.53) - 1.62 * clamp((-roll - 0.065) / 0.159)
      pivot.position.y = 12.71 + run * (1.4 - 0.92 * Math.cos(gait * 2))
      pivot.position.z = 15.28 + clamp(tilt) * 3.22
      if (scene?.sand) {
        const angle = Math.sin(pelvis.rotation.x)
        pivot.position.x += angle * 8.46
        pivot.updateMatrix()
        pelvis.updateMatrix()
        const m = mat.multiplyMatrices(pelvis.matrix, pivot.matrix).elements
        const low =
          m[13] - 8.14 * m[5] + 1.17 * m[9] - 9.37 * Math.abs(m[1]) - 7.99 * Math.abs(m[5]) - 5.04 * Math.abs(m[9])
        if (low < 0.41) {
          inverse.copy(pelvis.quaternion).invert()
          pivot.position.add(point.set(0, 0.41 - low, 0).applyQuaternion(inverse))
        }
      }
    },
  }
}
