import { Workshop, type Point, add, mix, pi, tau } from '../workshop'
import type { Mechanism } from './movement'
import { shell, ivy, plankScars, barrel, crate } from '../fittings'
import {
  type Signs,
  aqua,
  blue,
  deep,
  ink,
  pine,
  cypress,
  cedar,
  brown,
  coffee,
  aged,
  copper,
  bronze,
  red,
  gold,
  brass,
  tea,
  medusa,
  envelope,
} from './common'

const tiles = [0xac5133, 0xba5935, 0xc2623d, 0xbc5933, 0xad4935, 0xb7623c, 0x96432f, 0xbb593b]

function floor(b: Workshop) {
  b.box([0, -0.077, -0.076], [10.938, 0.145, 7.452], coffee)
  const n = 39
  for (let i = 0; i < n; i++) {
    const x = (i - 19) * 0.279
    const cut = b.rand(-2.506, 2.067)
    for (const [a, c] of [
      [-3.781, cut],
      [cut, 3.55],
    ]) {
      const col = b.pick([0x854d38, 0x8e573d, 0x9b6244, 0x88513a, 0x80523f, 0x73503b])
      b.box([x, -0.021, (a + c) / 2], [0.273, 0.05, c - a - 0.008], col, 0, 0.79)
      if (b.random() > 0.481)
        b.tri([x - 0.093, 0.005, a + 0.145], [x - 0.072, 0.005, a + 0.128], [x - 0.082, 0.005, a + 0.627], coffee)
    }
  }
  b.box([0, -0.067, 3.716], [10.961, 0.133, 0.359], deep)
  for (let i = -4; i <= 4; i++) b.box([i * 1.214, 0.003, 3.722], [1.207, 0.008, 0.287], b.pick(cypress))
  b.box([0, 0.006, 3.826], [10.922, 0.009, 0.038], brass)
  // 薄地毯留出柜台前的站位，沿着毛边压两道铜色织线。
  b.box([0, 0.006, 1.343], [2.745, 0.006, 3.368], 0x773b2e)
  b.box([0, 0.0094, 1.343], [2.406, 0.003, 3.022], 0x244d56)
  for (const sign of [-1, 1]) {
    for (const x of [1.124, 1.274]) b.box([x * sign, 0.011, 1.343], [0.023, 0.002, 3.191], brass)
    for (const dz of [1.449, 1.59]) b.box([0, 0.011, 1.343 + dz * sign], [2.546, 0.002, 0.025], brass)
    for (let i = -17; i <= 17; i++) {
      const x = i * 0.0789
      b.box([x, 0.008, 1.343 + sign * 1.716], [0.052, 0.005, b.rand(0.061, 0.098)], i % 2 ? brass : brown)
    }
  }
  b.at([0, 0.013, 1.371], 0, () => shell(b, [0, 0, 0], 0.669, 0xd18c52), -pi / 2)
  b.loop([0, 0.011, 1.306], 0.546, 0.008, brass, 24, 3)
}

function wall(b: Workshop, x: number, z: number, width: number, yaw: number) {
  b.at([x, 0, z], yaw, () => {
    b.box([0, 1.503, 0], [width, 3.138, 0.108], ink)
    const n = Math.floor(width / 0.257)
    const step = width / n
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5 - n / 2) * step
      b.box([u, 1.587, 0.064], [step - 0.009, 3.172, 0.068], b.pick(pine))
      b.box([u, 1.544, -0.073], [step - 0.008, 3.123, 0.067], b.pick(pine))
      if (i % 2 === 0)
        b.detail(() => {
          for (let j = 0; j < 4; j++) {
            const v = b.rand(0.641, 2.311)
            const a = u + b.rand(-0.084, 0.062)
            const h = b.rand(0.061, 0.29)
            b.tri(
              [a, v, 0.101],
              [a + 0.018, v + h, 0.101],
              [a + 0.031, v - 0.03, 0.101],
              b.pick([deep, aged, cedar, tea])
            )
          }
        })
    }
    for (const s of [-1, 1]) {
      b.box([0, 0.214, 0.091 * s], [width, 0.424, 0.147], deep)
      b.box([0, 0.477, 0.132 * s], [width - 0.014, 0.115, 0.132], aqua)
      b.box([0, 0.523, 0.182 * s], [width - 0.026, 0.024, 0.044], brass)
      b.box([0, 2.78, 0.119 * s], [width, 0.154, 0.126], blue)
    }
  })
  b.block(x, z, width, 0.269, -0.11, 3.221, yaw)
}

