import {
  type Workshop,
  type Point,
  type Building,
  add,
  sub,
  norm,
  mix,
  mul,
  ring,
  pi,
  tau,
  gold,
  brass,
  iron,
  cord,
} from './workshop'
import { lantern } from './fittings'
import { nightLights } from './lamplight'

const ochre = 0xc38a53,
  blue = 0x235e6c,
  navy = 0x1d3d4d,
  red = 0x9e3b2a,
  wood = 0x623832
const light: Point = [-0.148, 0.686, -1.558]

/** 船底的舀水桶与木瓢都避开主角脚尖。桶壁用两色木条、青铜箍与缆绳提环围成。 */
function pail(b: Workshop) {
  b.at([-0.269, 0.093, 0.667], 0.298, () => {
    b.lathe(
      [0, 0, 0],
      [
        [0, 0.106],
        [0.261, 0.141],
        [0.277, 0.131],
        [0.019, 0.098],
      ],
      [wood, ochre, 0x603829],
      10
    )
    for (let i = 0; i < 10; i++) {
      const cap = (u: number, y: number) => ring((tau * (i + u)) / 10, y, 0.118 + 0.141 * y)
      b.quad(
        cap(0.013, 0.005),
        cap(0.987, 0.005),
        cap(0.987, 0.267),
        cap(0.013, 0.267),
        i % 2 ? 0xa96942 : 0xc98652,
        0.684,
        1.03
      )
    }
    for (const y of [0.052, 0.214]) {
      const r = 0.124 + 0.132 * y
      b.lathe(
        [0, y, 0],
        [
          [0, r],
          [0.023, r + 0.003],
          [0.027, r - 0.004],
        ],
        [navy, brass],
        10,
        0,
        false
      )
    }
    b.lathe(
      [0, 0, 0],
      [
        [0.092, 0.106],
        [0.106, 0.108],
      ],
      0x386270,
      9
    )
    b.rope(
      [
        [0.146, 0.212, 0],
        [0.192, 0.174, 0.059],
        [0.137, 0.096, 0.124],
        [0.025, 0.069, 0.157],
        [-0.087, 0.077, 0.139],
        [-0.188, 0.167, 0.102],
        [-0.149, 0.201, 0],
      ],
      0.011,
      cord,
      4
    )
    for (const sign of [-1, 1]) b.rod([sign * 0.126, 0.223, 0], [sign * 0.167, 0.223, 0], 0.021, brass, 6)
    b.rod([0, 0.089, -0.014], [0.115, 0.389, -0.057], 0.016, ochre, 5, 0.021)
    b.rod([0.092, 0.341, -0.052], [0.108, 0.381, -0.056], 0.023, red, 6)
  })
}

/** 艉板的旧裂口钉着第二片油布。船舷被拉进海面之前，从后方也能看清钉子。 */
function stern(b: Workshop) {
  const corner = (x: number, y: number): Point => [x, y, 1.916]
  b.quad(corner(-0.287, 0.181), corner(0.122, 0.144), corner(0.189, 0.311), corner(-0.267, 0.32), 0x432732)
  b.at(
    [-0.051, 0.237, 1.932],
    0,
    () => {
      b.box([0, 0, 0], [0.401, 0.136, 0.024], 0xd09152, 0.008)
      for (const x of [-0.157, 0.143])
        for (const y of [-0.039, 0.044]) {
          b.rod([x, y, 0.011], [x, y, 0.027], 0.014, iron, 5)
        }
      b.rope(
        [
          [-0.006, 0.07, 0.013],
          [-0.067, 0.01, 0.014],
          [-0.041, -0.028, 0.015],
          [-0.069, -0.066, 0.015],
        ],
        0.007,
        wood,
        3
      )
    },
    0,
    -0.061
  )
  b.box([0, 0.436, 1.923], [0.867, 0.041, 0.067], blue)
  for (const s of [-1, 1]) {
    b.box([s * 0.344, 0.439, 1.919], [0.053, 0.14, 0.088], navy, 0.009)
    b.rod([s * 0.344, 0.418, 1.943], [s * 0.344, 0.418, 1.976], 0.016, brass, 6)
    b.beam([s * 0.387, 0.503, 1.896], [s * 0.503, 0.484, 1.635], 0.032, 0.094, blue)
    b.beam([s * 0.387, 0.518, 1.896], [s * 0.503, 0.499, 1.635], 0.011, 0.019, gold)
  }
  b.rod([0, 0.469, 1.928], [0, 0.471, 1.966], 0.04, brass, 7)
  b.at([0, 0.431, 1.97], 0, () => b.loop([0, 0, 0], 0.059, 0.011, iron, 9, 4), pi / 2)
  // 朝后的小板上留了一卷沾过桐油的帆布。
  b.rod([-0.324, 0.506, 1.72], [0.159, 0.516, 1.747], 0.068, 0xc9a879, 8)
  for (let i = 0; i < 2; i++) {
    const x = -0.23 + i * 0.312
    b.rod([x, 0.509, 1.732], [x + 0.034, 0.509, 1.732], 0.073, red, 8, 0.074, false)
    b.rod([x + 0.01, 0.509, 1.732], [x + 0.022, 0.509, 1.732], 0.076, cord, 8, 0.076, false)
  }
  b.rod([-0.326, 0.506, 1.72], [-0.33, 0.506, 1.72], 0.041, wood, 7)
}

