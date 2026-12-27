import { type Workshop, type Point, add, pi, tau, ring, drift, iron, rim, gold, brass, cord, dark } from '../workshop'
import { shell, leaf } from '../fittings'
import { marks } from './emblem'
import type { AnglingPlace } from './layout'

const zero: Point = [0, 0, 0]
const hemp = [0xf1c47d, 0xc58b49, 0x96612f, 0xe3aa5b, 0x915c35, 0xdb9d52]
const wheat = 0xe6bb78
const flax = 0x9c6d3f
const linen = 0xffebbd
const handle = 0x69402e

/** 竹篓的横篾按高度逐圈收口。竖篾交替穿过篓身内外，近景能辨认编法。 */
export function creel(b: Workshop, p: Point, yaw: number, size: number, low: boolean) {
  b.at(
    p,
    yaw,
    () => {
      b.lathe(
        zero,
        [
          [0, 0.106],
          [0.021, 0.142],
          [0.086, 0.171],
          [0.191, 0.175],
          [0.245, 0.148],
          [0.272, 0.107],
          [0.293, 0.109],
          [0.31, 0.12],
          [0.329, 0.114],
          [0.333, 0.092],
          [0.292, 0.088],
        ],
        [0x623b25, flax, 0xbf8846, 0xb4793b, 0xc98844, 0x6a4830, flax, wheat, 0x95623c, 0x503225],
        12,
        0,
        true,
        0.859
      )
      b.detail(() => {
        const n = low ? 9 : 17
        const rings: [number, number][] = [
          [0.014, 0.141],
          [0.047, 0.156],
          [0.081, 0.172],
          [0.119, 0.177],
          [0.152, 0.18],
          [0.19, 0.18],
          [0.222, 0.166],
          [0.249, 0.149],
          [0.276, 0.109],
        ]
        const pos = (j: number, i: number, r: number) => {
          const [h, radius] = rings[j]
          const d = radius + 0.002 * Math.cos((i + j) * pi)
          return ring(((i + r) * tau) / n, h, d, d * 0.859)
        }
        for (let j = 0; j < rings.length - 1; j++) {
          const [h, r] = rings[j]
          for (let i = 0; i < n; i++) {
            b.quad(
              pos(j, i, -0.102),
              pos(j, i, 0.104),
              pos(j + 1, i, 0.102),
              pos(j + 1, i, -0.102),
              hemp[i % 6],
              0.83,
              1.161
            )
          }
          if (!low || j % 2 === 0)
            b.lathe(
              zero,
              [
                [h - 0.005, r + 0.003],
                [h + 0.004, r + 0.006],
              ],
              j % 2 ? wheat : 0xcd9048,
              13,
              0,
              false,
              0.859
            )
        }
        for (const s of [-1, 1]) {
          const v = s * 0.089
          b.box([v, 0.133, 0.125], [0.019, 0.208, 0.028], handle)
          b.box([v, 0.182, 0.147], [0.031, 0.044, 0.014], brass, 0.004)
        }
      })
      b.detail(() => {
        for (const s of [-1, 1]) {
          const x = 0.164 * s
          b.box([x, 0.142, 0], [0.041, 0.124, 0.072], handle, 0.009)
          b.rod([x, 0.18, 0], [0.188 * s, 0.184, 0], 0.021, brass, 6)
        }
      })
      const arch = Array.from({ length: 13 }, (_, i): Point => {
        const a = (i * pi) / 12
        return [0.18 * Math.cos(a), 0.183 + 0.268 * Math.sin(a), -0.023 * Math.sin(a)]
      })
      b.detail(() => {
        b.rope(arch, 0.014, 0x85552f, 5)
        b.rod(arch[5], arch[7], 0.019, handle, 6)
      })
      b.contact([0, 0.003, 0], 0.223, 0.188, 0.603)
    },
    0,
    0,
    size
  )
}

export function flaxCoil(b: Workshop, p: Point, r: number, low: boolean, standing = false) {
  b.at(
    p,
    b.rand(-0.13, 0.14),
    () => {
      const n = low ? 22 : 47
      const points = Array.from({ length: n + 1 }, (_, i) => {
        const u = i / n,
          angle = (i / n) * tau * (low ? 1.894 : 2.783)
        const radius = r * (0.497 + 0.49 * u)
        return ring(angle, 0.011 + 0.003 * Math.sin(2 * angle), radius, radius * 0.812)
      })
      b.rope(points, 0.011, cord, low ? 3 : 5)
      b.rope([points[n], add(points[n], [0.031, 0, 0.026]), add(points[n], [0.051, -0.002, 0.058])], 0.011, wheat, 4)
    },
    standing ? pi / 2 : 0
  )
}

