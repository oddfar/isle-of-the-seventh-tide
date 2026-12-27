import { Workshop, type Point, add, pi, tau } from '../workshop'
import { shell } from '../fittings'
import {
  type SetPiece,
  archedRoof,
  label,
  printFont,
  stripe,
  brass,
  gold,
  dark,
  deep,
  cream,
  red,
  teal,
  enamel,
  turquoise,
  graphite,
  rim,
} from './shared'
import { coupling, underframe } from './rolling'

const boilerY = 1.142

function coal(b: Workshop) {
  underframe(b, 4.528, 8.682)
  b.box([6.602, 0.459, 0], [4.131, 0.951, 2.606], deep, 0.066)
  b.box([6.603, 1.023, 0], [3.934, 0.311, 2.473], teal, 0.056)
  for (const sign of [-1, 1]) {
    const z = sign * 1.308
    stripe(b, 4.557, 8.613, 0.936, z, 0.152, 0.048, cream)
    stripe(b, 4.532, 8.638, 0.822, z, 0.027, 0.052, gold)
    stripe(b, 4.532, 8.638, 0.173, z, 0.031, 0.061, brass)
    stripe(b, 4.547, 8.652, 0.483, z, 0.059, 0.054, turquoise)
    stripe(b, 4.613, 8.564, 1.197, sign * 1.213, 0.126, 0.123, graphite)
    stripe(b, 4.713, 8.584, -0.398, sign * 0.86, 0.154, 0.138, dark)
    for (const x of [5.093, 6.536, 7.961]) {
      b.box([x, -0.5, sign * 0.893], [0.319, 0.291, 0.108], rim)
      b.rod([x, -0.588, sign * 0.934], [x, -0.588, sign * 1.043], 0.072, brass, 8)
    }
    b.at([6.629, 0.487, z + sign * 0.054], sign > 0 ? 0 : pi, () => {
      b.rod([0, 0, -0.049], [0, 0, 0.016], 0.317, brass, 12)
      b.rod([0, 0, 0.013], [0, 0, 0.031], 0.274, deep, 12)
      shell(b, [0, -0.038, 0.034], 0.386, gold)
      for (const side of [-1, 1]) {
        for (let j = 0; j < 3; j++) {
          b.beam(
            [side * 0.304, -0.1 + j * 0.078, 0.006],
            [side * (0.804 + j * 0.196), j * 0.068, 0.006],
            0.029,
            0.026,
            gold
          )
        }
      }
    })
  }
  for (let k = 0; k < 47; k++) {
    const x = b.rand(-1.619, 1.618),
      z = b.rand(-0.957, 0.964)
    const y = 1.205 + 0.251 * Math.max(0, 1 - (x * x * 0.328 + z * z))
    const color = b.pick([0x28272d, 0x363740, 0x29272b, 0x37313a, 0x191b21])
    b.at(
      [6.614 + x, y, z],
      b.rand(0, pi),
      () => b.box([0, 0, 0], [0.527, 0.349, 0.493], color),
      b.rand(-0.287, 0.46),
      b.rand(-0.336, 0.282)
    )
  }
}