function post(b: Workshop, x: number, z: number, height = 3.157) {
  b.box([x, height * 0.5, z], [0.219, height, 0.239], blue, 0.011)
  b.box([x, 0.139, z], [0.346, 0.314, 0.357], deep, 0.021)
  b.box([x, 0.322, z], [0.298, 0.063, 0.329], brass, 0.019)
  b.box([x, 0.411, z], [0.267, 0.128, 0.281], aqua)
  b.box([x, height - 0.277, z], [0.313, 0.417, 0.33], deep, 0.019)
  b.box([x, height - 0.481, z], [0.329, 0.054, 0.349], brass)
  for (const sign of [-1, 1]) {
    b.box([x + 0.081 * sign, height * 0.499, z + 0.119], [0.019, height - 0.891, 0.022], aqua)
    if (Math.abs(x + sign) > 5.31) continue
    b.beam([x, height - 0.861, z], [x + 0.783 * sign, height - 0.169, z], 0.081, 0.132, cedar)
    b.rod([x + 0.063 * sign, height - 0.796, z + 0.061], [x + 0.063 * sign, height - 0.796, z + 0.147], 0.027, brass)
  }
  b.block(x, z, 0.286, 0.31, -0.011, height)
  b.contact([x, 0.013, z], 0.416, 0.397, 0.516)
}

function windowFrame(b: Workshop, p: Point, width: number, yaw = 0) {
  b.at(p, yaw, () => {
    const w = width
    b.box([0, 0, 0], [w + 0.198, 1.612, 0.146], brown, 0.019)
    b.box([0, 0, 0.084], [w + 0.117, 1.546, 0.083], brass, 0.014)
    b.box([0, 0, 0.138], [w + 0.065, 1.497, 0.074], deep)
    for (let i = 0; i < 4; i++) {
      const x = ((i - 1.5) * w) / 4
      for (let j = -1; j < 2; j++) {
        const y = 0.455 * j
        b.lit(() =>
          b.box([x, y, 0.176], [w / 4 - 0.041, 0.418, 0.027], j === -1 ? 0xd67836 : j === 0 ? 0xffbe63 : 0xffdd8d)
        )
      }
      b.box([x - w / 8, 0, 0.196], [0.049, 1.418, 0.077], cedar)
      if (i < 3) b.box([x + w / 8, 0, 0.196], [0.059, 1.439, 0.069], brown)
    }
    b.box([w / 2, 0, 0.194], [0.051, 1.424, 0.067], cedar)
    for (const j of [-1, 1]) {
      b.box([0, j * 0.227, 0.196], [w, 0.061, 0.061], brown)
      b.box([0, j * 0.718, 0.169], [w + 0.219, 0.104, 0.216], blue)
      b.box([0, j * 0.793, 0.212], [w + 0.317, 0.059, 0.286], brass)
    }
    b.box([0, -0.841, 0.139], [w + 0.284, 0.114, 0.497], cedar, 0.015)
  })
}

