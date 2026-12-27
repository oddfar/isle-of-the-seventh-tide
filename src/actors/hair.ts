import { Group, Quaternion, Vector3 } from 'three'
import { streamers, type StreamerGuide } from './streamers'
import { Sculpt, clamp, cloth, clothBuffer, cubic, joint, mix, smooth, tau, type Strand, type XYZ } from './shape'
import { berry, colors, metal, type Kind, type Palette, type ActorPose } from './palette'

/** 整束头发按曲线造型，明暗带沿梳理方向变化，发尖不做圆帽。 */
export function lock(b: Sculpt, color: number, rows: Strand[], axis: XYZ, glint = 1, n = 8) {
  b.stroke(color, rows, axis, n, 3, (a, t) => {
    const rim = 0.74 + Math.abs(Math.sin(a)) * 0.39
    const light = 0.5 + 0.5 * Math.sin(a + 0.7)
    const band = Math.max(0, 1 - Math.abs(t - 0.325 - 0.055 * Math.cos(a)) * 17)
    return rim * (0.8 + 0.26 * Math.sin(t * 3.9) + glint * (0.7 * band + 0.22 * light))
  })
}

export function crown(b: Sculpt, c: Palette) {
  b.grid(40, 13, (s, t) => {
    const a = tau * s
    const e = mix(-1.2, 0.46, smooth((-0.24 - Math.cos(a)) / 0.52))
    const q = mix(e, Math.PI * 0.5, t)
    const r = Math.cos(q)
    b.v(
      11.62 * r * Math.sin(a) - 0.6 * t,
      13.8 + 12.68 * Math.sin(q),
      12.2 * r * Math.cos(a) + 0.98,
      c.hairShade,
      0.8 + 0.24 * t
    )
  })
}