function deckLantern(b: Workshop) {
  b.lathe(
    [light[0], 0.449, light[2]],
    [
      [0, 0.082],
      [0.063, 0.089],
      [0.071, 0.106],
      [0.091, 0.084],
      [0.113, 0.037],
    ],
    [wood, navy, brass, iron],
    8
  )
  lantern(b, light, 0.532, 0xffd77e)
  const plank = (x: number, z: number): Point => [x, 0.449 + (-1.39 - z) * 0.289, z]
  for (let i = 0; i < 4; i++) {
    const z = -1.482 - 0.118 * i
    const radius = 0.444 - (i + 0.55) * 0.101
    b.quad(
      plank(-radius, z + 0.008),
      plank(radius, z + 0.008),
      plank(radius - 0.003, z),
      plank(-radius + 0.003, z),
      wood
    )
  }
  b.rod([0, 0.612, -1.99], [0, 0.728, -2.024], 0.077, blue, 7)
  for (const y of [0.692, 0.727]) b.rod([0, y, -2.011], [0, y + 0.016, -2.017], 0.081, cord, 7, 0.082, false)
  b.rod([0, 0.738, -2.013], [0, 0.764, -2.026], 0.074, brass, 8)
  b.rod([0, 0.758, -2.018], [0, 0.79, -2.027], 0.043, gold, 6)
  b.moving(
    '补丁船·艏柱的红布条',
    () => {
      for (const side of [-1, 1]) {
        const p = (u: number, v: number): Point => [
          0.029 + 0.348 * u + 0.018 * side,
          0.724 - 0.129 * u - 0.05 * v + 0.025 * side,
          -2.039 - 0.049 * v - 0.031 * Math.cos(3.141 * u) + 0.021 * side + 0.143 * u * side,
        ]
        for (let j = 0; j < 6; j++) {
          const a = j / 6,
            c = (j + 1) / 6
          b.quad(p(a, 0), p(c, 0), p(c, 1), p(a, 1), side === 1 ? red : 0xcc5539, 0.776, 1.123)
        }
      }
    },
    (time, rest, out) => {
      for (let i = 0; i < rest.length; i += 3) {
        const x = rest[i],
          z = rest[i + 2]
        const d = Math.max(0, x - 0.062)
        const wave = 5.711 * time - 13.463 * x + z * 2.613
        out[i] = x - 0.077 * d * (1 + Math.sin(wave * 0.73))
        out[i + 1] = rest[i + 1] + 0.172 * d * Math.sin(wave) + 0.08 * d * Math.sin(1.812 * wave)
        out[i + 2] = z + 0.181 * d * Math.cos(wave * 0.836)
      }
    }
  )
}

function lash(b: Workshop, oarA: Point, oarB: Point) {
  const u = norm(sub(oarB, oarA))
  const p = (t: number) => mix(oarA, oarB, t)
  for (const [t, col, size] of [
    [0.021, blue, 0.026],
    [0.139, red, 0.031],
    [0.438, cord, 0.041],
    [0.49, brass, 0.044],
    [0.702, navy, 0.039],
  ]) {
    const q = p(t)
    b.rod(q, add(q, mul(u, 0.026)), size, col, 7, size, false)
  }
  const across: Point = [u[2] * 0.097, 0.04, -u[0] * 0.097]
  const end = (t: number, s: number) => add(p(t), mul(across, s))
  for (const s of [-1, 1]) {
    b.quad(
      add(end(0.916, s * 0.886), [0, 0.01, 0]),
      add(end(0.983, s * 0.919), [0, 0.009, 0]),
      add(end(0.983, 0), [0, 0.027, 0]),
      add(end(0.916, 0), [0, 0.019, 0]),
      blue
    )
    b.rod(add(end(0.915, s * 0.873), [0, 0.01, 0]), add(end(0.916, 0), [0, 0.019, 0]), 0.004, gold, 4, 0.004, false)
    const center = p(0.865)
    b.rope(
      [
        add(center, [-0.149, 0.01, -0.083]),
        add(center, [-0.084, 0.034, -0.04]),
        add(center, [0.083, 0.062, 0.015]),
        add(center, [0.132, 0.016, 0.024]),
        add(center, [0.146, -0.043, 0.061]),
        add(center, [0.114, -0.111, 0.064]),
      ].map((a) => add(a, [0.024 * s, 0, 0.043 * s])),
      0.011,
      cord,
      5
    )
  }
  for (const z of [-0.938, 0.061, 1.122]) {
    const h = Math.abs(z) * 0.076 + 0.324
    for (const s of [-1, 1]) {
      b.box([0, h - 0.021, z + 0.116 * s], [z === 0.061 ? 1.219 : 0.933, 0.026, 0.004], wood)
      const x = (z === 0.061 ? 0.523 : 0.406) * s
      b.box([x, h - 0.001, z], [0.031, 0.006, 0.231], blue)
    }
  }
}

export function fittings(b: Workshop, oarA: Point, oarB: Point) {
  pail(b)
  stern(b)
  deckLantern(b)
  lash(b, oarA, oarB)
}

/** 波浪由船体统一采样。灯芯、布条与灯晕跟随船板，浮沫仍贴海面。 */
export function bindHull(model: Building) {
  const boat = nightLights(model, [
    [...light, 1.776, 1.834],
    [0, 0.378, 1.013, 2.073, 0.326],
  ])
  const body = boat.root.getObjectByName(boat.root.name + '·构件')!
  for (const child of [...boat.root.children]) if (child !== body && child.name !== '浮沫') body.add(child)
  const burner = body.getObjectByName('补丁船·灯芯')
  const halo = body.getObjectByName('灯晕')
  const animate = boat.update!
  boat.update = (time, night) => {
    const wet = boat.root.position.y < -0.179
    animate(time, wet ? 0 : night)
    if (burner) burner.visible = !wet
    if (halo) halo.visible = !wet
  }
  return boat
}