function frame(b: Workshop) {
  wall(b, 0, -3.587, 10.718, pi)
  for (const side of [-1, 1]) {
    wall(b, side * 5.31, -0.617, 6.014, (side * pi) / 2)
    wall(b, side * 3.646, 2.351, 3.403, 0)
    post(b, side * 5.307, -3.586)
    post(b, side * 5.307, 2.348)
    post(b, side * 5.231, 3.58)
    post(b, side * 2.091, 2.353)
    b.box([side * 5.283, 3.061, 0.026], [0.274, 0.203, 7.42], deep)
    b.box([side * 2.129, 3.062, 2.883], [0.194, 0.214, 2.2], blue)
    b.beam([side * 5.23, 2.415, 3.58], [side * 5.23, 3.098, 2.963], 0.116, 0.114, cedar)
    for (const x of [0.267, 1.273, 2.518, 3.387]) {
      b.box([side * x, 3.061, -0.437], [0.152, 0.181, 6.462], cedar)
    }
    b.box([4.788 * side, 2.943, -2.613], [0.094, 0.171, 0.112], brown)
    b.box([2.489 * side, 2.934, 2.247], [0.071, 0.106, 0.106], brown)
    windowFrame(b, [side * 5.438, 1.639, -0.579], 2.239, (side * pi) / 2)
  }
  windowFrame(b, [-3.701, 1.653, 2.484], 2.039)
  b.box([0, 2.966, 2.384], [10.893, 0.277, 0.314], blue)
  b.box([0, 3.092, -2.613], [10.611, 0.187, 0.134], brown)
  b.box([0, 3.031, 2.247], [10.681, 0.183, 0.141], brown)
  b.box([0, 3.098, 3.638], [10.947, 0.242, 0.256], deep)
  b.box([0, 2.96, 3.657], [10.866, 0.056, 0.269], brass)
  b.block(0, 0.026, 10.975, 7.852, 2.892, 4.76)
  b.block(0, -0.1, 9.109, 3.01, 4.73, 5.442)
  for (const x of [-4.284, 4.284]) {
    b.rod([x, 3.221, 3.732], [x, 2.741, 3.732], 0.024, brass)
    medusa(b, [x, 2.441, 3.732], 0.766)
  }
  for (const x of [-2.121, 2.121]) {
    b.rod([x, 2.798, 2.37], [x, 2.781, 2.861], 0.025, brass)
    b.rod([x, 2.773, 2.861], [x, 2.637, 2.861], 0.018, ink)
    medusa(b, [x, 2.416, 2.861], 0.623)
  }
}

