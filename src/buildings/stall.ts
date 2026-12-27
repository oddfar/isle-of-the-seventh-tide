import {
  Workshop,
  type Point,
  add,
  sub,
  mul,
  mix,
  norm,
  pi,
  rim,
  gold,
  brass,
  iron,
  cord,
  dark,
  timber,
  drift,
} from './workshop'
import { barrel, crate, lantern, fish, net, plankScars } from './fittings'
import { nightLights } from './lamplight'
import { PrintAtlas } from './printing'
import { type Market, groundLight } from './market/objects'
import { portico } from './market/front'
import { oysters } from './market/east'
import { drying } from './market/drying'

const deck = [0xce956b, 0xb77a58, 0xad6d4e, 0xd09862, 0xbb865c]
const teal = 0x267481
const cream = 0xf9e3b5
const fabric = [0x2a8793, 0x3797a4, 0x30909b, 0x2e8492]

function awning(b: Workshop) {
  // 帆布向下松垂，檐边有不齐的旧缝线和干净的弧形垂边。
  const n = 11
  const p = (i: number, j: number): Point => {
    const u = i / n,
      v = j / 5
    return [
      (u - 0.5) * 4.755 + 0.046 * Math.sin(pi * v),
      3.037 - 0.54 * v - Math.sin(v * pi) * 0.123 - 0.062 * Math.sin(u * pi),
      -1.392 + v * 2.933 + 0.033 * Math.sin(u * pi * 2 + v),
    ]
  }
  for (let i = 0; i < n; i++) {
    const ink = i % 2 ? cream : b.pick(fabric)
    for (let j = 0; j < 5; j++) {
      const a = p(i, j),
        c = p(i + 1, j),
        d = p(i + 1, j + 1),
        e = p(i, j + 1)
      const m = add(mix(a, c, 0.5), [0, -0.024, 0])
      const o = add(mix(e, d, 0.5), [0, -0.024, 0])
      b.quad(a, m, o, e, ink, 0.91, 1.048)
      b.quad(m, c, d, o, ink, 0.86, 0.967)
    }
    const a = p(i, 5),
      c = p(i + 1, 5)
    const point = (t: number, k: number): Point => {
      const r = Math.pow(Math.sin(t * pi), 0.613)
      return add(mix(a, c, t), [0, -k * (0.157 + 0.136 * r), 0.061 * r * k])
    }
    for (let j = 0; j < 4; j++) {
      const l = j / 4,
        r = (j + 1) / 4
      b.quad(point(l, 0), point(r, 0), point(r, 0.885), point(l, 0.885), ink, 0.68, 0.91)
      b.quad(point(l, 0.885), point(r, 0.885), point(r, 1), point(l, 1), ink === cream ? 0xcd8540 : 0xe9b05d)
    }
  }
  for (const i of [0, n]) {
    const sign = i === n ? 1 : -1
    for (let j = 0; j < 5; j++) {
      const a = p(i, j),
        c = p(i, j + 1)
      b.quad(a, c, add(c, [0.02 * sign, -0.184, 0]), add(a, [0.02 * sign, -0.184, 0]), teal)
    }
    b.beam([2.061 * sign, 2.779, -1.131], [2.061 * sign, 2.309, 1.26], 0.126, 0.111, 0x744132)
    b.beam([2.063 * sign, 1.987, -1.11], [2.063 * sign, 2.701, -0.436], 0.102, 0.096, 0x794635)
    b.beam([2.063 * sign, 1.902, 1.105], [2.063 * sign, 2.436, 0.477], 0.087, 0.089, 0x8e573d)
    for (const z of [-1.128, 1.12]) {
      const h = z < 0 ? 3.19 : 2.668
      const x = 2.061 * sign
      b.lathe(
        [x, 0, z],
        [
          [-0.44, 0.115],
          [0.34, 0.107],
          [h - 0.096, 0.078],
          [h, 0.075],
        ],
        [0x56372e, 0x936344, 0xc98b58],
        8
      )
      for (let j = 0; j < 3; j++) b.loop([x, h - 0.321 + j * 0.034, z], 0.088, 0.017, cord, 8, 4)
      b.lathe(
        [x, h, z],
        [
          [0, 0.085],
          [0.019, 0.084],
        ],
        iron,
        8
      )
      b.block(x, z, 0.202, 0.206, -0.274, h)
    }
  }
  b.beam([-2.322, 2.344, 1.283], [2.322, 2.344, 1.283], 0.143, 0.151, 0xa36943)
  b.beam([-2.337, 2.751, -1.214], [2.337, 2.751, -1.214], 0.138, 0.144, 0x835338)
  b.block(0, 0.067, 4.76, 2.96, 2.233, 3.1)
}

