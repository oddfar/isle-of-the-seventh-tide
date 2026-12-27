import * as T from 'three'
import { Workshop, type Point } from '../../buildings/workshop'
import { trackZ } from '../../buildings/rail/shared'
import { rng, TAU } from '../../engine/math'
import { edge, paddy } from './terrain'
import type { RideWorld } from './world'

/** 岸边的矮麦和稻草人。小花与野麦交叠，透出枕木两边的一线土路。 */
export function farm(w: RideWorld, grass: T.Material) {
  const b = new Workshop('水田 · 看守麦田的草人', 49321)
  const rand = rng(317835)
  const tuft = w.model('堤岸 · 短麦草', (m) => {
    for (let i = 0; i < 11; i++) {
      const a = i * 2.39
      const x = Math.cos(a),
        z = Math.sin(a),
        r = m.rand(0.13, 0.55),
        h = m.rand(0.23, 0.74)
      const tip: Point = [x * (r + 0.18), h, z * (r + 0.18)]
      const tone = m.pick([0xaeba46, 0xd19631, 0xb7af51, 0x829e3d])
      m.tri(
        [x * r - z * 0.073, -0.23, z * r + x * 0.073],
        [x * r + z * 0.073, -0.23, z * r - x * 0.073],
        tip,
        tone,
        0.37,
        0.69,
        1.26
      )
      if (i % 4 === 0)
        m.tri(tip, [tip[0] - 0.121, h - 0.083, tip[2]], [tip[0] - 0.055, h + 0.114, tip[2] + 0.086], 0xffda73)
    }
  })
  const weed = w.copies('铁路 · 黄绿路肩', tuft, 77, 52, grass)
  const amount = w.low ? 0.54 : 1
  for (const s of [-1, 1]) {
    for (let i = 0; i < 1581 * amount; i++) {
      const x = -64 + rand() * 290,
        z = trackZ + s * (3.52 + rand() * 4.86)
      if (edge(x, z) < 0.69) continue
      const size = 0.47 + 0.61 * rand()
      weed(x, w.soil.at(x, z), z, TAU * rand(), 1.19 * size, size, 1.03 * size, 0.84 + 0.21 * rand())
    }
    for (const d of [10.26, 20.84, 34.53, 43.46, 52.13])
      for (let i = 0; i < 89 * amount; i++) {
        const x = 241.26 + rand() * 142.91,
          z = trackZ + s * (d + 0.31 * (rand() - 0.5))
        const size = 0.34 + 0.41 * rand()
        weed(x, paddy + 0.14, z, TAU * rand(), size, size * 0.63, size, 0.84 + 0.19 * rand(), -0.14)
      }
  }
  const straw = 0xce933f,
    stick = 0x875338,
    red = 0xc74328,
    cream = 0xffefa8
  function guard(x: number, y: number, z: number, yaw: number, shirt: number) {
    b.at([x, y, z], yaw, () => {
      b.rod([0, -0.71, 0], [0, 2.38, 0], 0.083, stick, 7, 0.051)
      b.rod([-1.26, 1.76, 0], [1.26, 1.63, 0], 0.047, stick, 6)
      b.lathe(
        [0, 0, 0],
        [
          [0.736, 0.398],
          [1.11, 0.283],
          [1.43, 0.317],
          [1.74, 0.35],
          [1.891, 0.173],
        ],
        shirt,
        8
      )
      for (const s of [-1, 1]) {
        b.rod([0.16 * s, 1.71, 0], [0.909 * s, 1.638 - 0.07 * s, 0], 0.227, shirt, 6, 0.189)
        b.rod([0.79 * s, 1.66 - 0.073 * s, 0], [0.834 * s, 1.64 - 0.073 * s, 0], 0.203, cream, 6)
        for (let i = 0; i < 5; i++) {
          const a = (i * TAU) / 5
          b.rod(
            [0.84 * s, 1.64 + 0.081 * Math.sin(a) - 0.07 * s, 0.09 * Math.cos(a)],
            [1.26 * s, 1.62 + 0.23 * Math.sin(a) - 0.07 * s, 0.18 * Math.cos(a)],
            0.066,
            straw,
            4,
            0.013
          )
        }
      }
      b.lathe(
        [0, 0, 0],
        [
          [1.81, 0.16],
          [1.88, 0.28],
          [2.12, 0.311],
          [2.33, 0.291],
          [2.38, 0.13],
        ],
        0xeeb568,
        11
      )
      for (const s of [-1, 1]) b.rod([s * 0.127, 2.14, -0.24], [s * 0.125, 2.14, -0.299], 0.037, 0x342632, 7)
      for (let j = 0; j < 7; j++) {
        const x = (j - 3) * 0.039,
          d = x + 0.039
        b.rod([x, 2.001 + x * x * 2.31, -0.311], [d, 2.001 + d * d * 2.31, -0.311], 0.012, 0x652622, 4)
      }
      for (let i = 0; i < 17; i++) {
        const a = (i / 17) * TAU
        b.rod(
          [0.286 * Math.sin(a), 2.31, 0.284 * Math.cos(a)],
          [0.372 * Math.sin(a), 2.27 + 0.05 * Math.sin(5.31 * a), 0.374 * Math.cos(a)],
          0.027,
          straw,
          4,
          0.012
        )
      }
      b.lathe(
        [0, 0, 0],
        [
          [1.76, 0.331],
          [1.89, 0.32],
          [1.941, 0.271],
        ],
        red,
        12
      )
      b.quad([0.231, 1.87, -0.19], [0.286, 1.721, -0.16], [0.864, 1.946, -0.213], [0.862, 2.082, -0.21], red)
      b.tri([0.862, 2.082, -0.21], [0.864, 1.946, -0.213], [1.22, 2.03, -0.31], red)
      b.lathe(
        [0, 0, 0],
        [
          [2.334, 0.611],
          [2.392, 0.62],
          [2.46, 0.337],
          [2.55, 0.31],
          [2.68, 0.22],
          [2.74, 0.03],
        ],
        [straw, cream, red, straw, 0xecc66e],
        12
      )
      for (const q of [-1, 0, 1])
        b.rod([0, 1.318 + q * 0.196, -0.271], [0, 1.318 + q * 0.196, -0.347], 0.037, cream, 6)
    })
  }
  guard(272.58, paddy + 0.18, trackZ + 20.84, -0.37, 0x28616a)
  guard(145.73, w.soil.at(145.73, 14.01), 14.01, 0.31, 0x4c7287)
  guard(333.73, paddy + 0.18, trackZ - 20.84, 2.816, 0x316875)
  w.batch(b, 143, 336, 179, true)
}