/** 背墙保留一只黄铜舷窗和一只封死的旧窗，铜管接到角落的接水桶。 */
function rear(b: Workshop) {
  for (const sign of [-1, 1]) {
    const x = sign * 3.481
    b.at([x, 1.789, -3.739], pi, () => {
      b.rod([0, 0, -0.053], [0, 0, 0.051], 0.734, brown, 20)
      b.rod([0, 0, 0.05], [0, 0, 0.093], 0.687, brass, 20)
      b.rod([0, 0, 0.091], [0, 0, 0.109], 0.594, deep, 20)
      if (sign > 0) {
        b.lit(() => b.rod([0, 0, 0.111], [0, 0, 0.127], 0.547, 0xe79546, 20))
        for (let j = -1; j < 2; j++) {
          const w = j ? 0.476 : 0.552
          b.box([0, j * 0.317, 0.132], [2 * w, 0.052, 0.041], cedar)
          b.box([j * 0.317, 0, 0.161], [0.049, 2 * w, 0.048], brown)
        }
      } else {
        for (let j = -3; j <= 3; j++) {
          const h = 1.097 * Math.sqrt(1 - (j / 3.711) ** 2)
          b.box([j * 0.152, 0, 0.124], [0.139, h, 0.041], b.pick(cypress))
        }
        b.beam([-0.466, -0.344, 0.171], [0.53, 0.21, 0.171], 0.142, 0.052, aqua)
        b.beam([-0.315, 0.492, 0.241], [0.41, -0.412, 0.241], 0.103, 0.061, cedar)
      }
      b.detail(() => {
        for (let i = 0; i < 12; i++) {
          const a = (tau * i) / 12
          const x = 0.642 * Math.sin(a),
            y = 0.642 * Math.cos(a)
          b.rod([x, y, 0.089], [x, y, 0.121], 0.022, gold, 5)
        }
      })
    })
    b.block(x, -3.783, 1.494, 0.379, 1.052, 2.519)
    b.box([sign * 2.174, 1.53, -3.716], [0.133, 3.164, 0.121], blue)
    b.box([sign * 2.174, 0.29, -3.801], [0.209, 0.482, 0.129], deep)
    b.beam([sign * 2.231, 0.479, -3.689], [sign * 4.841, 2.856, -3.689], 0.179, 0.092, brown)
    b.rod([sign * 2.175, 2.573, -3.719], [sign * 2.175, 2.573, -3.839], 0.076, brass, 7)
  }
  b.at([0, 1.697, -3.747], pi, () => {
    b.box([0, 0, 0], [2.566, 1.274, 0.096], deep, 0.021)
    for (let i = -5; i <= 5; i++) {
      b.box([0.218 * i, 0, 0.049], [0.21, 1.134, 0.052], b.pick([0x34716d, 0x34615e, 0x1e6264]))
    }
    for (const sign of [-1, 1]) {
      b.box([0, sign * 0.59, 0.086], [2.536, 0.062, 0.059], brass)
      b.box([sign * 1.229, 0, 0.087], [0.058, 1.162, 0.041], brass)
      for (let j = 0; j < 3; j++) {
        const x = sign * (1.027 - 0.082 * j)
        const y = 0.244 - 0.181 * j
        b.beam([sign * 0.471, y - 0.142, 0.111], [x, y, 0.111], 0.076, 0.034, gold)
      }
    }
    envelope(b, [0, -0.021, 0.127], 0.933, 0xd19355)
  })
  b.block(0, -3.773, 2.613, 0.353, 1.029, 2.441)
  b.rope(
    [
      [-4.925, 0.062, -3.894],
      [-4.925, 2.618, -3.894],
      [-4.797, 2.777, -3.894],
      [1.681, 2.777, -3.894],
      [1.808, 2.657, -3.894],
      [1.808, 0.986, -3.894],
      [1.855, 0.914, -4.076],
      [1.875, 0.913, -4.228],
    ],
    0.062,
    bronze,
    7
  )
  for (const x of [-4.019, -2.239, -0.459, 1.341]) {
    b.rod([x - 0.026, 2.777, -3.894], [x + 0.026, 2.777, -3.894], 0.084, brass, 7)
  }
  barrel(b, [1.912, 0.016, -4.172], 0.79, false)
  b.block(1.913, -4.151, 0.741, 0.724, -0.012, 1.161)
  b.block(-4.919, -3.854, 0.186, 0.244, -0.012, 2.848)
  b.detail(() => {
    crate(b, [-1.763, 0.017, -4.083], 0.084, 0.789)
    crate(b, [-1.173, 0.017, -4.026], -0.126, 0.566)
    ivy(b, [-0.781, 2.843, -3.975], 0.771, 0.413, pi)
    ivy(b, [4.741, 2.883, -3.777], 1.616, 0.382, pi)
  })
  b.block(-1.526, -4.049, 1.222, 0.637, -0.021, 0.572)
}

function hipRoof(b: Workshop) {
  const corner = (side: number, end: number, t: number): Point => [
    side * (5.874 - t * 1.912),
    3.254 + 1.938 * t,
    -0.16 + end * (4.329 * (1 - t)),
  ]
  for (const end of [-1, 1]) {
    const p = (u: number, v: number, dy = 0): Point => add(mix(corner(-1, end, v), corner(1, end, v), u), [0, dy, 0])
    b.quad(p(0, 0, -0.052), p(1, 0, -0.052), p(1, 1, -0.052), p(0, 1, -0.052), brown)
    b.beam(p(0, 0, -0.075), p(1, 0, -0.075), 0.188, 0.211, blue)
    b.beam(p(-0.001, 0, -0.139), p(1.001, 0, -0.139), 0.046, 0.232, brass)
    for (let i = 0; i < 26; i++) {
      const u = i / 26,
        v = (i + 1) / 26
      for (let j = 0; j < 5; j++) {
        const y = j * 0.2,
          t = y + 0.2
        const loss = end === 1 && ((i === 4 && j === 0) || (i === 23 && j === 1))
        if (loss) {
          b.tri(p(u, y), p(v, y), p(u, t), bronze)
          b.tri(p(v, t), p(v, y + 0.166), p(u + 0.019, t), copper)
          continue
        }
        const col = b.random() < 0.067 ? b.pick([aqua, 0x5c8871, 0x94724e]) : b.pick(tiles)
        b.quad(p(u, y, 0.017), p(v, y, 0.017), p(v, t, 0.004), p(u, t, 0.004), col, 0.947, 1.234)
        if ((i + 2 * j) % 5 === 0)
          b.tri(p(u, y, 0.021), p(u + 0.014, y + 0.003, 0.021), p(u + 0.006, y + 0.161, 0.021), 0x6a7055)
      }
      b.beam(p(u, 0, 0.024), p(u, 1, 0.024), 0.058, 0.047, bronze)
    }
  }
  for (const side of [-1, 1]) {
    const p = (u: number, t: number) => mix(corner(side, -1, t), corner(side, 1, t), u)
    for (let i = 0; i < 15; i++) {
      b.tri(p(i / 15, 0), p((i + 1) / 15, 0), p(0.5, 1), b.pick(tiles))
      if (i % 2 === 0) b.beam(p(i / 15, 0), p(0.5, 1), 0.061, 0.043, bronze)
    }
    for (const end of [-1, 1]) b.rod(corner(side, end, 0), corner(side, end, 1), 0.116, bronze, 8, 0.106)
    b.beam(add(p(0, 0), [0, -0.073, 0]), add(p(1, 0), [0, -0.073, 0]), 0.187, 0.209, blue)
  }
  b.rod([-4.066, 5.207, -0.16], [4.066, 5.207, -0.16], 0.136, bronze, 9)
  for (let i = -4; i <= 4; i++) b.rod([i - 0.04, 5.207, -0.16], [i + 0.04, 5.207, -0.16], 0.153, brass, 9)
}