function signboard(b: Workshop) {
  b.at(
    [-1.339, 1.967, 1.29],
    -0.093,
    () => {
      for (const i of [-1, 1]) {
        b.rod([i * 0.359, 0.176, 0], [i * 0.359, 0.373, 0], 0.015, cord, 4)
        b.rod([i * 0.36, 0.102, 0.048], [i * 0.36, 0.113, 0.071], 0.019, gold, 6)
      }
      b.box([0, 0, 0], [1.01, 0.455, 0.107], 0x75452e, 0.028)
      b.box([0, 0, 0.051], [0.942, 0.383, 0.029], 0x275360)
      const p = (x: number, y: number): Point => [x, y, 0.073]
      b.tri(p(0.333, 0.017), p(0.019, -0.121), p(-0.233, 0.012), cream)
      b.tri(p(0.333, 0.017), p(0.011, 0.126), p(-0.233, 0.012), gold)
      b.tri(p(-0.148, 0.012), p(-0.331, 0.119), p(-0.331, -0.112), gold)
      b.rod(p(0.19, 0.032), [0.19, 0.032, 0.079], 0.023, teal, 6)
    },
    0,
    -0.06
  )
}

function fishbox(b: Workshop, at: Point, yaw: number, count: number, dry = false) {
  b.at(
    at,
    yaw,
    () => {
      b.box([0, 0.031, 0], [0.974, 0.057, 0.567], 0x744229)
      for (const i of [-1, 1]) {
        b.box([i * 0.483, 0.109, 0], [0.041, 0.209, 0.59], 0xc18852)
        b.box([0, 0.097, i * 0.285], [0.968, 0.193, 0.037], 0x9e734c)
        b.box([0, 0.154, i * 0.303], [0.906, 0.023, 0.017], 0xd4a164)
        b.box([0, 0.167, i * 0.289], [0.297, 0.049, 0.055], dark)
      }
      for (let i = 0; i < count; i++) {
        const x = ((i - (count - 1) / 2) * 0.774) / (count - 1)
        const sign = i % 2 ? 1 : -1
        fish(
          b,
          [x, 0.173 + b.rand(-0.01, 0.027), 0.041 * sign],
          pi * 0.5 * sign + b.rand(-0.071, 0.125),
          b.rand(0.839, 0.943),
          dry,
          b.rand(0.526, 0.877) * sign
        )
      }
    },
    0.11
  )
}

function berryJar(b: Workshop) {
  b.conditional('berriesTaken', '糖渍杨梅', () => {
    b.at([1.682, 0.841, 0.793], -0.048, () => {
      b.lathe(
        [0, 0, 0],
        [
          [0, 0.118],
          [0.026, 0.157],
          [0.103, 0.168],
          [0.266, 0.157],
          [0.323, 0.116],
          [0.357, 0.109],
          [0.367, 0.141],
          [0.419, 0.139],
        ],
        [0x69313a, 0x7d2633, 0x9d293d, 0xc5354b, 0x742533, 0x733738, 0x885b37],
        10
      )
      b.lathe(
        [0, 0, 0],
        [
          [0.109, 0.17],
          [0.229, 0.166],
        ],
        cream,
        10,
        0,
        false
      )
      for (let i = 0; i < 10; i++) {
        const q = (j: number, r: number, h: number): Point => [
          r * Math.cos((j * pi) / 5),
          h,
          r * Math.sin((j * pi) / 5),
        ]
        const a = i % 2 ? 0.295 : 0.337
        const d = i % 2 ? 0.337 : 0.295
        b.quad(
          q(i, 0.165, a),
          q(i + 1, 0.165, d),
          q(i + 1, 0.133, 0.418),
          q(i, 0.133, 0.418),
          i % 2 ? 0xcf4750 : cream
        )
        b.tri([0, 0.421, 0], q(i, 0.133, 0.418), q(i + 1, 0.133, 0.418), i % 2 ? cream : 0xcc3744)
      }
      b.loop([0, 0.362, 0], 0.153, 0.011, gold, 10, 4)
      b.rod([-0.027, 0.16, 0.161], [-0.027, 0.16, 0.168], 0.037, 0xb13440, 8)
      b.rod([0.027, 0.152, 0.161], [0.027, 0.152, 0.168], 0.032, 0x883647, 8)
      b.tri([-0.01, 0.193, 0.168], [0.042, 0.215, 0.167], [0.038, 0.187, 0.168], 0x5d8436)
      b.tri([-0.126, 0.081, 0.119], [-0.138, 0.111, 0.096], [-0.119, 0.241, 0.119], 0xf6c0a2)
    })
  })
}

