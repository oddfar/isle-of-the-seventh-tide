import { Group } from 'three'
import { Sculpt, clamp, cloth, clothBuffer, joint, mix, smooth, tau, type Strand, type XYZ } from './shape'
import { colors, metal, type Kind, type Palette } from './palette'
import { crown, fringe, lock } from './hair'

function glasses(b: Sculpt) {
  const brass = 0x9d6734
  b.line(
    brass,
    0.118,
    [
      [-1.16, 11.43, -11.78],
      [-0.62, 11.88, -12.1],
      [0.62, 11.88, -12.1],
      [1.16, 11.43, -11.78],
    ],
    6,
    2
  )
  for (const s of [-1, 1]) {
    const rim: XYZ[] = []
    for (let i = 0; i <= 28; i++) {
      const a = (i / 28) * tau,
        x = Math.cos(a) * 3.31
      rim.push([s * (4.42 + x), 11.43 + Math.sin(a) * 3.07, -11.56 + x * 0.29])
    }
    b.line(brass, 0.124, rim, 5)
    b.line(metal.sun, 0.072, rim.slice(6, 10), 4)
    b.line(
      brass,
      0.127,
      [
        [s * 7.7, 11.73, -10.51],
        [s * 8.46, 11.76, -9.41],
        [s * 10.36, 11.99, -4.41],
        [s * 10.2, 12.25, 0.78],
        [s * 10.31, 11.16, 2.77],
      ],
      5
    )
    b.oval(metal.gold, s * 7.74, 11.68, -10.41, 0.28, 0.33, 0.23, 7, 5)
  }
}

function silver(b: Sculpt, c: Palette) {
  crown(b, c)
  // 侧分银发从太阳穴向后梳，在脑后盘作一髻。深色根部延续靛青的底色。
  for (let i = -5; i <= 5; i++) {
    const a = i * 0.354
    const sx = Math.sin(a),
      sz = Math.cos(a)
    const p = (y: number, r: number, d: number, w: number, h: number): Strand => [sx * r, y, sz * r + d, w, h]
    lock(
      b,
      i % 3 ? c.hair : c.hairShade,
      [
        p(23.86, 4.41, 0.21, 2.48, 1.12),
        p(19.25, 9.89, 1.15, 3.54, 1.54),
        p(11.45, 10.96, 2.08, 3.8, 1.47),
        p(6.46, 8.94, 3.7, 3.11, 1.38),
        p(5.77, 5.63, 8.42, 1.74, 1.61),
        p(9.58, 2.74, 11.88, 0.17, 0.13),
      ],
      [sz, 0, -sx],
      0.39,
      7
    )
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const k = i * 0.24
      lock(
        b,
        i === 2 ? c.hairGlint : c.hair,
        [
          [-1.76, 25.39 + k, -0.71 - i * 1.36, 1.86, 1.38],
          [s * 4.32 - 1.29, 25.38 - k * 4, -3.15 - i * 1.92, 2.69, 1.52],
          [s * 8.66, 22.96 - i * 1.4, -3.98 - i * 1.31, 2.92, 1.49],
          [s * (10.11 + i * 0.09), 17.12 - i, -1.62 - i * 0.94, 2.73, 1.43],
          [s * 10.36, 14 - i, 0.68 - i * 0.93, 2.37, 1.3],
          [s * 8.62, 11.44 - i * 0.41, 6.11, 1.01, 1.04],
        ],
        [0, 0, 1],
        0.28,
        7
      )
    }
    lock(
      b,
      c.hair,
      [
        [-1.57, 23.41, -6.25, 1.58, 1.19],
        [s * 3.59 - 1.72, 21.21, -9.77, 1.85, 1.14],
        [s * 7.16, 18.3, -8.25, 1.94, 0.97],
        [s * 9.39, 15.41, -5.24, 0.98, 0.69],
        [s * 9.51, 7.44, -3.31, 0.11, 0.08],
      ],
      [1, 0, 0],
      0.53,
      7
    )
    lock(
      b,
      c.hairShade,
      [
        [9.98 * s, 14.23, -4.04, 0.73, 0.68],
        [9.18 * s, 10.74, -4.71, 0.68, 0.59],
        [9.07 * s, 7.8, -3.22, 0.47, 0.42],
        [10.23 * s, 5.8, -2.81, 0.02, 0.02],
      ],
      [0, 0, 1],
      0.57,
      6
    )
  }
  b.oval(c.hairShade, 0, 15, 12.13, 7.37, 6.56, 6.08, 14, 9)
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * tau,
      s = Math.sin(a),
      z = Math.cos(a)
    lock(
      b,
      c.hair,
      [
        [s * 2.35, 14.88 + z * 2.26, 9.5, 2.28, 1.69],
        [s * 6.31, 14.97 + z * 5.87, 12.5, 2.88, 1.95],
        [s * 5.38 - z, 15.08 + z * 5.22 + s, 16.51, 2.79, 1.76],
        [s * 1.24 - z, 15.06 + z * 1.4 + s, 17.74, 0.61, 0.43],
      ],
      [z, -s, 0],
      0.48,
      6
    )
  }
  b.line(
    0x966048,
    0.41,
    [
      [-10.17, 13.07, 13.51],
      [10.44, 21.64, 12.46],
    ],
    7
  )
  b.oval(metal.gold, 10.61, 21.67, 12.47, 0.74, 0.74, 0.74, 8, 5)
  b.stroke(
    c.sash,
    [
      [9.98, 21.66, 12.59, 0.43, 0.37],
      [11.03, 18.67, 12.11, 0.76, 0.39],
      [10.26, 15.18, 13.62, 0.93, 0.32],
      [11.37, 12.88, 12.16, 0.71, 0.24],
    ],
    [1, 0, 0],
    6
  )
}