function cab(b: Workshop) {
  b.box([10.151, 0.536, 0], [2.41, 1.058, 2.678], teal, 0.058)
  b.box([10.143, 2.127, 0], [2.441, 0.399, 2.671], enamel)
  for (const x of [9.018, 11.287]) {
    for (const i of [-1, 1]) b.box([x, 1.498, 1.281 * i], [0.15, 0.984, 0.143], deep)
    b.box([x, 1.483, 0], [0.091, 1.071, 1.024], deep)
    b.box([x, 1.482, 0], [0.095, 0.918, 0.784], 0x2d3e42)
  }
  for (const sign of [-1, 1]) {
    const z = sign * 1.359
    stripe(b, 8.997, 11.304, 0.935, z, 0.171, 0.075, cream)
    stripe(b, 8.997, 11.327, 0.823, z, 0.024, 0.072, gold)
    stripe(b, 8.989, 11.31, 1.906, z, 0.063, 0.064, brass)
    stripe(b, 8.989, 11.31, 1.06, z, 0.069, 0.073, brass)
    for (let i = 0; i < 3; i++) {
      const x = 9.437 + 0.719 * i
      b.lit(() => b.box([x, 1.489, 1.221 * sign], [0.666, 0.839, 0.015], i ? 0xe8994e : 0xf6b05e))
      b.box([x - 0.347, 1.507, 1.292 * sign], [0.094, 0.897, 0.122], deep)
      b.box([x, 1.686, 1.296 * sign], [0.689, 0.032, 0.109], teal)
    }
    b.box([10.371, 0.481, z], [1.046, 0.364, 0.107], brass, 0.029)
    b.box([10.372, 0.481, z + 0.047 * sign], [0.961, 0.276, 0.061], 0x2f2c2d)
    label(
      b,
      [10.372, 0.484, z + 0.085 * sign],
      sign > 0 ? 0 : pi,
      0.913,
      0.253,
      '归乡号',
      (ctx, w, h) => {
        ctx.fillStyle = '#252025'
        ctx.fillRect(0, 0, w, h)
        ctx.font = 'bold ' + Math.floor(h * 0.872) + 'px ' + printFont
        ctx.fillStyle = ctx.strokeStyle = '#ffdf91'
        ctx.lineWidth = Math.floor(h * 0.021)
        ctx.strokeText('归乡号', w / 2, h * 0.557)
        ctx.fillText('归乡号', w / 2, h * 0.557)
      },
      true
    )
    b.rope(
      [
        [9.102, 0.223, z],
        [9.102, 0.231, z + sign * 0.162],
        [9.102, 1.467, z + sign * 0.162],
        [9.102, 1.499, z],
      ],
      0.025,
      gold
    )
    b.box([9.281, -0.138, sign * 1.372], [0.728, 0.087, 0.33], dark)
    b.box([9.281, -0.403, sign * 1.274], [0.701, 0.087, 0.311], dark)
  }
  archedRoof(b, 8.804, 11.539, 2.38, 0.287, 1.491, 0x2b4149, 0x744431)
  b.box([10.231, 2.672, 0], [0.872, 0.242, 0.821], rim, 0.053)
  b.box([10.231, 2.805, 0], [0.942, 0.079, 0.889], dark)
}

function boiler(b: Workshop) {
  b.rod([11.186, boilerY, 0], [16.114, boilerY, 0], 0.882, teal, 20)
  b.rod([16.104, boilerY, 0], [17.352, boilerY, 0], 0.897, 0x293f47, 20)
  for (const x of [11.448, 12.096, 13.312, 14.497, 15.693, 16.079, 17.312]) {
    b.rod([x - 0.041, boilerY, 0], [x + 0.042, boilerY, 0], 0.926, brass, 20)
    b.rod([x - 0.015, boilerY, 0], [x + 0.023, boilerY, 0], 0.934, gold, 20)
  }
  for (const [x, w, h] of [
    [12.631, 0.398, 0.627],
    [14.118, 0.284, 0.447],
  ]) {
    b.lathe(
      [x, 1.91, 0],
      [
        [0, w + 0.069],
        [0.172, w],
        [h * 0.734, w],
        [h * 0.904, w * 0.804],
        [h, w * 0.462],
      ],
      [dark, teal, turquoise, brass],
      12
    )
  }
  // 上汽笛、圆顶和黄铜管路串起锅炉与驾驶舱。
  b.lathe(
    [11.731, 1.971, -0.179],
    [
      [0, 0.176],
      [0.092, 0.137],
      [0.231, 0.074],
      [0.512, 0.073],
      [0.546, 0.102],
    ],
    [dark, brass, gold, brass],
    8
  )
  b.rod([11.686, 2.429, -0.177], [11.974, 2.427, -0.177], 0.051, brass, 8, 0.13)
  b.lathe(
    [16.749, 1.976, 0],
    [
      [-0.012, 0.341],
      [0.139, 0.378],
      [0.21, 0.237],
      [0.567, 0.236],
      [0.719, 0.397],
      [0.778, 0.411],
      [0.867, 0.398],
      [0.868, 0.324],
    ],
    [graphite, dark, graphite, dark, brass, graphite, dark],
    12
  )
  b.lathe(
    [16.75, 2.846, 0],
    [
      [0, 0.307],
      [0.012, 0.314],
    ],
    0x151820,
    12
  )
  for (const sign of [-1, 1]) {
    const z = (x: number) => sign * x
    b.rod([11.072, 1.367, z(0.984)], [17.061, 1.367, z(0.984)], 0.029, gold)
    b.rope(
      [
        [11.098, 0.436, z(0.878)],
        [11.917, 0.448, z(0.883)],
        [12.296, 0.896, z(0.967)],
        [15.761, 0.899, z(0.969)],
        [16.234, 0.647, z(0.936)],
        [16.314, -0.161, z(0.916)],
      ],
      0.051,
      0xcd8243,
      7
    )
    for (const x of [11.653, 13.114, 14.84, 16.057, 17.012]) {
      b.rod([x, 1.367, z(0.811)], [x, 1.367, z(1.026)], 0.036, brass)
      b.box([x, 0.176, z(1.078)], [0.144, 0.24, 0.238], rim)
    }
    b.box([14.381, 0.237, z(1.056)], [6.377, 0.088, 0.651], deep)
    b.box([14.379, 0.234, z(1.381)], [6.321, 0.062, 0.042], gold)
    b.rod([15.361, -0.422, z(1.052)], [16.36, -0.422, z(1.052)], 0.262, dark, 9)
    b.rod([15.336, -0.422, z(1.052)], [15.476, -0.422, z(1.052)], 0.285, brass, 9)
    b.rod([16.297, -0.422, z(1.052)], [16.422, -0.422, z(1.052)], 0.274, teal, 9)
  }
}