export function bobber(b: Workshop, p: Point, color: number, size = 1, pitch = 0, roll = 0) {
  b.at(
    p,
    0.047,
    () => {
      b.rod([0, -0.116, 0], [0, 0.126, 0], 0.006, handle, 5)
      b.lathe(
        zero,
        [
          [-0.081, 0.008],
          [-0.056, 0.022],
          [-0.034, 0.029],
          [-0.018, 0.032],
          [0.019, 0.033],
          [0.043, 0.029],
          [0.066, 0.021],
          [0.079, 0.007],
        ],
        [iron, linen, 0x363937, linen, color, color, brass],
        8
      )
      b.rod([0, 0.11, 0], [0, 0.153, 0], 0.008, 0xe5472c, 5, 0.005)
      b.rod([0, 0.085, 0], [0, 0.103, 0], 0.007, linen, 5)
    },
    pitch,
    roll,
    size
  )
}

/** 缠线轮的两个木法兰、黄铜转轴和偏心摇把均保留厚度。 */
export function reel(b: Workshop, p: Point, color: number, low: boolean) {
  b.at(p, -0.323, () => {
    b.rod([0, 0.022, 0], [0, 0.104, 0], 0.067, color, 10)
    for (const y of [0.014, 0.107]) {
      b.rod([0, y - 0.012, 0], [0, y + 0.012, 0], 0.093, handle, 12)
      b.rod([0, y - 0.004, 0], [0, y + 0.004, 0], 0.097, brass, 12)
    }
    b.detail(() => {
      b.rod([0, 0.122, 0], [0, 0.151, 0], 0.023, brass, 7)
      b.rod([0, 0.146, 0], [0.063, 0.146, 0.039], 0.009, iron, 5)
      b.rod([0.06, 0.146, 0.039], [0.06, 0.195, 0.039], 0.013, flax, 7)
    })
    if (!low)
      b.detail(() => {
        for (let i = 0; i < 5; i++) {
          const y = 0.032 + i * 0.014
          b.lathe(
            zero,
            [
              [y - 0.002, 0.068],
              [y + 0.003, 0.069],
            ],
            i % 2 ? cord : 0xd9a05f,
            11,
            0,
            false
          )
        }
      })
    b.contact([0, 0.003, 0], 0.153, 0.117, 0.562, 8)
  })
}

export function pail(b: Workshop, p: Point, id: AnglingPlace, low: boolean) {
  const tone = marks[id]
  b.at(p, 0.243, () => {
    const n = 12
    b.lathe(
      zero,
      [
        [0, 0.107],
        [0.021, 0.127],
        [0.239, 0.156],
        [0.263, 0.164],
        [0.271, 0.142],
        [0.193, 0.134],
      ],
      [handle, 0x74492d, brass, wheat, 0x8c6238],
      n
    )
    for (let i = 0; i < n; i++) {
      const left = ((i + 0.034) * tau) / n,
        right = ((i + 0.954) * tau) / n
      b.quad(
        ring(left, 0.02, 0.131),
        ring(right, 0.02, 0.131),
        ring(right, 0.238, 0.16),
        ring(left, 0.238, 0.16),
        i % 3 === 0 ? b.pick(drift) : tone.paint,
        0.719,
        1.081
      )
    }
    for (const [y, r] of [
      [0.046, 0.139],
      [0.204, 0.159],
    ]) {
      b.lathe(
        zero,
        [
          [y - 0.017, r],
          [y + 0.014, r + 0.004],
        ],
        iron,
        n,
        0,
        false
      )
      if (!low)
        b.detail(() => {
          for (let i = 0; i < n; i += 3) {
            const a = (i * tau) / n
            b.rod(ring(a, y, r), ring(a, y, r + 0.011), 0.008, brass, 5)
          }
        })
    }
    b.rod([0, 0.191, 0], [0, 0.206, 0], 0.14, 0x569b9c, 12)
    b.tri([-0.064, 0.208, -0.061], [0.076, 0.209, -0.051], [0.054, 0.211, -0.074], 0xcae2da)
    const points = Array.from({ length: 13 }, (_, j): Point => {
      const a = (j * pi) / 12
      return [0.162 * Math.cos(a), 0.219 + 0.185 * Math.sin(a), -0.066 * Math.sin(a)]
    })
    b.detail(() => {
      b.rope(points, 0.008, iron, 5)
      b.rod(points[5], points[7], 0.014, handle, 7)
      for (const s of [-1, 1]) b.rod([0.148 * s, 0.218, 0], [0.181 * s, 0.218, 0], 0.023, brass, 7)
    })
    b.contact([0, 0.003, 0], 0.217, 0.184, 0.491)
  })
}