/** 发冠用一张连续曲面包住头顶，单独塑形的外层发束只在耳后和发梢处离开曲面。 */
function bob(b: Sculpt, c: Palette) {
  const shape = [
    [26.91, 0.02, 0.02, -0.58, 0.91],
    [26.24, 4.41, 4.8, -0.4, 0.99],
    [24.42, 8.52, 8.72, -0.26, 1.08],
    [21.19, 11.38, 11.71, 0.16, 1.19],
    [16.95, 12.58, 13.07, 0.26, 1.21],
    [12.4, 13.13, 13.29, -0.19, 1.23],
    [7.77, 12.51, 12.89, -1.34, 1.17],
    [3.58, 11.59, 11.72, -2.61, 1.26],
    [1.01, 9.98, 9.75, -4.62, 1.31],
  ]
  function p(a: number, t: number, offset = 0): XYZ {
    const d = smooth((t - 0.36) / 0.64)
    const spin = a + 0.14 * Math.sin(a * 2.7 + 0.13) * (1 - t) - 0.23 * t * t
    const fold = 0.41 * Math.cos(a * 13 + 0.37) + 0.19 * Math.sin(a * 8 - 0.46)
    const extra = offset + fold * Math.sin(t * Math.PI)
    const x = (cubic(shape, t, 1) + extra) * Math.sin(spin) + cubic(shape, t, 3)
    const z = (cubic(shape, t, 2) + extra) * Math.cos(spin) + cubic(shape, t, 4)
    const y = cubic(shape, t, 0) + d * d * (1.17 * Math.sin(a * 11) + 0.85 * Math.sin(a * 7 + 0.57))
    return [x, y, z]
  }
  b.grid(
    92,
    23,
    (s, v) => {
      const a = (s - 0.5) * tau
      const t = v * (1 - 0.64 * smooth((Math.abs(a) - 1.51) / 0.847))
      const fold = 0.49 * Math.sin(a * 13 - 0.24) + 0.36 * Math.cos(a * 7 + 0.13) + 0.15 * Math.sin(a * 19)
      const band = Math.exp(-((t - 0.331 - 0.028 * Math.sin(a * 5)) ** 2) * 471)
      const light = (0.93 + 0.26 * fold + 0.66 * band) * (0.69 + 0.48 * Math.sin(t * Math.PI + 0.43))
      b.v(...p(a, t), c.hair, light)
    },
    true,
    true
  )
  // 里层以散开的深色尖束结束，错开等间距感。
  for (let i = -5; i <= 5; i++) {
    const a = i * 0.331 + 0.05 * Math.sin(i * 2.4)
    const q = (t: number, d: number, w: number, r: number, side: number, y: number): Strand => {
      const v = p(a, t, d)
      return [v[0] + side, v[1] + y, v[2], w, r]
    }
    const curl = Math.sin(i * 1.72 + 0.43)
    lock(
      b,
      c.hairShade,
      [
        q(0.59, -3.18, 2.52, 1.63, 0.32, 0),
        q(0.74, -2.39, 3.54, 1.96, 0.28, 0),
        q(0.89, -1.91, 2.95, 1.87, 0.61, 0),
        q(1, -1.74, 2.18, 1.03, 0.96, -0.17),
        q(1, -1.26, 0.013, 0.01, -1.34 + 2.86 * curl, -2.96 + 1.23 * curl),
      ],
      [Math.cos(a), 0, -Math.sin(a)],
      0.24,
      7
    )
  }
  const bangs = [-1.42, -0.91, -0.52, -0.13, 0.29, 0.67, 1.04, 1.43, 1.71]
  for (let i = 0; i < bangs.length; i++) {
    const a = bangs[i],
      v = Math.sin(a * 5.77 + 0.2)
    const q = (t: number, r: number, w: number, d: number, o = 0, y = 0): Strand => {
      const xy = p(a, t, r)
      return [xy[0] + o, xy[1] + y, xy[2], w, d]
    }
    const sway = 0.7 + v * 0.84
    lock(
      b,
      i % 4 === 0 ? c.hairShade : c.hair,
      [
        q(0.42, -0.01, 0.018, 0.017),
        q(0.59, -0.26, 1.61, 0.71),
        q(0.715, -0.14, 2.64, 1.14),
        q(0.829, 0.21, 2.22, 1.08, -sway * 0.56),
        q(0.934, 1.02, 1.38, 0.67, -sway * 1.46),
        q(1, 1.13, 0.01, 0.01, -sway * 2.16, -1.27 + v * 0.86),
      ],
      [Math.cos(a), 0, -Math.sin(a)],
      0.33
    )
  }
  // 高光分组沿发流延长，短促的副光分布在主光旁边。
  for (const [a, t, len, w] of [
    [-1.57, 0.356, 0.16, 0.038],
    [-1.49, 0.332, 0.07, 0.014],
    [-0.97, 0.29, 0.12, 0.028],
    [-0.86, 0.34, 0.075, 0.014],
    [-0.26, 0.352, 0.062, 0.015],
    [0.22, 0.359, 0.116, 0.029],
    [0.28, 0.34, 0.063, 0.013],
    [0.81, 0.31, 0.16, 0.032],
    [1.54, 0.333, 0.09, 0.028],
    [1.61, 0.345, 0.056, 0.013],
  ]) {
    b.grid(
      3,
      7,
      (u, v) => {
        const h = (u - 0.5) * 2
        const peak = Math.sin(Math.PI * v)
        const direction = a + (v - 0.5) * 0.11 + 0.018 * Math.sin(v * Math.PI)
        b.v(...p(direction + w * h * peak ** 0.71, t + (v - 0.5) * len, 0.06), c.hairGlint, 0.62 + 0.42 * peak)
      },
      false,
      true
    )
  }
  lock(
    b,
    c.hair,
    [
      [-3.97, 18.97, 12.86, 0.19, 0.09],
      [-6.3, 12.82, 13.27, 2.67, 1.16],
      [-10.33, 9.13, 11.87, 2.05, 0.95],
      [-15.36, 8.1, 9.27, 0.87, 0.43],
      [-17.42, 9.73, 8.08, 0.007, 0.01],
    ],
    [1, 0, 0.5],
    0.67
  )
  lock(
    b,
    c.hairShade,
    [
      [1.87, 18.41, 13.24, 0.36, 0.15],
      [0.34, 12.01, 14.04, 1.91, 1.26],
      [-4.18, 7.88, 14.15, 1.16, 0.71],
      [-11.2, 5.25, 12.47, 0.014, 0.011],
    ],
    [1, 0, 0],
    0.47
  )
  // 少量比主轮廓飘得更远的碎发。
  for (const r of [
    [
      [-10.54, 13.52, 4.63, 0.82, 0.59],
      [-14.64, 8.65, 5.98, 0.59, 0.48],
      [-17.13, 6.43, 4.79, 0.32, 0.26],
      [-18.72, 6.56, 2.99, 0.01, 0.01],
    ],
    [
      [-11.98, 10.81, 5.11, 0.41, 0.33],
      [-14.62, 5.05, 3.61, 0.39, 0.27],
      [-15.72, 1.4, 2.77, 0.16, 0.13],
      [-17.52, -0.09, 0.61, 0.02, 0.01],
    ],
    [
      [10.31, 17.38, 5.83, 0.42, 0.33],
      [12.56, 12.66, 6.79, 0.34, 0.28],
      [12.61, 8.77, 5.9, 0.21, 0.19],
      [13.93, 6.21, 4.33, 0.02, 0.02],
    ],
    [
      [7.71, 7.36, 9.52, 0.38, 0.31],
      [5.41, 3.12, 12.14, 0.42, 0.28],
      [3.21, 0.53, 11.73, 0.19, 0.16],
      [0.09, -1.63, 10.81, 0.01, 0.01],
    ],
  ] as Strand[][])
    lock(b, c.hair, r, [1, 0, 0], 0.31, 5)
}