function faceVeil(head: Group) {
  const pin = joint(head, '旧绢纱巾', 0, 10.12, 0.04)
  function drape(lowered: boolean) {
    const b = new Sculpt()
    const p = (u: number, t: number): XYZ => {
      const a = (u - 0.5) * Math.PI * 1.16
      const ca = Math.cos(a),
        sa = Math.sin(a),
        edge = Math.abs(sa)
      const wave = Math.sin(9 * a + 0.61 * t) * 0.46 + Math.cos(5 * a - 0.74 * t) * 0.54
      const folds = Math.sin(4.74 * a - 3.1 * t) * 0.62 + Math.sin(7 * a + 0.58 * t) * 0.38
      if (lowered) {
        const ridge = 0.63 * Math.sin(t * 7.41 - a * 0.68)
        return [
          (8.14 + 2.68 * t + ridge * 0.63) * sa,
          -11.12 - 4.39 * t + edge * 1.42 + 0.41 * folds,
          -(7.87 + 2.83 * t + 1.18 * Math.sin(t * Math.PI) + ridge) * ca - 0.88,
        ]
      }
      const top = -0.18 - 2.27 * edge ** 1.72
      const fall = -16.04 + edge ** 1.51 * 7.74 + 1.21 * folds
      const pleat = 0.68 * Math.cos(t * 11.7 + a * 2.35) * Math.sin(t * Math.PI)
      return [
        (10.18 - t * 0.71 + 0.62 * t * wave + pleat * 0.43) * sa,
        mix(top, fall, t) + 0.81 * t * wave,
        -(11.57 - 2.87 * t + 1.61 * Math.sin(t * Math.PI) + 1.25 * t * wave + pleat) * ca - 0.94,
      ]
    }
    b.grid(
      40,
      14,
      (u, t) => {
        const shade = 0.91 + 0.079 * Math.cos(u * 28 - t) - t * 0.03 + 0.06 * Math.sin(t * 11.7 + u * 5)
        b.v(...p(u, t), 0xf1dfc2, shade)
      },
      false
    )
    for (const [t, col, width] of [
      [0, 0x855446, 0.19],
      [0.83, 0xc28341, 0.13],
      [0.93, 0x994b37, 0.15],
      [1, 0x71354a, 0.29],
    ]) {
      b.line(
        col,
        width,
        Array.from({ length: 34 }, (_, i) => p(i / 33, t)),
        5
      )
    }
    return b
  }
  const mesh = drape(false).finish(pin, '遮面纱', cloth)
  const { live, rest, positions } = clothBuffer(mesh)
  const collar = drape(true).xyz
  let previous = -1
  return (amount: number) => {
    if (Math.abs(amount - previous) < 0.0006) return
    previous = amount
    const f = smooth((amount - 0.09) * 1.19)
    const freedom = 4 * f * (1 - f)
    for (let i = 0; i < rest.length; i += 3) {
      const x = rest[i],
        y = rest[i + 1],
        z = rest[i + 2]
      const fall = clamp(f + 0.094 * freedom * Math.sin(x * 0.17))
      const weight = smooth((1 - z) / 11)
      live[i] = mix(x, collar[i], fall)
      live[i + 1] = mix(y, collar[i + 1], fall) - freedom * weight * 1.24
      live[i + 2] = mix(z, collar[i + 2], fall) - freedom * weight * 1.72
    }
    positions.needsUpdate = true
    mesh.geometry.computeVertexNormals()
  }
}