/** 搁在小架边的手抄网。网兜略微偏向较低的一头，外环缠了三段棉线。 */
export function handNet(b: Workshop, p: Point, low: boolean) {
  b.at(
    p,
    0,
    () => {
      b.loop(zero, 0.201, 0.013, handle, 18, 5, 0.831)
      b.loop(zero, 0.192, 0.007, cord, 18, 4, 0.83)
      // 正交经纬随网兜深度一起下凹，每一根线的两端正好落在竹条上。
      const n = low ? 3 : 5,
        m = low ? 4 : 6
      for (let j = -n; j <= n; j++) {
        const a = j / (n + 0.79),
          length = Math.sqrt(1 - a * a)
        for (const s of [-1, 1]) {
          const path = Array.from({ length: m + 1 }, (_, i): Point => {
            const v = ((i / m) * 2 - 1) * length
            const x = (a + v) * 0.7071,
              z = (a - v) * 0.7071 * s
            const drop = 1 - a * a - v * v
            return [0.193 * x + 0.034 * drop, -0.128 * drop, 0.16 * z + 0.02 * drop]
          })
          b.rope(path, 0.003, s < 0 ? 0xc49059 : 0xeac288, 3)
        }
      }
      b.rod([0.135, 0, 0.113], [0.48, 0, 0.355], 0.017, flax, 6)
      b.rod([0.371, 0, 0.278], [0.494, 0, 0.366], 0.023, handle, 6)
      b.rod([0.205, 0, 0.163], [0.24, 0, 0.186], 0.021, brass, 6)
      for (const a of [-pi * 0.25, pi * 0.241, pi * 0.655]) {
        b.rope(
          Array.from({ length: 5 }, (_, i) => ring(a + (i - 2) * 0.067, 0, 0.199, 0.166)),
          0.015,
          brass,
          5
        )
      }
    },
    pi / 2,
    0,
    0.81
  )
}

export function starfish(b: Workshop, p: Point, scale = 1) {
  const center = add(p, [0, 0.019 * scale, 0])
  for (let i = 0; i < 5; i++) {
    const a = (tau * i) / 5
    const tip = add(p, ring(a, 0.003, 0.088 * scale))
    b.tri(center, add(p, ring(a - 0.628, 0, 0.034 * scale)), tip, 0xbe562f, 0.913, 0.651, 1.123)
    b.tri(center, tip, add(p, ring(a + 0.628, 0, 0.034 * scale)), 0xef8948, 1.152, 0.798, 1.009)
    b.rod(add(p, ring(a, 0.017, 0.024 * scale)), add(p, ring(a, 0.021, 0.024 * scale)), 0.006 * scale, linen, 4)
  }
}