export function fringe(b: Sculpt, c: Palette) {
  // 斜分刘海，一侧露出眉梢，另一侧几缕发丝垂到耳前。
  const front: XYZ = [1, 0, 0]
  const first = b.count
  lock(
    b,
    c.hair,
    [
      [-0.52, 23.91, 2.2, 1.96, 0.79],
      [1.87, 24.38, -4.72, 3.59, 1.49],
      [1.1, 21.42, -9.6, 3.33, 1.74],
      [-0.72, 17.26, -11.54, 2.09, 1],
      [-1.72, 13.35, -11.6, 0.01, 0.01],
    ],
    front
  )
  const left = b.count
  lock(
    b,
    c.hair,
    [
      [1.65, 24.71, -2.71, 1.4, 0.76],
      [-2.65, 23.63, -7.24, 3.34, 1.42],
      [-4.5, 19.92, -9.6, 3.26, 1.55],
      [-6.72, 16.21, -9.04, 2.03, 1.26],
      [-8.37, 12.8, -7.52, 0.012, 0.02],
    ],
    front
  )
  const right = b.count
  lock(
    b,
    c.hair,
    [
      [-0.08, 24.31, -4.39, 1.96, 0.85],
      [3.3, 23.5, -8.4, 2.41, 1.53],
      [5.42, 19.72, -9.46, 2.78, 1.31],
      [7.54, 15.84, -8.53, 1.45, 0.89],
      [8.95, 11.72, -6.84, 0.01, 0.01],
    ],
    front
  )
  lock(
    b,
    c.hair,
    [
      [2.1, 22.42, -9.5, 1.46, 1.61],
      [2.82, 20.1, -11, 1.93, 1.36],
      [3.22, 17.72, -11.28, 1.14, 0.91],
      [4.92, 14.41, -10.07, 0.01, 0.01],
    ],
    front
  )
  lock(
    b,
    c.hair,
    [
      [-1.2, 23.24, -8.94, 1.76, 0.94],
      [-3.38, 20.4, -10.95, 1.91, 0.94],
      [-4.2, 17.74, -11.05, 1.3, 0.72],
      [-3.56, 14.62, -10.92, 0.015, 0.013],
    ],
    front
  )
  if (c === colors.hero) {
    // 碎光沿每一束发丝的真实截面贴合，低头时也能看清分束和发流。
    const point = new Vector3(),
      adjacent = new Vector3(),
      out = new Vector3(),
      n = new Vector3()
    const streak = (start: number, from: number, to: number, angle: number, spread: number, shine: number) => {
      const sample = (row: number, k: number) => {
        const i = Math.floor(k)
        const a = 3 * (start + row * 8 + (i % 8)),
          r = 3 * (start + row * 8 + ((i + 1) % 8))
        point.fromArray(b.xyz, a)
        adjacent.fromArray(b.xyz, r)
        return point.lerp(adjacent, k - i)
      }
      b.grid(
        2,
        7,
        (u, v) => {
          const t = mix(from, to, v),
            j = Math.floor(t)
          const w = Math.sin(Math.PI * v)
          const a = angle - 0.12 * v + (2 * u - 1) * spread * w ** 0.71
          out.copy(sample(j, a)).lerp(sample(j + 1, a), t - j)
          n.set(out.x, out.y - 13.11, out.z - 1.11).normalize()
          out.addScaledVector(n, 0.068)
          b.v(out.x, out.y, out.z, c.hairGlint, shine * (0.68 + 0.26 * w + 0.09 * Math.sin(u * Math.PI)))
        },
        false
      )
    }
    streak(first, 5.08, 8.33, 5.87, 0.076, 0.86)
    streak(first, 5.97, 7.23, 6.12, 0.041, 0.65)
    streak(left, 4.4, 6.45, 5.76, 0.11, 0.73)
    streak(left, 5.31, 6.31, 5.52, 0.062, 0.61)
    streak(right, 4.21, 6.52, 6.74, 0.086, 0.76)
    streak(right, 4.41, 5.69, 6.97, 0.047, 0.68)
  } else
    lock(
      b,
      c.hairGlint,
      [
        [1, 22.83, -9.91, 0.01, 0.03],
        [0.29, 20.76, -11.91, 0.16, 0.08],
        [-0.46, 18.05, -12.63, 0.02, 0.02],
      ],
      front,
      0.12,
      5
    )
  for (const s of [-1, 1]) {
    const axis: XYZ = [0.4, 0, s]
    lock(
      b,
      c.hair,
      [
        [s * 3.84, 23.76, -4.1, 2.16, 1.09],
        [s * 7.6, 21.29, -7.12, 3.25, 1.43],
        [s * 9.38, 17.18, -6.94, 3.43, 1.54],
        [s * 10.22, 11.12, -5.22, 2.69, 1.26],
        [s * 10.52, 6.53, -3.91, 2.02, 0.91],
        [s * 9.52 - 0.93, 1.11, -4.57, 0.013, 0.013],
      ],
      axis
    )
    lock(
      b,
      c.hair,
      [
        [s * 6.01, 21.27, -7.06, 1.3, 0.8],
        [s * 8.15, 17.56, -8.12, 1.64, 0.96],
        [s * 8.66, 12.81, -7.78, 1.31, 0.73],
        [s * 8.07, 8.66, -7.06, 0.9, 0.57],
        [s * 6.42, 5.3, -7.81, 0.01, 0.01],
      ],
      axis
    )
    lock(
      b,
      c.hairShade,
      [
        [s * 10.91, 19.41, -3.74, 0.01, 0.01],
        [s * 11.89, 14.32, -3.09, 1.28, 0.6],
        [s * 11.94, 10.61, -2.71, 1.52, 0.8],
        [s * 11.51, 6.61, -1.41, 0.84, 0.53],
        [s * 12.64 - 1.42, 3.74, -1.72, 0.013, 0.009],
      ],
      axis
    )
    lock(
      b,
      c.hair,
      [
        [s * 6.79, 22.17, -8.12, 0.01, 0.01],
        [s * 8.46, 18.92, -9.78, 0.44, 0.28],
        [s * 10.07, 15.51, -8.15, 0.42, 0.29],
        [s * 10.72, 11.67, -7.11, 0.22, 0.21],
        [s * 11.97, 10.98, -6.34, 0.01, 0.01],
      ],
      axis,
      0.48,
      5
    )
  }
  // 头顶不对称的一绺翘发。
  lock(
    b,
    c.hair,
    [
      [-1.65, 25.52, -2.4, 0.32, 0.36],
      [-1.44, 28.06, -0.6, 0.46, 0.39],
      [-3.26, 29.24, 2.3, 0.41, 0.32],
      [-6.36, 28.3, 4.66, 0.24, 0.21],
      [-8.17, 26.31, 5.93, 0.01, 0.01],
    ],
    [1, 0, 0],
    0.38,
    6
  )
}