function tangle(b: Sculpt, c: Palette, ghost = false) {
  crown(b, c)
  for (let i = -7; i <= 7; i++) {
    const a = i * 0.273
    const sx = Math.sin(a),
      sz = Math.cos(a),
      wave = Math.sin(i * 2.563 + 0.93)
    const len = (ghost ? 49 : 38) + wave * 9
    const p = (y: number, r: number, d: number, w: number, h: number, x = 0): Strand => [
      sx * r + x,
      y,
      sz * r + d,
      w,
      h,
    ]
    lock(
      b,
      i % 3 ? c.hair : c.hairShade,
      [
        p(25, 4.33, 1.09, 2.11, 1.13),
        p(20.24, 10.31, 1.11, 3.07, 1.47),
        p(12.13, 11.6, 1.66, 3.54, 1.38),
        p(3.12, 10.91, 2.11, 2.79, 1.43, wave * 0.68),
        p(-7.23, 11.48, 3.62, 2.74, 1.43, wave * 1.22),
        p(-len * 0.48, 13.61, 6.51, 2.74, 1.25, wave * 1.91),
        p(-len * 0.76, 14.38, 8.71, 1.71, 1.17, wave * 2.92 - 2.39),
        p(-len, 15.42, 10.78, 0.11, 0.08, wave * 4.17 - 3.61),
      ],
      [sz, 0, -sx],
      0.45,
      6
    )
  }
  for (let i = -5; i <= 5; i++) {
    const s = i < 0 ? -1 : 1,
      u = Math.abs(i) * 0.2
    const sweep = ghost ? (i % 2 === 0 ? 0.8 : 0.1) : i >= 1 ? 1.12 : 0.23
    const len = (ghost ? 57 : 37) + 11 * Math.cos(i * 1.87)
    const drape = i <= -1 && i >= -4 && !ghost ? 1 : 0
    const x = 9.27 * u * s + (ghost ? 1.1 : 0.47)
    lock(
      b,
      i % 3 ? c.hairShade : c.hair,
      [
        [1.71, 25.7, u * 4 - 2.41, 2.12, 1.31],
        [x * 0.71, 23.55, -8.35 + u * 3.93, 2.51, 1.34],
        [x * 0.88, 19.82, -11.04 + u * 3.11, 1.77, 1.27],
        [x + s * 0.74, 15.42, -12.36 + u * 3.4, 1.21, 0.83],
        [x + (sweep * 4.78 + 0.61) * s, 10.81, -12.17 + u * 3.7, 0.78 + 0.74 * drape, 0.68],
        [x + (sweep * 6.33 + 0.87) * s, 3.66, -10.78 + u * 3.77, 0.64 + 1.18 * drape, 0.58],
        [x + (sweep * 7.98 + 2.55) * s, -8.34, -10.86 - u * 2.75, 0.44 + 1.11 * drape, 0.42],
        [x + (sweep * 7.71 + 3.46) * s, -len * 0.51, -12.44 - u * 4.16, 0.36 + 0.86 * drape, 0.32],
        [x + (sweep * 7.83 + 2.39) * s, -len, -10.33 - u * 5.68, 0.012, 0.014],
      ],
      [1, 0, 0],
      0.45,
      6
    )
  }
}

function childHair(b: Sculpt, c: Palette) {
  crown(b, c)
  fringe(b, c)
  for (let i = -5; i <= 5; i++) {
    const a = i * 0.34
    const x = Math.sin(a),
      z = Math.cos(a)
    lock(
      b,
      c.hair,
      [
        [x * 4.26, 25, 2.74 * z + 1.28, 2.18, 1.17],
        [x * 10.75, 18.21, z * 10.63 + 1.51, 3.84, 1.42],
        [x * 11.01, 10.46, z * 11.63 + 2.04, 3.68, 1.63],
        [x * 9.28, 5.74, z * 8.31 + 3.54, 2.81, 1.69],
        [x * 7.36, 1.89, z * 6.69 + 5.73, 1.71, 1.03],
      ],
      [z, 0, -x],
      0.56,
      7
    )
  }
  for (const s of [-1, 1]) {
    const p = (t: number, d: number, w: number): Strand => [
      s * (9.6 + 5.57 * Math.sin(t * 2.85)) + d,
      7.27 - 19.71 * t,
      5.91 - 3.87 * t,
      w,
      w * 0.88,
    ]
    lock(
      b,
      c.hair,
      [p(0, 0, 2.42), p(0.21, 0, 3.46), p(0.48, 0.65, 2.92), p(0.76, 0.11, 2.38), p(1, 1.03, 0.03)],
      [1, 0, 0],
      0.61
    )
    lock(
      b,
      c.hairShade,
      [p(0, s * 1.14, 1.16), p(0.32, s * 2.11, 1.71), p(0.71, s * 1.49, 1.35), p(1, s * 2.44, 0.07)],
      [1, 0, 0],
      0.41,
      6
    )
    b.oval(c.sash, s * 10.31, 7.38, 5.89, 3.16, 2.13, 3.51, 9, 6)
    b.oval(metal.sun, s * 12.23, 7.45, 4.11, 1.27, 1.21, 1.74, 9, 6)
  }
  b.oval(0xfff0cc, 8.76, 17.61, -10.69, 0.93, 0.89, 0.73, 8, 5)
  for (let k = 0; k < 5; k++) {
    const a = (k * tau) / 5
    b.oval(0xffe6c6, 8.76 + Math.sin(a) * 1.36, 17.61 + Math.cos(a) * 1.36, -10.69, 0.64, 1.22, 0.47, 7, 5, -a)
  }
  b.oval(metal.gold, 8.76, 17.61, -11.29, 0.82, 0.83, 0.73, 8, 5)
}

