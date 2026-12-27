import { type Workshop, type Point, add, pi, tau, brass, gold, iron, cord, ring } from '../workshop'
import type { AnglingPlace } from './layout'

const origin: Point = [0, 0, 0]
const nacre = 0xffe6a4
const sienna = 0xb96b32

/** 金梭鱼由椭圆剖面收成一对翘尾，从水上和岸边都能看见鱼眼。 */
function marlin(b: Workshop, low: boolean) {
  const stations = [
    [-0.223, 0.012, 0.003],
    [-0.186, 0.029, 0.009],
    [-0.103, 0.054, 0.024],
    [-0.024, 0.059, 0.028],
    [0.059, 0.05, 0.024],
    [0.137, 0.019, 0.01],
    [0.156, 0.009, 0.006],
  ]
  const sections = stations.map(
    ([x, h, w]) =>
      [
        [x, h, 0],
        [x, h * 0.42, w * 0.89],
        [x, -h * 0.286, w],
        [x, -h * 0.896, 0],
        [x, -h * 0.286, -w],
        [x, h * 0.42, -w * 0.89],
      ] as Point[]
  )
  for (let i = 0; i < sections.length - 1; i++) {
    const a = sections[i],
      c = sections[i + 1]
    for (let j = 0; j < a.length; j++) {
      const k = (j + 1) % a.length
      b.quad(a[k], a[j], c[j], c[k], [sienna, gold, nacre, nacre, gold, sienna][j], 0.863, 1)
    }
  }
  for (const s of [-1, 1]) {
    const crown: Point = [0.221, 0.084 * s, -0.008 * s]
    b.quad([0.117, 0.012 * s, 0], crown, [0.203, 0, 0.001], [0.143, 0, 0.002], gold, 0.681, 1)
    b.tri([0.157, 0.006 * s, 0.003], crown, [0.193, 0.027 * s, 0.008], sienna, 1, 0.781, 1.121)
    b.tri(
      [-0.082, 0.012, 0.025 * s],
      [0.004, 0.012, 0.054 * s],
      [-0.055, -0.019, 0.02 * s],
      sienna,
      0.869,
      1.12,
      0.907
    )
    if (!low)
      b.detail(() => {
        for (let j = 0; j < 4; j++) {
          const x = -0.051 + 0.024 * j
          b.rope(
            [
              [x, 0.03, 0.021 * s],
              [x + 0.014, 0.008, 0.03 * s],
              [x, -0.021, 0.025 * s],
            ],
            0.0026,
            sienna,
            3
          )
        }
      })
  }
  b.tri([-0.102, 0.044, 0.002], [-0.048, 0.093, 0.003], [0.027, 0.049, 0], gold, 0.929, 1.13, 0.718)
  b.tri([0.013, -0.024, 0], [0.067, -0.073, -0.002], [0.066, -0.023, 0], sienna)
  b.rod([-0.144, 0.012, -0.022], [-0.144, 0.012, 0.022], 0.013, nacre, 7)
  b.rod([-0.144, 0.012, -0.024], [-0.144, 0.012, 0.024], 0.008, iron, 7)
  b.rod([-0.111, -0.037, 0], [-0.081, -0.107, 0], 0.011, brass)
  b.rod([0.074, -0.028, 0], [0.022, -0.107, 0], 0.011, brass)
  b.at(
    [-0.11, -0.101, 0],
    0,
    () =>
      b.lathe(
        origin,
        [
          [0, 0.054],
          [0.017, 0.043],
          [0.024, 0.018],
        ],
        sienna,
        7
      ),
    0,
    0,
    0.781
  )
}

/** 湖边找来的怀表停在七点。表盘和铜壳朝两侧包边。 */
function clock(b: Workshop, low: boolean) {
  b.rod([0, 0, -0.038], [0, 0, 0.038], 0.105, brass, 18)
  b.rod([0, 0, -0.044], [0, 0, 0.044], 0.092, 0x28594e, 18)
  b.rod([0, 0.087, 0], [0, 0.124, 0], 0.021, brass, 7)
  b.at([0, 0.128, 0], 0, () => b.loop(origin, 0.027, 0.008, gold, 10, 5), pi * 0.5)
  for (const s of [-1, 1]) {
    const z = s * 0.046
    b.at([0, 0, z], s < 0 ? pi : 0, () => {
      b.detail(() => {
        b.at(origin, 0, () => b.loop(origin, 0.091, 0.006, gold, 16, 5), pi * 0.5)
        b.rod([0, 0, 0], [0, 0.074, 0], 0.006, nacre, 5)
        b.rod([0, 0, 0], [-0.034, -0.052, 0], 0.009, gold, 6)
        b.rod([0, 0, 0], [0, 0, 0.015], 0.014, sienna, 7)
      })
      if (!low)
        b.detail(() => {
          for (let i = 0; i < 12; i++) {
            const a = (tau * i) / 12
            const at: Point = [0.077 * Math.cos(a), 0.077 * Math.sin(a), 0]
            b.rod(at, add(at, [0, 0, 0.004]), i % 3 === 0 ? 0.007 : 0.004, cord, 5)
          }
        })
    })
  }
}

/** 东岸的舵轮绕着一圈救生软木。浅色绑带用弧段拼出厚度。 */
function wheel(b: Workshop, low: boolean) {
  b.at(
    origin,
    0,
    () => {
      b.loop(origin, 0.085, 0.019, 0xc6472a, 16, low ? 5 : 6)
      for (let i = 0; i < 8; i++) {
        const a = (i * pi) / 4
        b.detail(() => {
          b.rod(origin, ring(a, 0, 0.119), 0.007, sienna, 6)
          b.rod(ring(a, 0, 0.096), ring(a, 0, 0.123), 0.011, brass, 6)
          b.rod(ring(a, 0, 0.119), ring(a, 0, 0.129), 0.012, gold, 6, 0.007)
        })
        if (i % 2 !== 0) continue
        const points = Array.from({ length: 5 }, (_, k) => ring(a + (k - 2) * 0.103, 0, 0.084))
        b.detail(() => b.rope(points, 0.021, 0xffe6bd, low ? 5 : 7))
      }
      b.rod([0, -0.035, 0], [0, 0.035, 0], 0.033, 0x2a5457, 9)
      b.detail(() => {
        b.rod([0, -0.038, 0], [0, 0.038, 0], 0.025, brass, 9)
        b.rod([0, -0.041, 0], [0, 0.041, 0], 0.013, nacre, 7)
      })
    },
    pi / 2
  )
}

export function crest(b: Workshop, id: AnglingPlace, base: number, z: number, low: boolean) {
  const height = id === 'east' ? 0.087 : 0.096
  b.box([0, base - 0.009, z], [0.192, 0.048, 0.118], 0x77412d, 0.007)
  b.box([0, base + 0.009, z], [0.177, 0.027, 0.102], brass, 0.005)
  b.at(
    [0, base + height, z],
    0,
    () => {
      if (id === 'bay') marlin(b, low)
      if (id === 'lake') clock(b, low)
      if (id === 'east') wheel(b, low)
    },
    0,
    id === 'bay' ? -0.099 : 0,
    id === 'east' ? 0.883 : 1
  )
}
