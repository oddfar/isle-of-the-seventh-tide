import { Workshop, type Point, add, ring, pi, tau, gold, brass, iron, cord, dark, stone } from './workshop'
import { shell, lantern, lampShells, ivy, plankScars } from './fittings'
import { nightLights } from './lamplight'
import { millwork } from './millwork'

const ink = 0x4c3531
const oak = 0x784c35
const keel = 0x39636a
const plaster = [0xf8e3b8, 0xedd3a9, 0xf1dfbc, 0xeecf9e, 0xf5dfb6]
const rust = 0xbf4e34
const span = 4.12
const hubY = 7.24
const faceAngle = pi / 8
const taper = 0.118
const radius = (y: number) => 2.189 - (y - 0.802) * taper
const face = (y: number) => radius(y) * Math.cos(faceAngle)

/** 八个磨坊立面按同一斜率收分，横木和墙板的角线彼此对齐。 */
function frame(b: Workshop) {
  const pos = (x: number, y: number, out: number): Point => [x * radius(y) * Math.sin(faceAngle), y, face(y) + out]
  const base: Point = [0, 0, 0]
  b.lathe(
    base,
    [
      [-1.727, 2.467],
      [0.104, 2.496],
      [0.229, 2.445],
      [0.244, 2.308],
      [0.996, 2.149],
      [1.124, 2.168],
    ],
    [0x625e61, 0x867a6e, 0xb7a286, 0x6a6060, 0xa5846f],
    8,
    faceAngle
  )
  b.lathe(
    base,
    [
      [1.062, radius(1.062) - 0.02],
      [6.283, radius(6.283) - 0.02],
    ],
    0x8e6955,
    8,
    faceAngle
  )
  for (let i = 0; i < 8; i++) {
    b.at(base, (i * tau) / 8, () => {
      for (let j = 0; j < 3; j++) {
        const y = 0.383 + j * 0.287
        const n = j % 2 ? 3 : 2
        const width = (2 * radius(y) * Math.sin(faceAngle)) / n
        for (let k = 0; k < n; k++) {
          b.box(
            [(k - (n - 1) / 2) * width, y + (i % 2) * 0.003, face(y) - 0.021],
            [width - 0.011, 0.271, 0.129],
            b.pick(stone)
          )
        }
      }
      for (let j = 0; j < 16; j++) {
        const a = 1.1 + j * 0.322,
          c = a + 0.318
        b.quad(pos(-1, a, 0), pos(1, a, 0), pos(1, c, 0), pos(-1, c, 0), b.pick(plaster), 0.887, 1)
      }
      b.beam(pos(-1, 0.952, 0.017), pos(-1, 6.29, 0.017), 0.148, 0.137, oak)
      for (const y of [1.125, 3.214, 3.384, 5.742, 6.053]) {
        b.beam(pos(-1.04, y, 0), pos(1.04, y, 0), y === 3.384 ? 0.069 : 0.151, 0.128, y === 3.384 ? rust : ink)
      }
      if (i !== 0 && i % 2 === 1) {
        b.beam(pos(-0.967, 1.241, 0.047), pos(0.967, 3.144, 0.047), 0.118, 0.098, oak)
        b.beam(pos(0.951, 1.243, 0.041), pos(-0.973, 3.141, 0.042), 0.09, 0.094, oak)
      } else if (i !== 0) window(b, 2.207, 0.777)
      if (i % 2 === 0) {
        b.beam(pos(-0.96, 3.412, 0.046), pos(0.895, 5.674, 0.046), 0.106, 0.091, oak)
        b.beam(pos(0.967, 3.418, 0.041), pos(-0.959, 5.657, 0.041), 0.092, 0.091, oak)
      } else window(b, 4.553, 0.694)
      b.beam(pos(0, 5.186, 0.023), pos(0, 6.177, 0.431), 0.14, 0.126, ink)
    })
  }
  b.lathe(
    base,
    [
      [6.094, 1.583],
      [6.225, 1.829],
      [6.301, 1.859],
      [6.437, 1.847],
      [6.464, 1.467],
    ],
    [keel, 0x29484b, 0x97644c, 0xce8d50],
    8,
    faceAngle
  )
  for (const [r, low, high] of [
    [2.462, -1.527, 1.181],
    [2.148, 1.172, 3.361],
    [1.934, 3.331, 6.421],
  ]) {
    for (let i = 0; i < 4; i++) b.block(0, 0, r * 1.856, r * 0.775, low, high, (pi * i) / 4)
  }
}

