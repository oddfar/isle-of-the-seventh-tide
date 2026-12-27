import * as T from 'three'
import { pigment, type Strand } from '../../actors/shape'
import { clamp, smooth, TAU } from '../../engine/math'
import { HartSkin } from './skin'
import { charm } from './token'

const ivory = 0xf6ebd0,
  alabaster = 0xf9f7de,
  shadow = 0xd6b489

function beam(skin: HartSkin, head: T.Bone, side: number) {
  const branch = (rows: Strand[], light: number, sides: number, tint: number) => {
    const seq = rows.map(([x, y, z, w, d]) => {
      const q = side < 0 ? clamp((y - 10) / 50) : 0
      return [(x + q * 0.91) * side, y - q * 1.72, z + q * 0.93, w, d ?? w] as Strand
    })
    skin.part(
      head,
      (b) => {
        if (seq[0][1] > 13) {
          const [x, y, z, w] = seq[0]
          seq[0] = [x, y, z, 0.41 * w]
        }
        const start = b.count
        b.stroke(
          tint,
          seq,
          [1, 0, 0],
          skin.low ? 6 : sides,
          skin.low ? 1 : 2,
          (a, t) => 0.831 + 0.176 * t + 0.076 * Math.sin(a * 3 + 2 * t) + 0.053 * Math.cos(5 * a)
        )
        if (tint === ivory) {
          const color = new T.Color()
          for (let i = start; i < b.count; i++) {
            const y = b.xyz[i * 3 + 1]
            color.fromArray(b.rgb, i * 3).lerp(pigment(shadow), smooth(18.9, 10.43, y) * 0.84)
            color.toArray(b.rgb, i * 3)
          }
        }
      },
      light
    )
  }
  branch(
    [
      [4.27, 6.52, 0.47, 1.94],
      [4.76, 9.52, 0.51, 2.77],
      [5.41, 12.33, 1.14, 2.55],
      [6.68, 15.87, 1.72, 2.17],
      [9.46, 21.8, 4.27, 1.93],
      [12.42, 27.75, 8.35, 1.86],
      [15.27, 32.45, 12.74, 1.73],
      [19.1, 37.88, 16.3, 1.56],
      [21.54, 44.22, 19.92, 1.17],
      [21.21, 50.43, 23.03, 0.86],
      [19.72, 55.14, 24.31, 0.53],
      [17.71, 58.12, 23.9, 0.26],
      [16.29, 59.86, 23.22, 0.025],
    ],
    0.58,
    10,
    ivory
  )
  // 眉枝略向前伸，第一枚分叉的外缘供青绳系挂。
  branch(
    [
      [7.66, 18.19, 2.81, 1.29],
      [8.93, 20.43, 1.49, 1.67],
      [10.78, 23.14, -2.14, 1.43],
      [11.77, 26.78, -5.52, 1.21],
      [12.33, 29.52, -8.14, 0.91],
      [12.15, 32.81, -10.16, 0.64],
      [11.37, 35.18, -11.63, 0.37],
      [10.12, 37.5, -12.49, 0.018],
    ],
    0.65,
    8,
    alabaster
  )
  branch(
    [
      [12.96, 29.81, 10.61, 1.11],
      [14.93, 32.48, 10.67, 1.5],
      [17.31, 36.69, 8.63, 1.27],
      [19.57, 40.46, 5.27, 1.02],
      [20.16, 44.81, 3.01, 0.71],
      [19.35, 48.37, 1.67, 0.43],
      [18.09, 51.13, 0.91, 0.022],
    ],
    0.72,
    8,
    alabaster
  )
  branch(
    [
      [19.77, 40.23, 17.92, 1.18],
      [22.33, 42.33, 19.38, 1.36],
      [26.45, 45.43, 19.94, 1.13],
      [29.78, 49.19, 18.53, 0.81],
      [32.31, 53.42, 16.05, 0.51],
      [33.31, 56.67, 13.43, 0.02],
    ],
    0.73,
    8,
    alabaster
  )
  if (side < 0) {
    branch(
      [
        [26.81, 45.8, 20.11, 0.74],
        [30.91, 46.84, 20.33, 0.81],
        [33.78, 48.49, 21.09, 0.51],
        [36.42, 50.31, 23.26, 0.025],
      ],
      0.74,
      7,
      alabaster
    )
  }
  skin.part(
    head,
    (b) => {
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * TAU
        const x = side * 5.36 + Math.cos(a) * 2.46,
          z = 1.02 + Math.sin(a) * 2.44
        b.oval(i % 2 ? 0xb87c4b : 0xce9763, x, 11.67 + 0.34 * Math.sin(a), z, 0.63, 0.94, 0.71, 6, 4)
      }
      if (!skin.low)
        for (let k = 0; k < 4; k++) {
          const a = (k / 4) * TAU
          const x = Math.cos(a),
            z = Math.sin(a)
          b.stroke(
            shadow,
            [
              [5.32 * side + 2.42 * x, 12.14, 1.12 + 2.36 * z, 0.21],
              [6.67 * side + 2.11 * x, 15.14, 1.76 + 2.09 * z, 0.166],
              [8.14 * side + 1.93 * x, 18.52, 2.81 + 1.82 * z, 0.024],
            ],
            [1, 0, 0],
            4,
            2
          )
        }
    },
    0.116
  )
}

export function buildAntlers(skin: HartSkin, head: T.Bone) {
  beam(skin, head, -1)
  beam(skin, head, 1)
  const hook = charm(skin, head)
  const inverse = new T.Quaternion(),
    motion = new T.Quaternion()
  const angles = new T.Euler()
  let sway = 0,
    twist = 0,
    velocity = 0,
    side = 0
  function pose(t: number, dt: number, chain: T.Quaternion, swing: number, bob: number, alert: number) {
    // 绳结所在的骨骼跟随头骨，绳子始终受重力向下，采用阻尼摆保留抬头的惯性。
    velocity += dt * (-84.1 * sway - 6.92 * velocity + 9.32 * bob + 2.03 * Math.sin(t * 1.74))
    side += dt * (-72.4 * twist - 6.91 * side + 11.47 * swing + 2.96 * Math.sin(t * 2.83))
    sway = clamp(sway + velocity * dt, -0.411, 0.411)
    twist = clamp(twist + side * dt, -0.37, 0.37)
    inverse.copy(chain).invert()
    angles.set(sway, -0.56 + 0.32 * Math.sin(t * 1.7) + 0.077 * alert, 0.105 + twist, 'YXZ')
    motion.setFromEuler(angles)
    hook.quaternion.copy(inverse).multiply(motion)
  }
  return pose
}