function strawHat(b: Sculpt, c: Palette) {
  crown(b, c)
  for (let i = -4; i <= 4; i++) {
    const a = i * 0.47
    const x = Math.sin(a),
      z = Math.cos(a)
    lock(
      b,
      c.hair,
      [
        [x * 9.83, 20.72, z * 9.42 + 1.11, 2.46, 1.31],
        [x * 10.91, 13.1, z * 11.76 + 1.87, 3.86, 1.74],
        [x * 10.18, 7.43, z * 10.18 + 1.69, 2.88, 1.22],
        [x * 8.91, 2.16 + Math.sin(i * 2), z * 8.17 + 1.16, 0.02, 0.02],
      ],
      [z, 0, -x],
      0.42,
      6
    )
  }
  const start = b.count
  b.loft(
    0xc2863d,
    [
      [18.67, 0, 0],
      [18.79, 24.5, 25.6],
      [19.17, 25.19, 26.42],
      [19.67, 24.77, 26.03],
      [21.03, 18, 19.12],
      [21.72, 12.81, 13.43],
      [24.99, 12.09, 12.71],
      [30.13, 10.31, 10.86],
      [31.26, 8.81, 9.22],
      [31.49, 0, 0],
    ],
    28,
    1,
    (a, t, p) => {
      p.y += 0.63 * Math.cos(a * 4 + 0.96) * (1 - t)
      return 0.8 + 0.19 * t + 0.12 * Math.cos(21 * a + t * 3)
    }
  )
  b.loft(
    0x713728,
    [
      [21.67, 13.31, 13.88],
      [22.19, 13.04, 13.71],
      [24.88, 12.38, 13.04],
      [25.18, 12.14, 12.81],
    ],
    24
  )
  for (let i = 0; i < 3; i++) {
    const r = 24 - i * 3.86
    b.loft(
      0xe4ad59,
      [
        [19.78 + i * 0.81, r, r + 1.27],
        [20.07 + i * 0.81, r - 0.18, r + 1.14],
      ],
      28
    )
  }
  b.transform(start, (p) => {
    p.y += p.x * 0.091 + p.z * 0.041
  })
  for (const s of [-1, 1]) {
    b.stroke(
      c.hair,
      [
        [s * 1.44, 5.97, -10.12, 1.04, 0.92],
        [s * 2.84, 5.21, -9.82, 1.43, 0.93],
        [s * 4.89, 4.8, -9.34, 1.28, 0.97],
        [s * 6.73, 5.75, -8.41, 0.03, 0.02],
      ],
      [0, 1, 0],
      7,
      2
    )
    lock(
      b,
      c.hair,
      [
        [s * 7.79, 9, -4.62, 1.29, 0.94],
        [s * 6.71, 5.43, -5.66, 1.67, 1.08],
        [s * 4.21, 2.87, -7.41, 2.23, 1.43],
        [s * 1.26, -1.17, -8.77, 0.03, 0.02],
      ],
      [1, 0, 0],
      0.46,
      6
    )
  }
  for (let i = -2; i <= 2; i++)
    lock(
      b,
      i % 2 ? c.hairShade : c.hair,
      [
        [i * 1.72, 4.68, -8.84, 1.44, 1.24],
        [i * 1.73, 1.37, -9.21, 1.49, 1.51],
        [i * 0.58, -2.12 + Math.abs(i) * 0.69, -8.12, 0.03, 0.02],
      ],
      [1, 0, 0],
      0.37,
      6
    )
}

export function portrait(head: Group, b: Sculpt, kind: Kind) {
  const c = colors[kind]
  if (kind === 'granny') {
    silver(b, c)
    glasses(b)
    return faceVeil(head)
  }
  if (kind === 'fisher') strawHat(b, c)
  if (kind === 'girl') childHair(b, c)
  if (kind === 'woman' || kind === 'ghost') tangle(b, c, kind === 'ghost')
  return (_n: number) => {}
}