function window(b: Workshop, y: number, w: number) {
  b.at(
    [0, y, face(y)],
    0,
    () => {
      b.box([0, 0, 0.058], [w, 1.082, 0.182], 0x6d4430)
      b.box([0, 0, 0.157], [w - 0.146, 0.904, 0.021], 0x254058)
      b.quad(
        [-w * 0.312, 0.379, 0.171],
        [w * 0.269, 0.379, 0.171],
        [w * 0.324, 0.233, 0.171],
        [-w * 0.326, 0.105, 0.171],
        0x54859a
      )
      b.box([0, 0, 0.182], [0.064, 0.945, 0.048], 0xc4814f)
      b.box([0, 0.023, 0.181], [w - 0.11, 0.064, 0.046], 0xc4814f)
      for (const i of [-1, 1]) {
        b.box([0, 0.54 * i, 0.091], [w + 0.103, 0.091, 0.238], 0x533729)
        b.box([i * (w / 2 + 0.112), 0.004, 0.072], [0.201, 0.986, 0.048], keel)
        for (const j of [-1, 1]) {
          b.box([i * (w / 2 + 0.113), j * 0.372, 0.102], [0.218, 0.044, 0.031], ink)
          b.rod([i * (w / 2 + 0.154), j * 0.372, 0.107], [i * (w / 2 + 0.154), j * 0.372, 0.131], 0.017, brass, 5)
        }
      }
    },
    -Math.atan(taper * Math.cos(faceAngle))
  )
}

function entrance(b: Workshop) {
  b.box([0, -0.096, 2.151], [1.947, 0.256, 0.771], 0x97887c, 0.036)
  b.box([0, -0.023, 2.141], [1.772, 0.192, 0.627], 0xaca385, 0.028)
  b.at([0, 0.053, 2.099], 0, () => {
    b.box([0, 1.193, -0.127], [1.575, 2.339, 0.553], ink)
    b.box([0, 1.177, 0.157], [1.394, 2.271, 0.07], 0x294750)
    for (let i = -3; i <= 3; i++) {
      const x = i * 0.192
      b.box([x, 1.143, 0.201], [0.181, 2.186, 0.057], b.pick([0x3e7683, 0x4e8794, 0x4e808c, 0x3c727a]))
      b.shade(0.62, () => plankScars(b, [x, 1.141, 0.232], 2.097, 0.167, 3, true))
    }
    for (const side of [-1, 1]) {
      b.box([side * 0.749, 1.21, 0.111], [0.144, 2.38, 0.353], oak, 0.016)
      b.box([0, 1.028 + 0.667 * side, 0.245], [1.401, 0.102, 0.061], 0x5b483a)
      b.beam([side * 0.743, 1.962, 0.133], [side * 0.747, 2.284, 0.294], 0.086, 0.083, ink)
    }
    b.box([0, 2.322, -0.039], [1.812, 0.164, 0.779], 0x865435, 0.028)
    b.box([0, 2.484, -0.117], [1.046, 0.294, 0.373], 0x8b5438)
    b.rod([0, 2.504, 0.024], [0, 2.504, 0.163], 0.237, keel, 10)
    shell(b, [0, 2.463, 0.168], 0.292)
    b.rod([0.392, 1.023, 0.241], [0.392, 1.023, 0.317], 0.062, brass, 6)
    b.at([0.391, 0.971, 0.321], 0, () => b.loop([0, 0, 0], 0.076, 0.017, gold), pi / 2)
  })
  b.at([0, 0, 0], pi / 4, () => {
    b.box([0, 2.588, 1.916], [0.116, 0.357, 0.162], iron)
    b.rod([0, 2.674, 1.901], [0, 2.679, 2.436], 0.018, iron)
    b.rod([0, 2.677, 2.431], [0, 2.432, 2.432], 0.022, brass)
    lantern(b, [0, 2.113, 2.428], 0.947)
    b.detail(() => lampShells(b, [0, 2.113, 2.428], 0.947))
  })
  b.block(0, 2.063, 1.684, 0.636, -0.152, 2.704)
  ivy(b, [-1.61, 3.268, 0.976], 1.731, 0.497, -pi / 4, 0.098)
}