function front(b: Workshop) {
  b.at([17.318, boilerY, 0], pi / 2, () => {
    b.rod([0, 0, -0.047], [0, 0, 0.087], 0.881, dark, 20)
    b.rod([0, 0, 0.079], [0, 0, 0.131], 0.79, graphite, 20)
    b.rod([0, 0, 0.127], [0, 0, 0.221], 0.644, rim, 20, 0.54)
    b.rod([0, 0, 0.219], [0, 0, 0.286], 0.486, dark, 18)
    b.rod([0, 0, 0.274], [0, 0, 0.314], 0.352, brass, 16)
    b.rod([0, 0, 0.313], [0, 0, 0.329], 0.297, deep, 16)
    b.shade(1.69, () => shell(b, [0, -0.031, 0.332], 0.399))
    for (let i = 0; i < 16; i++) {
      const a = (i * tau) / 16
      const center: Point = [0.715 * Math.sin(a), 0.715 * Math.cos(a), 0.13]
      b.rod(center, add(center, [0, 0, 0.062]), 0.034, i % 2 ? brass : rim)
    }
    b.box([0, -1.213, 0.077], [2.941, 0.322, 0.289], red, 0.046)
    for (const sign of [-1, 1]) {
      b.rod([sign * 0.981, -1.237, 0.219], [sign * 0.981, -1.237, 0.547], 0.15, graphite, 8)
      b.rod([sign * 0.981, -1.237, 0.531], [sign * 0.981, -1.237, 0.661], 0.216, dark, 12)
      b.box([sign * 1.111, -0.754, 0.021], [0.287, 0.279, 0.26], deep, 0.022)
      b.rod([sign * 1.111, -0.752, 0.138], [sign * 1.111, -0.752, 0.202], 0.127, brass, 10)
      b.lit(() => b.rod([sign * 1.111, -0.752, 0.196], [sign * 1.111, -0.752, 0.234], 0.097, 0xffdb91, 10))
      b.box([sign * 1.111, -0.627, 0.186], [0.269, 0.027, 0.164], deep, 0.01)
    }
    for (let i = -7; i <= 7; i++) {
      const x = i * 0.181
      b.beam([x, -1.348, 0.113], [x * 1.04, -2.046, 0.807 - Math.abs(x) * 0.177], 0.061, 0.073, rim)
    }
    for (const i of [-1, 1]) b.beam([0, -2.041, 0.81], [i * 1.421, -2.041, 0.59], 0.119, 0.114, dark)
    b.box([0, 0.931, -0.051], [0.29, 0.267, 0.278], graphite)
    b.rod([0, 1.001, -0.201], [0, 1.001, 0.23], 0.233, dark, 12)
    b.rod([0, 1.001, 0.207], [0, 1.001, 0.26], 0.257, brass, 12)
    b.lit(() => b.rod([0, 1.001, 0.261], [0, 1.001, 0.274], 0.216, 0xffefa9, 12))
    b.glow([0, 1.004, 0.302], 0xffc05c, 4.573, 1.518)
    b.glow([0, 1.004, 0.531], 0xff9f37, 1.913, 0.948)
  })
}

export function locomotive(): SetPiece {
  const b = new Workshop('第七号蒸汽机车', 18758)
  coupling(b, 4.211)
  coal(b)
  coupling(b, 8.84)
  underframe(b, 8.982, 17.311)
  b.shade(1.142, () => {
    cab(b)
    boiler(b)
    front(b)
  })
  const model = b.finish()
  return { root: model.root, update: (_, time) => model.update?.(time, 0.704) }
}