function braid(head: Group, c: Palette) {
  const part = joint(head, '编发', 10.18, 7.91, -0.97)
  const b = new Sculpt()
  // 两股曲线交错经过辫心，在扭结处收细。
  const point = (t: number, phase: number): Strand => {
    const a = t * tau * 4.12 + phase
    const r = mix(0.96, 0.55, t),
      q = Math.sin(t * Math.PI)
    const w = mix(1.59, 1.02, t) * (0.9 + 0.13 * Math.cos(a * 2))
    return [
      6.77 * t + q * 1.73 + Math.sin(a) * r,
      -30.4 * t,
      -11.8 * smooth(t * 1.27) - 1.26 * q + Math.cos(a) * r,
      w,
      w * 0.86,
    ]
  }
  for (let i = 0; i < 2; i++) {
    const rows: Strand[] = []
    for (let j = 0; j <= 32; j++) rows.push(point(j / 32, i * Math.PI))
    b.stroke(i ? c.hairShade : c.hair, rows, [1, 0, 0], 7, 1)
  }
  b.loft(
    metal.gold,
    [
      [-31.27, 1.2, 1.22, 6.73, -11.79],
      [-30.99, 1.69, 1.59, 6.73, -11.78],
      [-29.77, 1.77, 1.57, 6.71, -11.78],
      [-29.51, 1.2, 1.25, 6.66, -11.79],
    ],
    10
  )
  b.loft(
    metal.sun,
    [
      [-30.81, 1.74, 1.67, 6.71, -11.77],
      [-30.41, 1.78, 1.67, 6.69, -11.77],
    ],
    10
  )
  lock(
    b,
    c.hair,
    [
      [6.75, -30.88, -11.82, 1.13, 0.97],
      [7.31, -32.84, -12.06, 1.68, 1.39],
      [7.6, -35.96, -11.65, 1.29, 0.89],
      [6.26, -39.09, -10.54, 0.02, 0.02],
    ],
    [1, 0, 0],
    0.42
  )
  lock(
    b,
    c.hairShade,
    [
      [6.76, -30.91, -12.32, 0.81, 0.68],
      [6.32, -33.16, -12.61, 0.91, 0.7],
      [5.68, -36.95, -11.98, 0.02, 0.02],
    ],
    [1, 0, 0],
    0.3,
    6
  )
  b.finish(part, '辫梢金环')
  return part
}