function cap(b: Workshop) {
  const p: Point = [0, 0, 0]
  b.lathe(
    p,
    [
      [6.412, 1.49],
      [6.607, 1.413],
      [7.659, 1.384],
      [7.704, 1.627],
      [7.841, 1.672],
    ],
    [0x6e3d29, 0x93603c, ink, 0xac7040],
    12,
    pi / 12
  )
  for (let i = 0; i < 12; i++) {
    b.at(p, (i * tau) / 12, () => {
      b.box([0.352, 7.131, 1.357], [0.134, 1.269, 0.122], ink)
      if (i % 2 === 0) b.box([0, 7.136, 1.357], [0.376, 0.383, 0.055], 0x355766)
    })
  }
  const clay = [0xae3e2e, 0xd3542d, 0xc24a2d, 0xba402b, 0xd46238, 0xc94f2f]
  const rings = [
    [7.836, 1.835],
    [8.037, 1.438],
    [8.269, 1.172],
    [8.572, 0.933],
    [8.916, 0.73],
    [9.257, 0.469],
    [9.481, 0.161],
  ]
  for (let i = 0; i < 16; i++) {
    const t = (i * tau) / 16,
      u = ((i + 1) * tau) / 16
    for (let j = 0; j + 1 < rings.length; j++) {
      const [y, r] = rings[j],
        [h, r1] = rings[j + 1]
      b.quad(ring(t, y, r), ring(u, y, r), ring(u, h, r1 - 0.034), ring(t, h, r1 - 0.034), b.pick(clay), 1.091, 0.823)
      b.quad(ring(t, h, r1 - 0.039), ring(u, h, r1 - 0.039), ring(u, h, r1), ring(t, h, r1), 0x763830)
    }
    if (i % 2 === 0)
      b.rope(
        rings.map(([y, r]) => ring(t, y, r)),
        0.031,
        0x983925,
        4
      )
  }
  b.lathe(
    p,
    [
      [7.77, 1.671],
      [7.818, 1.824],
      [7.839, 1.835],
    ],
    [ink, 0xcc713d],
    16
  )
  b.lathe(
    p,
    [
      [9.432, 0.208],
      [9.534, 0.132],
      [9.609, 0.179],
      [9.748, 0.11],
      [9.839, 0.041],
    ],
    [brass, gold, gold, brass],
    8
  )
  b.rod([0, hubY, 1.089], [0, hubY, 2.433], 0.199, 0x654033, 8, 0.22)
  b.rod([0, hubY, 1.307], [0, hubY, 1.6], 0.386, iron, 8, 0.341)
  b.block(0, 0, 3.317, 3.316, 6.414, 9.69)
  b.block(0, 2.222, span * 2, 0.362, hubY - span, hubY + span)
}

/** 帆面保留少许扭角；透光的格栅与帆布在旋转时投下同一组真实阴影。 */
function arm(b: Workshop) {
  b.beam([0, 0.234, 0], [0, 4.097, 0], 0.128, 0.123, 0x694030)
  b.beam([-0.64, 0.987, -0.137], [-1.034, 3.913, 0.092], 0.069, 0.087, 0x865633)
  b.beam([0, 0.373, -0.014], [-0.636, 1.045, -0.137], 0.061, 0.064, oak)
  const point = (u: number, v: number): Point => [
    -u * (0.636 + v * 0.396),
    0.984 + v * (2.927 + 0.036 * u),
    (v * 0.227 - 0.133) * u + Math.sin(u * pi) * 0.046,
  ]
  for (let j = 0; j <= 10; j++) {
    const v = j / 10
    b.beam(
      add(point(0, v), [0.126, 0, 0.017]),
      add(point(1, v), [-0.018, 0, 0.021]),
      0.052,
      0.058,
      j === 10 ? ink : 0xa06b46
    )
    if (j === 10) continue
    for (let i = 0; i < 3; i++) {
      const u1 = i / 3,
        u2 = (i + 1) / 3
      if (i === 0 && j < 8) continue
      const color = j === 8 || j === 7 ? rust : j === 1 ? 0xeeb15a : b.pick(plaster)
      b.quad(point(u1, v), point(u2, v), point(u2, v + 0.1), point(u1, v + 0.1), color, 0.904, 1.021)
    }
  }
  for (const j of [1 / 3, 2 / 3]) b.rope([point(j, 0), point(j, 0.41), point(j, 1)], 0.016, cord, 4)
  for (const y of [0.641, 1.117, 3.772]) {
    b.lathe(
      [0, y, 0],
      [
        [-0.037, 0.102],
        [0.038, 0.101],
      ],
      y < 1 ? iron : cord,
      7
    )
  }
}

function rotor(b: Workshop) {
  const r = new Workshop('风车帆架', 3157)
  for (let i = 0; i < 4; i++) r.at([0, 0, 0], 0, () => arm(r), 0, (i * pi) / 2)
  r.rod([0, 0, -0.163], [0, 0, 0.229], 0.476, dark, 8, 0.447)
  r.rod([0, 0, 0.199], [0, 0, 0.271], 0.389, brass, 8, 0.382)
  r.rod([0, 0, 0.27], [0, 0, 0.322], 0.326, keel, 8)
  r.rod([0, 0, 0.314], [0, 0, 0.421], 0.147, gold, 8, 0.092)
  for (let i = 0; i < 7; i++) {
    const t = (i * tau) / 7
    const x = Math.sin(t) * 0.256,
      y = Math.cos(t) * 0.256
    r.rod([x, y, 0.321], [x, y, 0.354], 0.027, gold, 6)
  }
  const sails = r.finish().root
  sails.position.set(0, hubY, 2.214)
  b.root.add(sails)
  b.animate((t) => {
    sails.rotation.z = -0.849 - t * 0.417 - 0.127 * Math.sin(t * 0.681) - 0.035 * Math.sin(t * 1.873)
  })
}

export function windmill() {
  const b = new Workshop('海风磨坊', 441821)
  frame(b)
  entrance(b)
  cap(b)
  rotor(b)
  b.detail(() => millwork(b))
  return nightLights(b.finish(23), [[1.717, 2.113, 1.717, 2.51, 0.917]])
}
