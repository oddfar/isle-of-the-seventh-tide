import * as T from 'three'
import { cubic, pigment } from '../../actors/shape'
import { smooth, TAU } from '../../engine/math'
import { HartSkin, palette as c } from './skin'

/** 额头在眼睛上方最宽，鼻梁收窄，鼻端略向上拢起。 */
const skull = [
  [-33.41, -7.76, 0.08, 0.08],
  [-32.08, -7.76, 3.54, 2.38],
  [-29.46, -7.71, 4.59, 3.53],
  [-26.65, -7.1, 4.46, 3.67],
  [-23.62, -6.14, 4.17, 4.22],
  [-20.74, -4.58, 4.38, 4.89],
  [-17.52, -2.61, 5.67, 6.16],
  [-13.53, -0.77, 7.36, 7.08],
  [-9.96, 0.21, 8.52, 8.64],
  [-6.19, 0.57, 9.44, 9.61],
  [-2.13, 0.53, 9.81, 10.36],
  [1.97, 0.41, 8.57, 9.31],
  [5.66, 0.08, 6.01, 6.59],
  [7.24, -0.43, 3.49, 4.1],
  [7.89, -0.62, 0.02, 0.02],
]
function bridge(z: number, x: number) {
  let lo = 0,
    hi = 1
  for (let i = 0; i < 17; i++) {
    const u = (lo + hi) * 0.5
    if (cubic(skull, u, 0) < z) lo = u
    else hi = u
  }
  const t = (lo + hi) * 0.5
  const w = cubic(skull, t, 2) * (1 + 0.072 * smooth(-24, -12, z))
  return cubic(skull, t, 1) + Math.sqrt(Math.max(0, 1 - (x / w) ** 2)) * cubic(skull, t, 3)
}