function bow(head: Group) {
  const anchor = joint(head, '绯色发结', -5.81, 7.77, 15.03)
  const b = new Sculpt()
  for (const s of [-1, 1]) {
    b.grid(
      16,
      5,
      (u, v) => {
        const t = Math.sin(u * Math.PI) ** 0.83
        const half = 0.66 + 1.54 * t
        const x = s * (0.11 + 5.34 * t * (1 - 0.09 * (2 * v - 1) ** 2)) + (v - 0.5) * s * 0.36
        const y = x * 0.38 + (v * 2 - 1) * half - 0.21 * t
        const z = 1.1 * Math.sin(tau * u) + 0.37 * Math.sin(Math.PI * v) + 0.26 - (s < 0 ? 0.93 : 0.14) * t
        const shine = 0.73 + 0.34 * Math.sin(v * Math.PI) + 0.09 * Math.sin(u * 2 * tau)
        b.v(x, y, z, u > 0.5 ? berry.dark : berry.red, shine)
      },
      false
    )
    b.stroke(
      berry.light,
      [
        [s * 0.34, s * 0.46, 0.84, 0.11, 0.08],
        [s * 2.82, s * 1.16, 1.41 - s * 0.05, 0.09, 0.07],
        [s * 5.31, s * 2.43, 0.58, 0.02, 0.02],
      ],
      [0, 1, 0],
      5,
      2
    )
  }
  b.oval(berry.dark, 0.03, 0, 0.46, 1.63, 1.57, 1.29).oval(
    berry.red,
    -0.11,
    0.22,
    0.81,
    1.54,
    1.57,
    1.11,
    12,
    8,
    -0.25
  )
  b.finish(anchor, '双环绸结', cloth).receiveShadow = false
  return anchor
}