function dial(b: Workshop) {
  b.at([0, 4.381, 4.184], 0, () => {
    b.rod([0, 0, -0.126], [0, 0, 0.018], 0.53, deep, 28)
    b.rod([0, 0, 0.017], [0, 0, 0.079], 0.479, brass, 28)
    b.rod([0, 0, 0.073], [0, 0, 0.101], 0.444, blue, 28)
    b.lit(() => b.rod([0, 0, 0.098], [0, 0, 0.109], 0.403, 0xffd67e, 28))
    for (let j = 0; j < 24; j++) {
      const a = (j * tau) / 24
      const p = (r: number): Point => [r * Math.sin(a), r * Math.cos(a), 0.118]
      b.beam(p(j % 2 ? 0.33 : 0.283), p(0.376), j % 2 ? 0.013 : 0.027, 0.013, deep)
    }
    b.beam([0, -0.057, 0.132], [0, 0.32, 0.132], 0.024, 0.016, brown)
    b.beam([0.026, 0.061, 0.137], [-0.124, -0.221, 0.137], 0.044, 0.021, ink)
    b.rod([0, 0, 0.124], [0, 0, 0.167], 0.049, red, 8)
    for (const sign of [-1, 1]) {
      b.rod([sign * 0.816, 0, -0.01], [sign * 0.816, 0, 0.043], 0.174, brass, 10)
      b.rod([sign * 0.816, 0, 0.04], [sign * 0.816, 0, 0.069], 0.149, blue, 10)
      b.at([sign * 0.816, 0, 0.068], 0, () => envelope(b, [0, 0, 0], 0.209))
      for (let k = 0; k < 3; k++) {
        const y = 0.112 - 0.102 * k
        b.beam([sign * 0.996, y, -0.021], [sign * (1.223 + k * 0.16), y - 0.065, -0.021], 0.036, 0.025, gold)
      }
    }
  })
}