function counter(b: Workshop) {
  b.box([0, 0.399, 0.983], [3.986, 0.739, 0.737], dark)
  for (let i = 0; i < 17; i++) {
    const x = (i - 8) * 0.233
    b.box([x, 0.39, 1.365], [0.223, 0.84, 0.069], b.pick(timber), 0, 0.501)
    plankScars(b, [x, 0.39, 1.403], 0.726, 0.216, 2, true)
  }
  for (let i = 0; i < 4; i++) {
    b.box([0, 0.789, 0.99 + (i - 1.5) * 0.224], [4.131, 0.084, 0.219], b.pick(deck))
  }
  for (const y of [0.131, 0.692]) b.box([0, y, 1.42], [4.127, 0.101, 0.081], 0x865131)
  b.block(0, 1.012, 4.051, 0.852, -0.262, 1.109)
  b.detail(() => {
    fishbox(b, [-1.315, 0.836, 1.032], -0.083, 5)
    fishbox(b, [-0.154, 0.836, 0.986], 0.058, 6, true)
  })
  b.at([0.961, 0.829, 1.026], -0.151, () => {
    b.box([0, 0.026, 0], [0.832, 0.057, 0.501], 0xe3aa6b, 0.019)
    fish(b, [0.079, 0.118, 0.072], pi + 0.116, 1.236, false, 1.29)
    b.box([-0.142, 0.079, -0.156], [0.316, 0.021, 0.071], rim)
    b.box([0.103, 0.081, -0.156], [0.185, 0.029, 0.044], 0x592f24)
  })
  berryJar(b)
  b.lathe(
    [1.54, 0.835, 1.186],
    [
      [0, 0.118],
      [0.096, 0.157],
      [0.127, 0.169],
      [0.146, 0.159],
      [0.109, 0.127],
    ],
    [0xf8d8a6, teal, cream, 0xedd7b8],
    9
  )
  for (let i = 0; i < 7; i++) {
    b.lathe(
      [1.54 + b.rand(-0.064, 0.071), 0.961 + i * 0.004, 1.182 + b.rand(-0.067, 0.064)],
      [
        [0, 0.049],
        [0.012, 0.051],
      ],
      brass,
      8
    )
  }
  b.rod([1.768, 2.324, 1.28], [1.768, 2.081, 1.28], 0.017, iron)
  lantern(b, [1.768, 1.779, 1.28], 0.887)
}

function gear(b: Workshop) {
  barrel(b, [-1.729, -0.039, -0.562], 1.027)
  crate(b, [-1.589, -0.026, 0.153], 0.133, 0.736)
  b.block(-1.697, -0.211, 0.857, 1.459, -0.094, 1.027)
  for (let i = 0; i < 2; i++) {
    crate(b, [1.532, 0.607 * i - 0.034, -0.698], b.rand(-0.041, 0.077), 0.952)
  }
  b.block(1.502, -0.656, 0.857, 0.798, -0.091, 1.228)
  for (let i = 0; i < 4; i++) {
    const x = 1.066 + 0.132 * i
    const a: Point = [x, 0.1, -0.533]
    const c: Point = [x + 0.377, 2.354 + b.rand(-0.147, 0.117), -1.139]
    b.rod(a, c, 0.026, b.pick(drift), 6, 0.014)
    const along = norm(sub(c, a))
    b.rod(add(a, mul(along, 1.661)), add(a, mul(along, 1.765)), 0.021, 0x803022, 5)
    b.rope([c, add(mix(a, c, 0.76), [0.091, 0, 0.014]), [x + 0.127, 1.3, -0.697]], 0.005, cord, 3)
  }
  b.beam([-2.093, 2.177, -1.141], [2.139, 2.177, -1.141], 0.094, 0.098, 0x804d3d)
  b.beam([-2.09, 0.473, -1.14], [2.108, 0.473, -1.14], 0.13, 0.101, 0x6a483d)
  net(b, [-1.092, 2.174, -1.083], 1.829, 0.867, 0, 0.171)
  b.arc([0.269, 2.127, -1.109], [1.77, 2.142, -1.131], 0.139, 0.017, cord)
  for (let i = 0; i < 5; i++) {
    const p: Point = [0.398 + i * 0.295, 1.996 + 0.019 * (i - 2) ** 2, -1.116]
    b.rod(p, add(p, [0, -0.151, 0]), 0.013, cord, 4)
    fish(b, add(p, [0, -0.421, 0]), b.rand(-0.373, 0.293), b.rand(0.931, 1.026), true, 0, -pi / 2)
  }
  b.block(0, -1.142, 4.15, 0.12, 0.385, 2.246)
}

export function stall() {
  const b = new Workshop('海风鱼摊', 32719)
  awning(b)
  signboard(b)
  counter(b)
  b.detail(() => gear(b))
  const market: Market = { b, cloth: new PrintAtlas('旧鱼市·绢旗与手书'), lamps: [] }
  portico(market)
  oysters(market)
  drying(market)
  market.cloth.mount(b)
  groundLight(b, [
    [-1.974, 1.495, 1.905, 1.137],
    [1.68, 1.322, 1.846, 1.164],
    [4.592, 0.644, 1.731, 0.966],
    [-0.543, -3.548, 1.473, 0.827],
    [1.751, -3.546, 1.414, 0.889],
    [-2.093, -1.649, 1.86, 0.97],
  ])
  return nightLights(b.finish(39), market.lamps)
}