export function basketOfLilies(b: Workshop, p: Point, low: boolean) {
  b.at(p, 0, () => {
    // 竹筐安置在接水的浅釉托内，托盘用湖水一样的青釉，沿口描两圈金线。
    b.lathe(
      zero,
      [
        [0, 0.136],
        [0.016, 0.158],
        [0.039, 0.169],
        [0.044, 0.161],
        [0.022, 0.141],
      ],
      [0x294a3f, 0x497b6e, 0xd5984e, 0x3e7062],
      12
    )
    b.lathe(
      zero,
      [
        [0.021, 0.096],
        [0.061, 0.124],
        [0.136, 0.129],
        [0.157, 0.143],
        [0.172, 0.123],
      ],
      [dark, flax, 0x996733, wheat],
      9
    )
    b.rod([0, 0.166, 0], [0, 0.171, 0], 0.122, 0x526132, 9)
    b.detail(() => {
      b.lathe(
        zero,
        [
          [0.012, 0.154],
          [0.019, 0.162],
        ],
        wheat,
        12,
        0,
        false
      )
      for (const h of [0.058, 0.126, 0.147])
        b.lathe(
          zero,
          [
            [h - 0.005, 0.132],
            [h + 0.005, 0.136],
          ],
          h < 0.1 ? flax : wheat,
          9,
          0,
          false
        )
      for (let j = 0; j < 9; j++) {
        const a = (tau * j) / 9
        b.rod(ring(a, 0.052, 0.125), ring(a, 0.143, 0.137), 0.007, wheat, 4)
      }
    })
    for (let i = 0; i < (low ? 7 : 12); i++) {
      const a = i * 2.37
      const stem = ring(a, 0.17, 0.047)
      const tip = ring(a, 0.207 + 0.033 * Math.sin(i * 0.736), b.rand(0.129, 0.177))
      leaf(b, stem, tip, 0.046, [0, 1, 0], b.pick([0x527f38, 0x87ae3f, 0x638d3f]))
    }
    const flowers: Point[] = [
      [-0.077, 0.278, -0.068],
      [-0.046, 0.253, 0.059],
      [0.081, 0.293, 0.094],
    ]
    for (const head of flowers) {
      const stem: Point = [head[0] * 0.63, 0.163, head[2] * 0.612]
      b.rod(stem, head, 0.004, 0x6c832a, 4)
      for (let j = 0; j < 7; j++) {
        const a = (j * tau) / 7
        const tip = add(head, ring(a, 0.036 + 0.009 * Math.sin(j), 0.068))
        for (const s of [-1, 1]) {
          const v = add(head, ring(a + 0.466 * s, 0.015, 0.037))
          b.tri(head, v, tip, s > 0 ? 0xffddd8 : 0xffa6a7, 0.763, 0.993, 1.23)
          if (!low)
            b.detail(() =>
              b.tri(
                head,
                add(head, ring(a + 0.311 * s, 0.012, 0.024)),
                add(head, ring(a + 0.431, 0.044, 0.036)),
                0xffdbbe,
                0.917,
                1.02,
                1.203
              )
            )
        }
      }
      b.rod(head, add(head, [0, 0.028, 0]), 0.013, gold, 6)
    }
    b.contact([0, 0.004, 0], 0.212, 0.196, 0.531)
  })
}

/** 白沙湾潮水退后留下带纹路的月螺。起坐点是局部岩面，壳口朝向栈桥。 */
export function whelk(b: Workshop, p: Point, yaw: number, scale: number) {
  b.at(
    p,
    yaw,
    () => {
      const points = Array.from({ length: 15 }, (_, j): Point => {
        const u = j / 14
        return ring(u * tau * 1.59, 0.092 - 0.061 * u, 0.008 + 0.028 * u)
      })
      for (let i = 0; i < points.length - 1; i++) {
        b.rod(
          points[i],
          points[i + 1],
          0.005 + 0.00198 * i,
          i % 3 === 0 ? 0xdc8358 : 0xffd5a0,
          6,
          0.007 + 0.00198 * i,
          false
        )
      }
      b.rod(points[13], points[14], 0.032, 0xfee1c1, 7, 0.035)
      b.rod(points[14], add(points[14], [0.001, -0.003, -0.003]), 0.022, 0x7f4739, 7)
      b.contact([0, 0.004, 0], 0.08, 0.063, 0.436, 7)
    },
    0,
    0.35,
    scale
  )
}

export function hook(b: Workshop, p: Point, size: number) {
  b.at(
    p,
    0,
    () => {
      const points = Array.from({ length: 11 }, (_, i): Point => {
        const a = pi * 0.05 + (pi * 0.916 * i) / 10
        return [0.049 * Math.cos(a), -0.068 - 0.051 * Math.sin(a), 0]
      })
      b.rod([0.049, 0.101, 0], points[0], 0.008, rim, 7)
      b.rope(points, 0.008, brass, 5)
      b.rod(points[10], [-0.029, -0.039, 0], 0.008, gold, 5, 0.001)
      b.tri([-0.029, -0.039, 0], [-0.048, -0.061, 0], [-0.025, -0.068, 0], brass)
      b.at([0.049, 0.108, 0], 0, () => b.loop(zero, 0.017, 0.005, brass, 8, 3), pi / 2)
    },
    0,
    0,
    size
  )
}

export function tin(b: Workshop, p: Point, color: number) {
  b.lathe(
    p,
    [
      [0, 0.056],
      [0.012, 0.067],
      [0.084, 0.067],
      [0.097, 0.071],
      [0.101, 0.061],
    ],
    [dark, color, brass, linen],
    9
  )
  b.at(add(p, [0, 0.103, 0]), 0, () => shell(b, zero, 0.062, brass), -pi / 2)
}