function face(skin: HartSkin, head: T.Bone) {
  skin.part(head, (b) => {
    const tint = new T.Color()
    const from = b.count
    b.grid(
      skin.low ? 28 : 46,
      skin.low ? 34 : 54,
      (u, t) => {
        const a = TAU * u,
          h = Math.cos(a)
        const z = cubic(skull, t, 0)
        const y = cubic(skull, t, 1) + h * cubic(skull, t, 3)
        const eyeRadius = ((z + 13.29) / 3.45) ** 2 + ((y - 2.12) / 2.89) ** 2
        const x =
          cubic(skull, t, 2) * Math.sin(a) * (1 + 0.072 * smooth(-24, -12, z)) +
          0.739 * Math.sign(Math.sin(a)) * Math.exp(-1.17 * eyeRadius)
        const cheek = smooth(-0.11, -0.53, h - 0.17 * Math.cos(z * 0.327)) * smooth(4.82, -3.3, z)
        const muzzle = smooth(-21.43, -26.44, z) * smooth(0.86, 0.43, h)
        const crest = smooth(0.74, 0.988, h) * smooth(-29, -21, z) * smooth(3.9, -1.3, z)
        const brow = smooth(0.68, 0.16, Math.abs(h - 0.66)) * smooth(-19.33, -12.56, z) * smooth(-3.64, -11.2, z)
        tint.copy(pigment(c.coat)).lerp(pigment(c.honey), smooth(0.6, -0.18, h))
        tint.lerp(pigment(c.coffee), crest * 0.61)
        tint.lerp(pigment(c.buff), brow * 0.55)
        tint.lerp(pigment(c.cream), Math.max(cheek, muzzle))
        b.v(x, y, z, tint, 0.93 + 0.098 * h)
      },
      true,
      true
    )
    skin.eyes(from)

    // 嘴角的小斑和略微上扬的唇线。
    for (const s of [-1, 1]) {
      b.stroke(
        c.cocoa,
        [
          [3.44 * s, -9.51, -31.44, 0.05],
          [4.12 * s, -9.14, -29.68, 0.146],
          [3.99 * s, -8.81, -26.44, 0.11],
          [3.75 * s, -8.12, -23.48, 0.064],
          [3.62 * s, -7.63, -22.77, 0.013],
        ],
        [0, 1, 0],
        5,
        2
      )
      for (let j = 0; j < 3; j++)
        b.oval(0x935841, (4.44 - 0.14 * j) * s, -7.74 + 0.36 * (j % 2), -28.78 + j * 0.82, 0.072, 0.089, 0.092, 6, 3)
    }
    // 湿润的鼻镜、鼻翼与鼻孔。
    b.loft(
      c.soot,
      [
        [-9.32, 0.68, 0.44, 0, -32.12],
        [-8.77, 2.88, 1.47, 0, -32.48],
        [-7.86, 3.91, 2.04, 0, -32.19],
        [-6.57, 4.04, 2.18, 0, -31.76],
        [-5.47, 3.18, 2.16, 0, -31.27],
        [-4.71, 1.98, 1.49, 0, -30.31],
        [-4.29, 0.17, 0.23, 0, -30.15],
      ],
      skin.low ? 10 : 17,
      2,
      (_a, t) => 0.72 + 0.66 * t
    )
    b.oval(0x938892, -0.56, -5.89, -33.76, 0.97, 0.123, 0.19, 8, 4, 0.09)
    b.oval(0xb7afbd, -1.62, -6.06, -33.79, 0.21, 0.091, 0.11, 6, 3, 0.12)
    for (const s of [-1, 1]) {
      b.oval(0x100f19, s * 2.39, -6.67, -33.47, 1.004, 0.532, 0.524, 11, 6, 0.47 * s)
      b.stroke(
        0x75606a,
        [
          [1.58 * s, -6.83, -34.06, 0.029],
          [2.46 * s, -6.21, -33.82, 0.146],
          [3.14 * s, -6.1, -33.24, 0.138],
          [3.29 * s, -6.55, -33.04, 0.02],
        ],
        [0, 1, 0],
        5,
        2
      )
    }
    b.line(
      c.bark,
      0.097,
      [
        [0, -8.91, -33.39],
        [0, -9.5, -32.93],
        [0, -9.98, -32.02],
      ],
      5,
      2
    )
  })

  // 沿额骨表面嵌入一弯月和三点星砂。
  skin.part(
    head,
    (b) => {
      b.grid(
        7,
        22,
        (u, t) => {
          const x = (t - 0.5) * 8.56
          const z = -10.64 + 4.23 * (1 - (2 * t - 1) ** 2) - 2.01 * u * Math.sin(t * Math.PI) ** 0.83
          b.v(x, bridge(z, x) + 0.126, z, c.winter, 0.94 + 0.15 * u)
        },
        false
      )
      for (const [z, r] of [
        [-11.19, 0.74],
        [-13.45, 0.47],
        [-15.21, 0.31],
      ]) {
        const mid = b.count
        b.v(0, bridge(z, 0) + 0.16, z, c.winter)
        for (let i = 0; i < 9; i++) {
          const a = (i / 9) * TAU
          const x = Math.sin(a) * r,
            q = z + Math.cos(a) * r * 1.14
          b.v(x, bridge(q, x) + 0.124, q, c.winter)
        }
        for (let i = 0; i < 9; i++) b.face(mid, mid + i + 1, mid + 1 + ((i + 1) % 9))
      }
    },
    0.96
  )
  const jaw = skin.bone(head, '拾月 · 下颌', 0, -5, -11.62)
  skin.part(jaw, (b) => {
    b.stroke(
      c.winter,
      [
        [0, -0.17, 0.77, 4.38, 2.66],
        [0, -1.06, -6.41, 4.69, 2.46],
        [0, -3.41, -11.61, 3.96, 2.32],
        [0, -5.02, -16.77, 3.94, 1.94],
        [0, -5.36, -19.58, 3.13, 1.39],
        [0, -5.09, -20.47, 0.062, 0.1],
      ],
      [1, 0, 0],
      skin.low ? 9 : 15,
      2
    )
    b.stroke(
      c.cocoa,
      [
        [0, -4.22, -16.61, 3.36, 0.71],
        [0, -4.41, -19.66, 3.01, 0.61],
        [0, -4.61, -20.81, 0.44, 0.16],
      ],
      [1, 0, 0],
      9,
      2
    )
  })
  const tongue = skin.bone(jaw, '拾月 · 舌尖', 0, -4.39, -19.9)
  skin.part(tongue, (b) =>
    b.stroke(
      0xe98b84,
      [
        [0, 0.44, 0.14, 0.93, 0.32],
        [0, 0.16, -1.24, 1.68, 0.39],
        [0, -0.7, -2.21, 1.31, 0.41],
        [0, -1.05, -2.67, 0.028, 0.03],
      ],
      [1, 0, 0],
      7,
      2
    )
  )
  return { jaw, tongue }
}