export function sculptHair(head: Group, kind: Kind) {
  const b = new Sculpt(),
    c = colors[kind]
  bob(b, c)
  fringe(b, c)
  const knot = bow(head)
  const wind = streamers(knot)
  const plait = braid(head, c)
  const mesh = b.finish(head, '靛蓝碎发')
  const normal = mesh.geometry.getAttribute('normal'),
    color = mesh.geometry.getAttribute('color')
  const axis = new Vector3(),
    surface = new Vector3()
  const rotation = new Quaternion(),
    offset = new Quaternion(),
    local = new Quaternion()
  const { live, rest, positions } = clothBuffer(mesh, 4)
  const tips: number[] = []
  for (let k = 0; k < rest.length; k += 3) {
    const x = rest[k],
      y = rest[k + 1],
      z = rest[k + 2]
    // 头顶交叠的发束向同一弧面过渡，保留低处刘海本身的截面光。
    if (y > 18.91 && z < 2.77) {
      const i = k / 3
      const facing = smooth((2.77 - z) / 5.42)
      const soften = smooth((y - 18.91) / 5.61) * facing
      surface.set(x + 0.28, y - 13.63, z - 1).normalize()
      axis
        .fromBufferAttribute(normal, i)
        .lerp(surface, 0.81 * soften)
        .normalize()
      normal.setXYZ(i, axis.x, axis.y, axis.z)
      if (color.getZ(i) < 0.225) {
        const band = Math.exp(-((y - 21.42 + 0.41 * Math.sin(x * 1.07)) ** 2) * 0.71)
        const shade = soften * 0.58
        const gleam = band * 1.46 * facing * (0.71 + 0.28 * Math.sin(x * 2.03))
        color.setXYZ(
          i,
          mix(color.getX(i), 0.034, shade) + 0.013 * gleam,
          mix(color.getY(i), 0.051, shade) + 0.019 * gleam,
          mix(color.getZ(i), 0.147, shade) + 0.041 * gleam
        )
      }
    }
    const wave = smooth((10 - y) / 11) * (0.27 + 0.73 * smooth((z + 6.6) / 9.3))
    const curl = smooth((y - 25.75) / 3.4)
    const w = wave + curl * 0.67
    if (w > 0.001) tips.push(k, w, Math.sin(0.21 * x + 0.11 * z), Math.cos(0.21 * x + 0.11 * z))
  }
  return (pose: ActorPose, run: number, air: number, gait: number, guide?: StreamerGuide, fish = 0, held = 0) => {
    const breeze = wind(pose, run, air, guide)
    const t = pose.time
    const gust = 1.1 * Math.cos(t * 2.61) + 0.31 * Math.sin(t * 5.83)
    const tilt = 0.49 * Math.sin(t * 2.61) + 0.28 * run * Math.sin(gait * 2)
    const swing = clamp(pose.turn * 0.19, -1.19, 1.19)
    for (let i = 0; i < tips.length; i += 4) {
      const k = tips[i],
        w = tips[i + 1],
        f = gust * tips[i + 2] + tilt * tips[i + 3]
      live[k] = rest[k] + w * (0.74 * f + 0.47 * breeze.x - swing)
      live[k + 1] = rest[k + 1] + w * (0.52 * f + 0.67 * run - 0.11 * pose.vy * air)
      live[k + 2] = rest[k + 2] + w * (0.66 * breeze.z + 1.47 * run - 0.24 * f)
    }
    positions.needsUpdate = true
    knot.rotation.z = 0.067 * gust + 0.11 * run * Math.cos(gait * 2)
    const afloat = pose.action === 'drift' || pose.action === 'swim' || pose.action === 'paddle'
    plait.rotation.y = 0
    plait.rotation.x = afloat
      ? -0.83 + 0.061 * gust
      : 0.06 * Math.sin(t * 2) + run * 0.12 * Math.sin(gait) - 0.06 * air
    plait.rotation.z = afloat
      ? 0.46 + 0.049 * tilt
      : 0.09 + 0.07 * Math.cos(t * 2.2) + run * (0.16 + 0.1 * Math.cos(gait * 2))
    // 低头时辫根随鬓角转动，发梢仍受重力牵引，沿肩前落到披肩外面。
    const action = pose.action
    const reading = action === 'camera' || action === 'letter'
    const meal = action === 'bite' || action === 'drink' || action === 'poison'
    const shield = action === 'fear' || action === 'candle' || action === 'knife'
    const floor = action === 'sleep' || action === 'sit' || action === 'fall'
    const pick = action === 'crouch' || action === 'pet'
    const armed = action === 'light' || action === 'bell' || action === 'fish' || fish + held > 0.001
    const staged = meal || shield || floor || pick || armed || action === 'wave'
    if (guide?.window !== undefined) {
      // 临窗转身时，侧辫从耳后滑到肩后，避开手臂和上升的黄铜窗栓。
      guide.space.getWorldQuaternion(rotation)
      head.getWorldQuaternion(offset)
      rotation.invert().multiply(offset)
      axis.copy(plait.position).applyQuaternion(rotation)
      guide.space.worldToLocal(head.getWorldPosition(surface))
      axis.add(surface)
      rotation.multiply(plait.quaternion)
      surface.set(6.73, -30.4, -11.78).applyQuaternion(rotation)
      const length = surface.length()
      const x = 18.41 + 1.14 * gust - guide.window * 1.67 - axis.x
      const z = 16.09 + 0.84 * tilt - axis.z
      const y = -Math.sqrt(Math.max(1, length * length - x * x - z * z))
      axis.set(x, y, z).normalize()
      offset.setFromUnitVectors(surface.normalize(), axis)
      plait.quaternion.multiply(local.copy(rotation).invert()).multiply(offset).multiply(rotation)
    } else if (
      !action ||
      staged ||
      action === 'talk' ||
      reading ||
      action === 'angling' ||
      action === 'idle' ||
      action.startsWith('portrait')
    ) {
      rotation.copy(head.quaternion).multiply(plait.quaternion)
      surface.set(6.73, -30.4, -11.78).applyQuaternion(rotation)
      const length = surface.length()
      axis.copy(plait.position).applyQuaternion(head.quaternion).add(head.position)
      const pull =
        action === 'angling'
          ? 1.13
          : action === 'portraitRain' || action === 'portraitHeart' || reading
            ? 4.94 * smooth((pose.actionTime ?? 1) / 0.4)
            : run * 1.57
      let x = action === 'angling' ? 6.437 + 0.41 * gust : clamp(surface.x, 5.62, 12.4)
      let z = clamp(surface.z, -22.87 - axis.z, -16.24 - pull - axis.z + 0.68 * gust)
      if (staged) {
        const outward = action === 'bite' || action === 'drink' || action === 'fear'
        const move = action === 'poison' ? smooth(((pose.actionTime ?? 0) - 0.12) / 0.327) : 0
        const reach =
          action === 'poison'
            ? mix(25.71, 5.04, move)
            : outward
              ? 26.73
              : action === 'knife'
                ? 7.62
                : floor
                  ? 19.32
                  : pick
                    ? 8.22
                    : armed
                      ? mix(24.67, 8.22, smooth(fish / 0.43))
                      : 13.9
        const swing = meal
          ? 24.78
          : action === 'fear'
            ? 22.93
            : pick
              ? 24.26
              : action === 'knife'
                ? 24.43
                : floor
                  ? 20.34
                  : armed
                    ? 21.26
                    : 18.94
        const sec = pose.actionTime ?? 0.81
        const sip = action === 'drink' ? smooth((sec - 0.073) / 0.36) * (1 - smooth((sec - 1.144) / 0.53)) : 1
        // 提灯、摇铃和抓鱼会在松键后逐渐落臂，侧辫沿用同一段过渡。
        const follow = armed ? smooth((fish + held) / 0.61) : 1
        x = mix(x, mix(18.71, reach, sip) + 0.641 * gust - axis.x, follow)
        z = mix(z, -mix(19.89, swing, sip) + 0.44 * tilt - axis.z, follow)
      }
      const y = -Math.sqrt(Math.max(1, length * length - x * x - z * z))
      axis.set(x, y, z).normalize()
      offset.setFromUnitVectors(surface.normalize(), axis)
      plait.quaternion.copy(head.quaternion).invert().multiply(offset).multiply(rotation)
    }
  }
}