function gable(b: Workshop, signs: Signs) {
  const x = 2.432,
    y = 3.564,
    z = 4.082
  b.tri([-x, y, z], [x, y, z], [0, 5.234, z], deep)
  b.box([0, 3.398, z], [4.931, 0.361, 0.129], blue)
  for (const side of [-1, 1]) {
    for (let i = 0; i < 10; i++) {
      const a = 0.121 + i * 0.232
      const h = 1.647 * (1 - a / x)
      b.box([a * side, y + h / 2, z + 0.023], [0.218, h, 0.066], b.pick(pine))
    }
    const left: Point = [x * side, y, 4.359],
      top: Point = [0, 5.279, 4.359]
    const end: Point = [0, 5.279, -0.19]
    const step = (t: number) => mix(left, top, t)
    const ridge = (t: number) => mix([x * side, y, 3.39], end, t)
    for (let j = 0; j < 11; j++) {
      const a = j / 11,
        e = (j + 1) / 11
      b.quad(step(a), step(e), ridge(e), ridge(a), b.pick(tiles), 0.96, 1.196)
      b.beam(step(a), ridge(a), 0.056, 0.059, bronze)
    }
    b.beam(left, top, 0.171, 0.194, blue)
    const trim = 0.099 + 0.002 * side
    b.beam(add(left, [0, 0.044, trim]), add(top, [0, 0.044, trim]), 0.042, 0.024, brass)
    b.beam(add(left, [0, -0.076, 0.099]), add(top, [0, -0.076, 0.099]), 0.029, 0.026, aqua)
    b.box([side * 2.002, 3.398, 4.082], [0.152, 1.003, 0.251], cedar)
  }
  b.rod([0, 5.287, -0.259], [0, 5.287, 4.481], 0.115, bronze, 8)
  b.lathe(
    [0, 5.305, 4.24],
    [
      [0.02, 0.131],
      [0.188, 0.091],
      [0.309, 0.065],
      [0.364, 0.164],
      [0.42, 0.156],
      [0.574, 0.017],
    ],
    [blue, brass, bronze, brass, gold],
    8
  )
  dial(b)
  const cy = 3.394,
    cz = 4.308
  b.box([0, cy, cz], [4.514, 0.931, 0.235], brown, 0.046)
  b.box([0, cy, cz + 0.121], [4.449, 0.883, 0.094], brass, 0.031)
  b.box([0, cy, cz + 0.183], [4.308, 0.819, 0.066], blue, 0.019)
  signs.inscribe([0, cy, cz + 0.221], 4.243, 0.775, '候潮邮局', '牌匾')
  for (const side of [-1, 1]) {
    b.box([side * 2.231, cy, cz + 0.106], [0.106, 1.021, 0.18], gold, 0.019)
    b.rod([side * 2.224, cy, cz + 0.179], [side * 2.224, cy, cz + 0.235], 0.09, brass, 8)
  }
  b.block(0, 4.138, 4.872, 0.581, 2.823, 5.361)
}

function growth(b: Workshop) {
  for (const sign of [-1, 1]) {
    const x = sign * 5.459
    b.rope(
      [
        [x, 3.155, 4.166],
        [x, 3.036, 4.153],
        [x, 2.918, 3.697],
        [x, 0.439, 3.695],
        [x, 0.263, 3.842],
        [x, 0.254, 4.044],
      ],
      0.072,
      bronze,
      7
    )
    for (let j = 0; j < 3; j++) b.rod([x, 0.499 + j, 3.696], [x, 0.558 + j, 3.696], 0.088, brass, 8)
    ivy(b, [sign * 4.974, 3.281, 4.292], 1.813, 0.487, sign * 0.066)
    ivy(b, [sign * 2.481, 3.236, 4.249], 0.593, 0.194, sign * 0.114)
    b.detail(() => {
      ivy(b, [x, 2.965, 2.083], 2.309, 0.642, (sign * pi) / 2)
      ivy(b, [sign * 4.386, 3.127, -4.593], 1.813, 0.488, pi)
      for (const z of [-2.19, 1.512]) {
        b.at([sign * 5.448, 1.52, z], (sign * pi) / 2, () => plankScars(b, [0, 0, 0], 0.697, 1.416, 11, true))
      }
    })
  }
}

export function structure(b: Workshop, signs: Signs, gear: Mechanism) {
  floor(b)
  frame(b)
  rear(b)
  b.shade(1.34, () => hipRoof(b))
  gable(b, signs)
  growth(b)
  const needle = new Workshop('候潮邮局·潮钟秒针', 732)
  needle.box([0, 0.12, 0], [0.015, 0.484, 0.013], red)
  needle.rod([0, -0.116, -0.005], [0, -0.116, 0.007], 0.025, red, 7)
  const hand = gear.mount(needle)
  hand.position.set(0, 4.381, 4.335)
  return (time: number, power: number) => {
    const tick = Math.floor(time)
    hand.rotation.z = power < 0.42 ? 0.791 : 0.791 - (tick * tau) / 60
  }
}