function ear(skin: HartSkin, head: T.Bone, side: number) {
  const ear = skin.bone(head, side < 0 ? '拾月 · 左耳' : '拾月 · 右耳', 6.32 * side, 4.84, -0.58)
  const rows = [
    [-1.4, -0.71, 0.19, 0.15, 0.13],
    [0.44, 0.6, 1.69, 1.38, 0.29],
    [3.11, 2.67, 3.29, 1.97, 0.43],
    [5.51, 4.64, 4.48, 1.68, 0.26],
    [8.01, 6.57, 4.93, 1.38, -0.16],
    [10.96, 8.12, 4.24, 1.11, -0.61],
    [13.62, 9.7, 2.74, 0.81, -1.14],
    [16.12, 11.06, 1.21, 0.45, -1.46],
    [17.31, 11.82, 0.031, 0.023, -1.67],
  ]
  skin.part(ear, (b) => {
    const tint = new T.Color()
    const n = skin.low ? 18 : 32,
      m = skin.low ? 14 : 26
    b.grid(n, m, (u, t) => {
      const a = u * TAU,
        h = Math.cos(a),
        q = Math.sin(a)
      const x = cubic(rows, t, 1) * side + q * cubic(rows, t, 2)
      const y = cubic(rows, t, 0) - q * cubic(rows, t, 2) * 0.57 * side
      const z = cubic(rows, t, 4) + h * cubic(rows, t, 3) + smooth(-0.34, -0.99, h) * Math.sin(t * Math.PI) * 1.04
      const inner = smooth(-0.48, -0.77, h) * smooth(0.19, 0.42, t) * smooth(0.887, 0.72, t)
      tint.copy(pigment(c.russet)).lerp(pigment(c.buff), smooth(0.01, -0.32, h))
      tint.lerp(pigment(0xb75645), inner).lerp(pigment(0xf59a79), inner * smooth(-0.72, -0.99, h))
      const velvet =
        smooth(-0.21, -0.78, h) * smooth(0.127, 0.31, t) * smooth(0.49 + 0.073 * Math.cos(a * 11), 0.33, t)
      tint.lerp(pigment(c.winter), velvet)
      tint.lerp(pigment(c.coffee), smooth(0.78, 0.95, t))
      b.v(x, y, z, tint, 0.78 + 0.22 * t)
    })
  })
  return ear
}

export function buildFace(skin: HartSkin, head: T.Bone) {
  const { jaw, tongue } = face(skin, head)
  const ears = [ear(skin, head, -1), ear(skin, head, 1)]
  function animate(
    t: number,
    alert: number,
    bow: number,
    drink: number,
    gaze: number,
    gallop: number,
    night: number
  ) {
    const blink = Math.max(0, 1 - Math.abs(((t + 0.28) % 4.91) - 1.77) * 8.6)
    const close = Math.max(blink, bow * 0.91, drink * (0.246 + 0.144 * Math.sin(t * 2.73)))
    const lick = drink * (0.5 + 0.5 * Math.sin(t * 10.34))
    jaw.rotation.x = -0.031 * drink - 0.096 * lick - 0.009 * (1 - alert) * Math.sin(t * 1.61)
    tongue.scale.setScalar(0.001 + lick)
    skin.gaze.value.set(gaze, close, night)
    for (let i = 0; i < 2; ++i) {
      const side = i === 0 ? -1 : 1
      const twitch = Math.max(0, Math.sin(t * 1.96 + side * 0.834)) ** 14 * Math.sin(t * 23.77)
      const attention = alert * 0.22 + gaze * 0.27 * side
      ears[i].rotation.set(
        0.156 + 0.28 * drink - 0.216 * alert + 0.194 * Math.sin(t * 1.48 + side * 2.9) + 0.22 * twitch,
        side * (0.22 - 0.54 * gallop + 0.41 * twitch) + 0.17 * Math.sin(t * 1.12 + side * 0.75),
        side * (-0.37 + 0.24 * alert + attention * 0.37 - 0.21 * gallop + 0.085 * Math.cos(t * 2.1 + side * 0.852)),
        'YXZ'
      )
    }
  }
  return animate
}
